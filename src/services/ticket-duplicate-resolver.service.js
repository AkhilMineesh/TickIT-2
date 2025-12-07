/**
 * Ticket Duplicate Resolver Service
 * 
 * Automatically detects and merges duplicate tickets from multiple sources
 * (GLPI, Email, Chat, SolMan) using AI-powered semantic similarity.
 */

import { getOpenAIClient, isOpenAIConfigured } from "../lib/openai.js";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

class TicketDuplicateResolverService {
  constructor() {
    this.mergedTickets = [];
    this.duplicateGroups = [];
  }

  /**
   * Main entry point - finds and merges duplicate tickets
   */
  async findAndMergeDuplicates(options = {}) {
    const {
      timeWindow = 7, // Days to look back
      similarityThreshold = 0.85, // 85% similarity to consider duplicate
      autoMerge = true, // Actually merge, not just detect
    } = options;

    console.log("🔍 Starting Duplicate Ticket Detection...");
    console.log("=".repeat(60));

    this.mergedTickets = [];
    this.duplicateGroups = [];

    try {
      // Step 1: Fetch tickets from all sources
      console.log("\n📋 Step 1: Fetching tickets from all sources...");
      const tickets = await this.fetchAllTickets(timeWindow);
      console.log(`✅ Found ${tickets.length} tickets to analyze`);

      if (tickets.length < 2) {
        return {
          success: true,
          message: "Not enough tickets to find duplicates",
          duplicates: [],
          merged: [],
        };
      }

      // Step 2: Detect duplicates using AI
      console.log("\n🧠 Step 2: Detecting duplicates using AI...");
      const duplicateGroups = await this.detectDuplicates(
        tickets,
        similarityThreshold
      );
      console.log(`✅ Found ${duplicateGroups.length} duplicate groups`);

      this.duplicateGroups = duplicateGroups;

      if (duplicateGroups.length === 0) {
        return {
          success: true,
          message: "No duplicate tickets found",
          duplicates: [],
          merged: [],
        };
      }

      // Step 3: Merge duplicates
      if (autoMerge) {
        console.log("\n🔧 Step 3: Merging duplicate tickets...");
        const mergeResults = await this.mergeDuplicates(duplicateGroups);
        this.mergedTickets = mergeResults;
        console.log(`✅ Merged ${mergeResults.length} duplicate ticket(s)`);
      }

      return {
        success: true,
        message: `Found ${duplicateGroups.length} duplicate group(s), merged ${this.mergedTickets.length} ticket(s)`,
        duplicates: duplicateGroups,
        merged: this.mergedTickets,
        summary: {
          groupsFound: duplicateGroups.length,
          ticketsMerged: this.mergedTickets.length,
          ticketsAffected: duplicateGroups.reduce(
            (sum, group) => sum + group.tickets.length,
            0
          ),
        },
      };
    } catch (error) {
      console.error("❌ Duplicate Resolution Error:", error);
      return {
        success: false,
        error: error.message,
        duplicates: this.duplicateGroups,
        merged: this.mergedTickets,
      };
    }
  }

