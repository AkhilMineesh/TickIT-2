/**
 * FAQ Service
 * Generates and retrieves frequently asked questions based on user clusters
 */

import { supabase } from "./supabaseClient";
import { getUserCluster, extractUserFeatures } from "./clusteringService";

// Generate FAQs based on cluster patterns
export async function generateClusterFAQs(clusterId, clusterMembers) {
  try {
    // Extract common patterns from cluster members' tickets
    const commonCategories = {};
    const commonKeywords = {};
    const allTickets = [];

    // Collect tickets from all cluster members
    for (const member of clusterMembers || []) {
      const [ticketDetailsResult, solmanTicketsResult] = await Promise.all([
        supabase
          .from("ticket_details")
          .select("itilcategory_label, content, name, status_label")
          .eq("_users_requester_id", member.userGlpiId)
          .in("status_label", ["Solved", "Closed"]) // Only solved/closed tickets for FAQs
          .limit(50),
        supabase
          .from("solman_tickets")
          .select("category, description, title, status")
          .in("status", ["Solved", "Closed"])
          .limit(50),
      ]);

      const regularTickets = ticketDetailsResult.data || [];
      const sapTickets = solmanTicketsResult.data || [];
      allTickets.push(...regularTickets, ...sapTickets);

      // Count categories
      const category = regularTickets[0]?.itilcategory_label || sapTickets[0]?.category;
      if (category) {
        commonCategories[category] = (commonCategories[category] || 0) + 1;
      }
    }

    // Find most common categories
    const topCategories = Object.entries(commonCategories)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([cat]) => cat);

    // Generate FAQs based on common patterns
    const faqs = [];

    // FAQ 1: Most common category issue
    if (topCategories.length > 0) {
      const topCategory = topCategories[0];
      const categoryTickets = allTickets.filter(
        (t) =>
          (t.itilcategory_label === topCategory || t.category === topCategory) &&
          (t.status_label === "Solved" || t.status === "Solved" || t.status_label === "Closed" || t.status === "Closed")
      );

      if (categoryTickets.length > 0) {
        // Extract common question patterns
        const sampleTicket = categoryTickets[0];
        const question = `How do I resolve ${topCategory.toLowerCase()} issues?`;
        const answer = `Based on similar resolved tickets, ${topCategory} issues are typically resolved by following standard procedures. Check the knowledge base for step-by-step guides.`;

        faqs.push({
          question,
          answer,
          category: topCategory,
          frequency: categoryTickets.length,
        });
      }
    }

    // FAQ 2: Common access/permission issues
    const accessTickets = allTickets.filter(
      (t) =>
        (t.content?.toLowerCase().includes("access") ||
          t.description?.toLowerCase().includes("access") ||
          t.name?.toLowerCase().includes("access") ||
          t.title?.toLowerCase().includes("access")) &&
          (t.status_label === "Solved" || t.status === "Solved" || t.status_label === "Closed" || t.status === "Closed")
    );

    if (accessTickets.length >= 2) {
      faqs.push({
        question: "How do I request access to systems or applications?",
        answer:
          "Access requests can be submitted through the ticketing system. Include the specific system/application name and your business justification. Access is typically granted within 1-2 business days.",
        category: "Access Management",
        frequency: accessTickets.length,
      });
    }

    // FAQ 3: Password/account issues
    const passwordTickets = allTickets.filter(
      (t) =>
        (t.content?.toLowerCase().includes("password") ||
          t.description?.toLowerCase().includes("password") ||
          t.content?.toLowerCase().includes("reset") ||
          t.description?.toLowerCase().includes("reset")) &&
          (t.status_label === "Solved" || t.status === "Solved" || t.status_label === "Closed" || t.status === "Closed")
    );

    if (passwordTickets.length >= 2) {
      faqs.push({
        question: "How do I reset my password?",
        answer:
          "You can reset your password through the self-service portal or contact the IT helpdesk. Password resets are typically completed within 15 minutes during business hours.",
        category: "Account Management",
        frequency: passwordTickets.length,
      });
    }

    // FAQ 4: Software installation
    const softwareTickets = allTickets.filter(
      (t) =>
        (t.content?.toLowerCase().includes("install") ||
          t.description?.toLowerCase().includes("install") ||
          t.content?.toLowerCase().includes("software") ||
          t.description?.toLowerCase().includes("software")) &&
          (t.status_label === "Solved" || t.status === "Solved" || t.status_label === "Closed" || t.status === "Closed")
    );

    if (softwareTickets.length >= 2) {
      faqs.push({
        question: "How do I request software installation?",
        answer:
          "Submit a ticket with the software name, version, and business justification. The IT team will review and install approved software within 2-3 business days.",
        category: "Software",
        frequency: softwareTickets.length,
      });
    }

    // FAQ 5: Network/connectivity issues
    const networkTickets = allTickets.filter(
      (t) =>
        (t.content?.toLowerCase().includes("network") ||
          t.description?.toLowerCase().includes("network") ||
          t.content?.toLowerCase().includes("connect") ||
          t.description?.toLowerCase().includes("connect")) &&
          (t.status_label === "Solved" || t.status === "Solved" || t.status_label === "Closed" || t.status === "Closed")
    );

    if (networkTickets.length >= 2) {
      faqs.push({
        question: "What should I do if I'm having network connectivity issues?",
        answer:
          "First, try restarting your device and checking cable connections. If the issue persists, check the network status page or submit a ticket with details about when the issue started.",
        category: "Network",
        frequency: networkTickets.length,
      });
    }

    // Sort by frequency and return top 5
    return faqs
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 5)
      .map((faq, idx) => ({
        ...faq,
        id: `faq-${clusterId}-${idx}`,
        clusterId,
      }));
  } catch (error) {
    console.error("Error generating cluster FAQs:", error);
    return [];
  }
}

