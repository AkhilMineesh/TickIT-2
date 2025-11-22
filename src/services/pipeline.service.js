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
  userEmail = null
) {
  console.log("=== STARTING 3-PART PIPELINE ===");
  console.log("📥 PART 1: Collected message:", userMessage.substring(0, 100));
  console.log("📧 Source:", source, userEmail ? `| User: ${userEmail}` : "");

  try {
    // PART 1.5: Check Knowledge Base FIRST (before routing)
    console.log("📚 PART 1.5: Checking knowledge base...");
    const kbResults = await searchArticles(userMessage, {
      limit: 3,
      minRelevance: 0.4, // Only show highly relevant articles
    });

    // If relevant articles found, suggest them first
    if (kbResults.articles && kbResults.articles.length > 0) {
      console.log(`📖 Found ${kbResults.articles.length} relevant KB articles`);
      return {
        success: true,
        action: "knowledge_base",
        kb_articles: kbResults.articles,
        kb_query: userMessage,
        message: `I found ${kbResults.articles.length} article(s) that might help. Please check if they resolve your issue.`,
        glpi_api_called: false,
      };
    }

    console.log("📚 No relevant KB articles found, proceeding with normal flow");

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
              if (
                requestBody._groups_id_assign ||
                requestBody._groups_assign_id
              ) {
                try {
                  const teamId =
                    requestBody._groups_id_assign ||
                    requestBody._groups_assign_id;
                  console.log(
                    `👤 Assigning ticket ${glpiResponse.id} to team ${teamId} member...`
                  );
                  const assignmentResult =
                    await ticketAssignment.assignTicketToMember(
                      glpiResponse.id,
                      teamId
                    );
                  console.log(
                    `✅ Ticket assigned to user ${assignmentResult.assignedTo}`
                  );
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