  /**
   * Fetch tickets from all sources (GLPI, SolMan)
   */
  async fetchAllTickets(timeWindowDays) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - timeWindowDays);

    const tickets = [];

    try {
      // Fetch GLPI tickets (ticket_details table)
      const { data: glpiTickets, error: glpiError } = await supabase
        .from("ticket_details")
        .select(
          "id, name, content, _users_requester_id, created_at, status_label, priority_label, itilcategory_label, requesttypes_label"
        )
        .gte("created_at", cutoffDate.toISOString())
        .in("status_label", [
          "New",
          "Processing (assigned)",
          "Processing (planned)",
          "Pending",
        ]) // Only active tickets
        .order("created_at", { ascending: false });

      if (!glpiError && glpiTickets) {
        glpiTickets.forEach((ticket) => {
          tickets.push({
            ...ticket,
            source: "glpi",
            ticket_type: "glpi",
            ticket_id: ticket.id,
          });
        });
      }

      // Fetch SolMan tickets (solman_tickets table)
      const { data: solmanTickets, error: solmanError } = await supabase
        .from("solman_tickets")
        .select(
          "id, title, description, requester_email, requester_name, created_at, status, priority, incident_type"
        )
        .gte("created_at", cutoffDate.toISOString())
        .in("status", ["New", "Processing", "Pending"]) // Only active tickets
        .order("created_at", { ascending: false });

      if (!solmanError && solmanTickets) {
        solmanTickets.forEach((ticket) => {
          tickets.push({
            id: ticket.id,
            name: ticket.title,
            content: ticket.description,
            _users_requester_id: ticket.requester_email,
            created_at: ticket.created_at,
            status_label: ticket.status,
            priority_label: ticket.priority,
            itilcategory_label: ticket.incident_type,
            source: "solman",
            ticket_type: "sap",
            ticket_id: ticket.id,
          });
        });
      }

      return tickets;
    } catch (error) {
      console.error("Error fetching tickets:", error);
      return [];
    }
  }

  /**
   * Detect duplicates using AI semantic similarity
   */
  async detectDuplicates(tickets, similarityThreshold) {
    const duplicateGroups = [];
    const processed = new Set();

    // Group tickets by requester first (same user is more likely to have duplicates)
    const ticketsByRequester = {};
    tickets.forEach((ticket) => {
      const requester = ticket._users_requester_id || "unknown";
      if (!ticketsByRequester[requester]) {
        ticketsByRequester[requester] = [];
      }
      ticketsByRequester[requester].push(ticket);
    });

    // Check for duplicates within each requester's tickets
    for (const [requester, requesterTickets] of Object.entries(
      ticketsByRequester
    )) {
      if (requesterTickets.length < 2) continue;

      // Compare each ticket with others from same requester
      for (let i = 0; i < requesterTickets.length; i++) {
        const ticket1 = requesterTickets[i];
        if (processed.has(ticket1.id)) continue;

        const similarTickets = [ticket1];

        for (let j = i + 1; j < requesterTickets.length; j++) {
          const ticket2 = requesterTickets[j];
          if (processed.has(ticket2.id)) continue;

          // Check if tickets are within 24 hours (likely duplicates)
          const timeDiff =
            Math.abs(
              new Date(ticket1.created_at) - new Date(ticket2.created_at)
            ) /
            (1000 * 60 * 60); // hours

          if (timeDiff > 24) continue; // Skip if more than 24 hours apart

          // Use AI to check similarity
          const isDuplicate = await this.checkSimilarity(
            ticket1,
            ticket2,
            similarityThreshold
          );

          if (isDuplicate) {
            similarTickets.push(ticket2);
            processed.add(ticket2.id);
          }
        }

        if (similarTickets.length > 1) {
          processed.add(ticket1.id);
          duplicateGroups.push({
            primaryTicket: similarTickets[0], // Oldest ticket
            tickets: similarTickets,
            similarity: similarityThreshold,
          });
        }
      }
    }

    return duplicateGroups;
  }

  /**
   * Use AI to check if two tickets are duplicates
   */
  async checkSimilarity(ticket1, ticket2, threshold) {
    try {
      const openai = getOpenAIClient();
      const prompt = `You are a ticket analysis system. Determine if these two tickets are duplicates (same issue reported twice).

TICKET 1:
Title: "${ticket1.name || ticket1.title || ""}"
Content: "${(ticket1.content || ticket1.description || "").substring(0, 500)}"
Source: ${ticket1.source}
Created: ${ticket1.created_at}

TICKET 2:
Title: "${ticket2.name || ticket2.title || ""}"
Content: "${(ticket2.content || ticket2.description || "").substring(0, 500)}"
Source: ${ticket2.source}
Created: ${ticket2.created_at}

Consider:
- Same issue/problem (even if worded differently)
- Same requester
- Created within 24 hours
- Similar category/type

Respond with ONLY a JSON object:
{
  "is_duplicate": true/false,
  "confidence": 0.0-1.0,
  "reason": "brief explanation"
}`;

      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        temperature: 0.1,
        messages: [
          {
            role: "system",
            content:
              "You are a ticket analysis system. Always respond with valid JSON only.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 200,
      });

      const text = response.choices[0]?.message?.content;
      if (!text) return false;

      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        return (
          result.is_duplicate === true &&
          result.confidence >= threshold
        );
      }

      return false;
    } catch (error) {
      console.error("Error checking similarity:", error);
      // Fallback: simple text similarity
      return this.simpleTextSimilarity(ticket1, ticket2);
    }
  }

  /**
   * Simple text similarity fallback
   */
  simpleTextSimilarity(ticket1, ticket2) {
    const text1 = (
      (ticket1.name || ticket1.title || "") +
      " " +
      (ticket1.content || ticket1.description || "")
    )
      .toLowerCase()
      .trim();
    const text2 = (
      (ticket2.name || ticket2.title || "") +
      " " +
      (ticket2.content || ticket2.description || "")
    )
      .toLowerCase()
      .trim();

    // Simple word overlap
    const words1 = new Set(text1.split(/\s+/));
    const words2 = new Set(text2.split(/\s+/));

    const intersection = new Set([...words1].filter((x) => words2.has(x)));
    const union = new Set([...words1, ...words2]);

    const similarity = intersection.size / union.size;
    return similarity >= 0.6; // 60% word overlap
  }

  /**
   * Merge duplicate tickets
   */
  async mergeDuplicates(duplicateGroups) {
    const mergeResults = [];

    for (const group of duplicateGroups) {
      try {
        const primary = group.primaryTicket;
        const duplicates = group.tickets.slice(1); // All except primary

        console.log(
          `\n🔗 Merging ${duplicates.length} duplicate(s) into ticket #${primary.id}`
        );

        // Merge each duplicate into primary
        for (const duplicate of duplicates) {
          const mergeResult = await this.mergeTicketIntoPrimary(
            primary,
            duplicate
          );

          if (mergeResult.success) {
            mergeResults.push(mergeResult);
          }
        }
      } catch (error) {
        console.error("Error merging group:", error);
      }
    }

    return mergeResults;
  }

  /**
   * Merge a duplicate ticket into primary ticket
   */
  async mergeTicketIntoPrimary(primaryTicket, duplicateTicket) {
    try {
      // Step 1: Merge conversations
      await this.mergeConversations(primaryTicket, duplicateTicket);

      // Step 2: Update duplicate ticket status
      await this.closeDuplicateTicket(duplicateTicket, primaryTicket.id);

      // Step 3: Add merge note to primary ticket
      await this.addMergeNote(primaryTicket, duplicateTicket);

      return {
        success: true,
        primaryTicketId: primaryTicket.id,
        duplicateTicketId: duplicateTicket.id,
        primarySource: primaryTicket.source,
        duplicateSource: duplicateTicket.source,
      };
    } catch (error) {
      console.error(
        `Error merging ticket ${duplicateTicket.id} into ${primaryTicket.id}:`,
        error
      );
      return {
        success: false,
        error: error.message,
        primaryTicketId: primaryTicket.id,
        duplicateTicketId: duplicateTicket.id,
      };
    }
  }

  /**
   * Merge conversations from duplicate to primary
   */
  async mergeConversations(primaryTicket, duplicateTicket) {
    try {
      // Fetch conversations from duplicate ticket
      const { data: duplicateConversations } = await supabase
        .from("ticket_conversations")
        .select("*")
        .eq("ticket_id", duplicateTicket.id)
        .eq("ticket_type", duplicateTicket.ticket_type)
        .order("created_at", { ascending: true });

      if (!duplicateConversations || duplicateConversations.length === 0) {
        return;
      }

      // Transfer conversations to primary ticket
      for (const conv of duplicateConversations) {
        await supabase.from("ticket_conversations").insert({
          ticket_id: primaryTicket.id,
          ticket_type: primaryTicket.ticket_type,
          sender_id: conv.sender_id,
          sender_type: conv.sender_type,
          sender_name: conv.sender_name,
          sender_email: conv.sender_email,
          message: `[Merged from ticket #${duplicateTicket.id}] ${conv.message}`,
          message_type: conv.message_type,
          created_at: conv.created_at, // Preserve original timestamp
        });
      }

      console.log(
        `   ✅ Merged ${duplicateConversations.length} conversation(s)`
      );
    } catch (error) {
      console.error("Error merging conversations:", error);
    }
  }

  /**
   * Close duplicate ticket with merge reference
   */
  async closeDuplicateTicket(duplicateTicket, primaryTicketId) {
    try {
      const mergeNote = `Merged into ticket #${primaryTicketId}`;

      if (duplicateTicket.ticket_type === "glpi") {
        // Update GLPI ticket (ticket_details)
        await supabase
          .from("ticket_details")
          .update({
            status_id: 6, // Closed
            status_label: "Closed",
            content: `${duplicateTicket.content || ""}\n\n[MERGED: ${mergeNote}]`,
            updated_at: new Date().toISOString(),
          })
          .eq("id", duplicateTicket.id);
      } else {
        // Update SolMan ticket (solman_tickets)
        await supabase
          .from("solman_tickets")
          .update({
            status: "Closed",
            description: `${duplicateTicket.description || ""}\n\n[MERGED: ${mergeNote}]`,
            updated_at: new Date().toISOString(),
          })
          .eq("id", duplicateTicket.id);
      }

      console.log(`   ✅ Closed duplicate ticket #${duplicateTicket.id}`);
    } catch (error) {
      console.error("Error closing duplicate ticket:", error);
    }
  }

  /**
   * Add merge note to primary ticket
   */
  async addMergeNote(primaryTicket, duplicateTicket) {
    try {
      const mergeNote = `[System] Ticket #${duplicateTicket.id} (${duplicateTicket.source}) was merged into this ticket as a duplicate.`;

      // Add as system message in conversations
      await supabase.from("ticket_conversations").insert({
        ticket_id: primaryTicket.id,
        ticket_type: primaryTicket.ticket_type,
        sender_type: "system",
        message: mergeNote,
        message_type: "system",
      });
    } catch (error) {
      console.error("Error adding merge note:", error);
    }
  }
}

// Export singleton instance
export const ticketDuplicateResolver = new TicketDuplicateResolverService();
export default ticketDuplicateResolver;