// Invalidate FAQs for a cluster (when cluster is updated)
export async function invalidateClusterFAQs(clusterId) {
  try {
    await supabase
      .from("cluster_faqs")
      .delete()
      .eq("cluster_id", clusterId);
    console.log(`Invalidated FAQs for cluster ${clusterId}`);
  } catch (error) {
    console.error("Error invalidating cluster FAQs:", error);
  }
}

// Get FAQs for a user based on their cluster
export async function getUserFAQs(userId, userGlpiId, forceRefresh = false) {
  try {
    // Get user's cluster (with dynamic update check)
    const { clusterId, needsUpdate } = await getUserCluster(userId, userGlpiId, forceRefresh);

    // If cluster was updated, invalidate old FAQs
    if (needsUpdate === false && !forceRefresh) {
      // Check if FAQs already exist for this cluster
      const { data: existingFAQs } = await supabase
        .from("cluster_faqs")
        .select("*")
        .eq("cluster_id", clusterId)
        .order("frequency", { ascending: false })
        .limit(5);

      if (existingFAQs && existingFAQs.length > 0) {
        return existingFAQs.map((faq) => ({
          id: faq.id,
          question: faq.question,
          answer: faq.answer,
          category: faq.category,
          frequency: faq.frequency,
        }));
      }
    } else if (needsUpdate !== false || forceRefresh) {
      // Cluster was updated, invalidate old FAQs and regenerate
      await invalidateClusterFAQs(clusterId);
    }

    // Generate FAQs if they don't exist
    const userFeatures = await extractUserFeatures(userId, userGlpiId);
    if (!userFeatures) {
      return getDefaultFAQs();
    }

    // Get cluster members (simplified - in production, fetch from database)
    const clusterMembers = [userFeatures]; // For now, just use current user's features

    const generatedFAQs = await generateClusterFAQs(clusterId, clusterMembers);

    // Save FAQs to database
    if (generatedFAQs.length > 0) {
      await supabase.from("cluster_faqs").upsert(
        generatedFAQs.map((faq) => ({
          cluster_id: clusterId,
          question: faq.question,
          answer: faq.answer,
          category: faq.category,
          frequency: faq.frequency,
          updated_at: new Date().toISOString(),
        })),
        { onConflict: "cluster_id,question" }
      );
    }

    return generatedFAQs.length > 0 ? generatedFAQs : getDefaultFAQs();
  } catch (error) {
    console.error("Error getting user FAQs:", error);
    return getDefaultFAQs();
  }
}

// Default FAQs when clustering fails or user has no tickets
function getDefaultFAQs() {
  return [
    {
      id: "default-1",
      question: "How do I create a new ticket?",
      answer:
        "You can create a ticket by describing your issue in the chat interface or by using the 'Create Ticket' button in your dashboard.",
      category: "General",
      frequency: 0,
    },
    {
      id: "default-2",
      question: "How do I check the status of my ticket?",
      answer:
        "You can view all your tickets and their status in the 'My Tickets' section of your dashboard.",
      category: "General",
      frequency: 0,
    },
    {
      id: "default-3",
      question: "What should I include when creating a ticket?",
      answer:
        "Include a clear description of the issue, when it started, any error messages, and steps you've already tried to resolve it.",
      category: "General",
      frequency: 0,
    },
  ];
}

// Track FAQ clicks/interactions
export async function trackFAQInteraction(faqId, userId, action = "view") {
  try {
    await supabase.from("faq_interactions").insert({
      faq_id: faqId,
      user_id: userId,
      action,
      created_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error tracking FAQ interaction:", error);
  }
}

