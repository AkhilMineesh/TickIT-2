import { determineGLPIAction } from "./llm-router.service";
import { generateGLPIRequestBody } from "./glpi-request-generator.service";
import { handleGeneralQuery } from "./self-service.service";
import { searchArticles } from "./knowledge-base.service";
import { glpi } from "@/lib/glpi";
import { executeTicketAction } from "./supabase.service";
import { slaEngine } from "./sla-engine.service";
import { ticketAssignment } from "./ticket-assignment.service";

export async function processUserRequest(
  userMessage,
  source = "chat",
  userEmail = null,
  skipKB = false // Flag to skip KB search (e.g., when user explicitly requests ticket after viewing KB)
) {
  console.log("=== STARTING 3-PART PIPELINE ===");
  console.log("📥 PART 1: Collected message:", userMessage.substring(0, 100));
  console.log("📧 Source:", source, userEmail ? `| User: ${userEmail}` : "");
  console.log("🔍 Skip KB search:", skipKB);

  try {
    // PART 1: Check Knowledge Base FIRST (before any ticket creation)
    // This prevents ticket creation if a relevant KB article exists
    // Skip if user explicitly requested ticket creation after viewing KB articles
    let kbResults = { articles: [], total: 0 };
    
    if (!skipKB) {
      console.log("📚 PART 1: Checking knowledge base BEFORE ticket creation...");
      console.log("🔍 Search query:", userMessage);

      // First try with high threshold (50%)
      kbResults = await searchArticles(userMessage, {
        limit: 3,
        minRelevance: 0.5, // Higher threshold - only show highly relevant articles (50%+)
      });

      console.log("📊 KB Search Results (50% threshold):", {
        totalFound: kbResults.articles?.length || 0,
        articles:
          kbResults.articles?.map((a) => ({
            title: a.title,
            relevance: Math.round((a.relevance_score || 0) * 100) + "%",
          })) || [],
      });

      // If no articles found with 50% threshold, try with lower threshold (30%) for better matching
      if (!kbResults.articles || kbResults.articles.length === 0) {
        console.log(
          "⚠️ No articles found with 50% threshold, trying 30% threshold..."
        );
        kbResults = await searchArticles(userMessage, {
          limit: 3,
          minRelevance: 0.3, // Lower threshold for better matching
        });
        console.log("📊 KB Search Results (30% threshold):", {
          totalFound: kbResults.articles?.length || 0,
          articles:
            kbResults.articles?.map((a) => ({
              title: a.title,
              relevance: Math.round((a.relevance_score || 0) * 100) + "%",
            })) || [],
        });
      }
    } else {
      console.log("⏭️ Skipping KB search - user explicitly requested ticket creation");
    }

    // If relevant articles found, return them and PREVENT ticket creation
    if (kbResults.articles && kbResults.articles.length > 0) {
      console.log(
        `📖 Found ${kbResults.articles.length} relevant KB articles - PREVENTING ticket creation`
      );
      console.log(
        `📋 KB Articles found:`,
        kbResults.articles.map(
          (a) => `${a.title} (${Math.round((a.relevance_score || 0) * 100)}%)`
        )
      );

      // Return KB articles and stop pipeline - no ticket will be created
      const kbResponse = {
        success: true,
        action: "knowledge_base",
        kb_articles: kbResults.articles,
        kb_query: userMessage,
        message: `I found ${kbResults.articles.length} article(s) that might help. Please check if they resolve your issue.`,
        glpi_api_called: false,
        ticket_created: false, // Explicitly mark that no ticket was created
        prevent_ticket_creation: true, // Flag to prevent ticket creation
      };
      console.log("✅ Returning KB response:", {
        action: kbResponse.action,
        articlesCount: kbResponse.kb_articles.length,
      });
      return kbResponse;
    }

    if (!skipKB) {
      console.log(
        "📚 No relevant KB articles found (relevance < 30%), proceeding with ticket creation flow"
      );
    } else {
      console.log("⏭️ Skipping KB search - user explicitly requested ticket creation");
    }

    // PART 2: Analysis & Routing
    console.log("🤖 PART 2: Analyzing with LLM router...");
    const action = await determineGLPIAction(userMessage);
    console.log("LLM determined action:", action);

    let result;
    let requestBody = null;

    if (action === "general") {
      // Self-service - no GLPI API call needed
      console.log("💡 PART 3: Handling general query (self-service)");
      const selfServiceResponse = await handleGeneralQuery(userMessage);
      result = {
        success: true,
        message: selfServiceResponse,
        action: "general",
        glpi_api_called: false,
      };
    } else {
      // GLPI actions - generate request and call API
      // Pass source parameter: 'chat' for chat interface, 'email' for email, 'glpi' for direct
      requestBody = await generateGLPIRequestBody(
        userMessage,
        action,
        source,
        userEmail
      );
      console.log("Generated request body:", requestBody);

      console.log("⚡ PART 3: Executing GLPI API call for action:", action);

      // REAL GLPI API CALLS
      try {
        let glpiResponse;

        switch (action) {
          case "create":
            glpiResponse = await glpi.createTicket(requestBody);
            break;
          case "update":
            if (!requestBody.id) {
              throw new Error("Ticket ID required for update");
            }
            const { id, ...updateFields } = requestBody;
            glpiResponse = await glpi.updateTicket(id, updateFields);
            break;
          case "list":
            glpiResponse = await glpi.searchTickets(requestBody);
            break;
          default:
            throw new Error(`Unknown GLPI action: ${action}`);
        }

        if (glpiResponse && action !== "list") {
          try {
            const supabasePayload = {
              ...requestBody,
              ...(glpiResponse?.id ? { id: glpiResponse.id } : {}),
            };
            await executeTicketAction(action, supabasePayload);

            // Initialize SLA tracking for new tickets
            if (action === "create" && glpiResponse?.id) {
              try {
                console.log(
                  "🎯 Initializing SLA tracking for new ticket:",
                  glpiResponse.id
                );
                await slaEngine.initializeSlaTracking(
                  glpiResponse.id,
                  supabasePayload
                );
              } catch (slaError) {
                console.error(
                  "SLA initialization failed (non-critical):",
                  slaError
                );
              }

              // Assign ticket to team member (if team is assigned)
              // This uses workload calculation to find the least busy support employee
              if (
                requestBody._groups_id_assign ||
                requestBody._groups_assign_id
              ) {
                try {
                  const teamId =
                    requestBody._groups_id_assign ||
                    requestBody._groups_assign_id;
                  console.log(
                    `👤 Calculating workload and assigning ticket ${glpiResponse.id} to team ${teamId} member...`
                  );
                  const assignmentResult =
                    await ticketAssignment.assignTicketToMember(
                      glpiResponse.id,
                      teamId
                    );
                  console.log(
                    `✅ Ticket ${glpiResponse.id} assigned to support employee ${assignmentResult.assignedTo} (workload-based assignment)`
                  );

                  // Store assignment info in result for client display
                  if (result) {
                    result.assignedTo = assignmentResult.assignedTo;
                    result.assignedToName = assignmentResult.assignedToName;
                    result.assignmentMethod = "workload_based";
                  }
                } catch (assignmentError) {
                  console.error(
                    "Ticket assignment failed (non-critical):",
                    assignmentError
                  );
                  // Don't fail ticket creation if assignment fails
                }
              } else {
                console.log(
                  `⚠️ Ticket ${glpiResponse.id} has no team assignment - skipping auto-assignment`
                );
              }
            }

            // Update SLA tracking for ticket updates
            if (action === "update" && requestBody.id) {
              try {
                console.log(
                  "🔄 Updating SLA tracking for ticket:",
                  requestBody.id
                );
                await slaEngine.processTicketSla(requestBody.id);
              } catch (slaError) {
                console.error("SLA update failed (non-critical):", slaError);
              }
            }
          } catch (supabaseError) {
            console.error("Supabase ticket sync failed:", supabaseError);
          }
        }

        result = {
          success: true,
          action: action,
          glpi_api_called: true,
          data: glpiResponse,
          glpi_response: glpiResponse,
        };
      } catch (glpiError) {
        console.error("GLPI API call failed:", glpiError);
        result = {
          success: false,
          action: action,
          glpi_api_called: true,
          error: glpiError.message,
          fallback_message: `GLPI ${action} action failed. Please try again or contact support.`,
        };
      }
    }

    console.log("Pipeline result:", result);
    return { action, requestBody, result };
  } catch (error) {
    console.error("Pipeline error:", error);
    // Fallback to self-service on error
    const fallbackResponse = await handleGeneralQuery(userMessage);
    return {
      action: "general",
      requestBody: null,
      result: {
        success: false,
        message: fallbackResponse,
        error: error.message,
        glpi_api_called: false,
      },
    };
  }
}
