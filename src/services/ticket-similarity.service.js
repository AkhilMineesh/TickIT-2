/**
 * Ticket Similarity Service
 * Searches for similar in-progress tickets to link new tickets to parent tickets
 * Uses text similarity matching with 90% threshold
 */

import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Calculate text similarity using OpenAI embeddings
 * @param {string} text1 - First text to compare
 * @param {string} text2 - Second text to compare
 * @returns {Promise<number>} Similarity score (0-1)
 */
async function calculateSimilarity(text1, text2) {
  try {
    // Generate embeddings for both texts
    const [embedding1, embedding2] = await Promise.all([
      openai.embeddings.create({
        model: "text-embedding-3-small",
        input: text1,
      }),
      openai.embeddings.create({
        model: "text-embedding-3-small",
        input: text2,
      }),
    ]);

    const vec1 = embedding1.data[0].embedding;
    const vec2 = embedding2.data[0].embedding;

    // Calculate cosine similarity
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < vec1.length; i++) {
      dotProduct += vec1[i] * vec2[i];
      norm1 += vec1[i] * vec1[i];
      norm2 += vec2[i] * vec2[i];
    }

    const similarity = dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
    return similarity;
  } catch (error) {
    console.error("Error calculating similarity:", error);
    // Fallback to simple text matching if embeddings fail
    return calculateSimpleSimilarity(text1, text2);
  }
}

/**
 * Fallback simple text similarity (keyword-based)
 * @param {string} text1 - First text
 * @param {string} text2 - Second text
 * @returns {number} Similarity score (0-1)
 */
function calculateSimpleSimilarity(text1, text2) {
  const words1 = new Set(
    text1
      .toLowerCase()
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
  const words2 = new Set(
    text2
      .toLowerCase()
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );

  const intersection = new Set([...words1].filter((x) => words2.has(x)));
  const union = new Set([...words1, ...words2]);

  return intersection.size / union.size;
}

/**
 * Search for similar in-progress tickets
 * @param {Object} ticketData - New ticket data to match
 * @param {string} ticketData.title - Ticket title
 * @param {string} ticketData.description - Ticket description
 * @param {string} ticketData.category - Ticket category (optional)
 * @param {number} threshold - Similarity threshold (default 0.9 for 90%)
 * @returns {Promise<Object|null>} Matching parent ticket or null
 */
export async function findSimilarParentTicket(ticketData, threshold = 0.9) {
  try {
    const { title, description, category } = ticketData;
    const searchText = `${title} ${description}`.trim();

    if (!searchText) {
      return null;
    }

    // Search in ticket_details table for in-progress tickets
    const inProgressStatuses = [2, 3]; // Processing (assigned), Processing (planned)
    const inProgressLabels = ["Processing", "In Progress"];

    const { data: glpiTickets, error: glpiError } = await supabase
      .from("ticket_details")
      .select("id, name, content, status_id, status_label, itilcategory_label")
      .in("status_id", inProgressStatuses)
      .or(
        inProgressLabels
          .map((label) => `status_label.ilike.%${label}%`)
          .join(",")
      )
      .is("is_linked", null) // Don't match tickets that are already linked
      .limit(50); // Limit for performance

    if (glpiError) {
      console.error("Error fetching GLPI tickets:", glpiError);
    }

    // Search in solman_tickets table for in-progress tickets
    const { data: solmanTickets, error: solmanError } = await supabase
      .from("solman_tickets")
      .select("id, title, description, status, category")
      .in("status", ["Processing", "New", "Pending"])
      .is("is_linked", null) // Don't match tickets that are already linked
      .limit(50);

    if (solmanError) {
      console.error("Error fetching Solman tickets:", solmanError);
    }

    const allTickets = [
      ...(glpiTickets || []).map((t) => ({
        id: t.id,
        title: t.name || t.title,
        description: t.content || t.description,
        type: "glpi",
        category: t.itilcategory_label || t.category,
      })),
      ...(solmanTickets || []).map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        type: "solman",
        category: t.category,
      })),
    ];

    if (allTickets.length === 0) {
      return null;
    }

    // Calculate similarity for each ticket
    const similarities = await Promise.all(
      allTickets.map(async (ticket) => {
        const ticketText = `${ticket.title} ${ticket.description}`.trim();
        const similarity = await calculateSimilarity(searchText, ticketText);

        // Boost similarity if categories match
        let finalSimilarity = similarity;
        if (category && ticket.category) {
          const categoryMatch =
            category.toLowerCase() === ticket.category.toLowerCase();
          if (categoryMatch) {
            finalSimilarity = Math.min(1.0, similarity + 0.1);
          }
        }

        return {
          ticket,
          similarity: finalSimilarity,
        };
      })
    );

    // Sort by similarity (highest first)
    similarities.sort((a, b) => b.similarity - a.similarity);

    // Return the best match if it meets the threshold
    const bestMatch = similarities[0];
    if (bestMatch && bestMatch.similarity >= threshold) {
      console.log(
        `✅ Found similar parent ticket: ${bestMatch.ticket.type}#${bestMatch.ticket.id} (similarity: ${(bestMatch.similarity * 100).toFixed(1)}%)`
      );
      return {
        parent_ticket_id: bestMatch.ticket.id,
        parent_ticket_type: bestMatch.ticket.type,
        similarity_score: bestMatch.similarity,
      };
    }

    console.log(
      `❌ No similar parent ticket found (best match: ${((bestMatch?.similarity || 0) * 100).toFixed(1)}%, threshold: ${threshold * 100}%)`
    );
    return null;
  } catch (error) {
    console.error("Error finding similar parent ticket:", error);
    return null;
  }
}

/**
 * Get all linked tickets for a parent ticket
 * @param {number} parentTicketId - Parent ticket ID
 * @param {string} parentTicketType - 'glpi' or 'solman'
 * @returns {Promise<Array>} Array of linked tickets
 */
export async function getLinkedTickets(parentTicketId, parentTicketType) {
  try {
    const linkedTickets = [];

    // Get linked tickets from ticket_details
    const { data: glpiLinked, error: glpiError } = await supabase
      .from("ticket_details")
      .select("*")
      .eq("parent_ticket_id", parentTicketId)
      .eq("parent_ticket_type", parentTicketType)
      .eq("is_linked", true);

    if (glpiError) {
      console.error("Error fetching linked GLPI tickets:", glpiError);
    } else if (glpiLinked) {
      linkedTickets.push(
        ...glpiLinked.map((t) => ({ ...t, _source: "ticket_details" }))
      );
    }

    // Get linked tickets from solman_tickets
    const { data: solmanLinked, error: solmanError } = await supabase
      .from("solman_tickets")
      .select("*")
      .eq("parent_ticket_id", parentTicketId)
      .eq("parent_ticket_type", parentTicketType)
      .eq("is_linked", true);

    if (solmanError) {
      console.error("Error fetching linked Solman tickets:", solmanError);
    } else if (solmanLinked) {
      linkedTickets.push(
        ...solmanLinked.map((t) => ({ ...t, _source: "solman_tickets" }))
      );
    }

    return linkedTickets;
  } catch (error) {
    console.error("Error getting linked tickets:", error);
    return [];
  }
}

/**
 * Propagate resolution to linked tickets
 * @param {number} parentTicketId - Parent ticket ID
 * @param {string} parentTicketType - 'glpi' or 'solman'
 * @param {string} resolutionSteps - Resolution steps from parent ticket
 * @returns {Promise<number>} Number of linked tickets updated
 */
export async function propagateResolutionToLinkedTickets(
  parentTicketId,
  parentTicketType,
  resolutionSteps
) {
  try {
    const linkedTickets = await getLinkedTickets(
      parentTicketId,
      parentTicketType
    );

    if (linkedTickets.length === 0) {
      return 0;
    }

    let updatedCount = 0;

    for (const linkedTicket of linkedTickets) {
      const tableName =
        linkedTicket._source === "ticket_details"
          ? "ticket_details"
          : "solman_tickets";

      const { error: updateError } = await supabase
        .from(tableName)
        .update({
          provided_resolution_steps: resolutionSteps,
          linked_ticket_status: "resolution_provided",
          resolution_provided_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", linkedTicket.id);

      if (updateError) {
        console.error(
          `Error updating linked ticket ${linkedTicket.id}:`,
          updateError
        );
      } else {
        updatedCount++;
        console.log(
          `✅ Resolution propagated to linked ticket ${tableName}#${linkedTicket.id}`
        );
      }
    }

    return updatedCount;
  } catch (error) {
    console.error("Error propagating resolution:", error);
    return 0;
  }
}

