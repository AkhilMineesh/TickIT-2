import { determineGLPIAction } from "./llm-router.service";
import { generateGLPIRequestBody } from "./glpi-request-generator.service";
import { handleGeneralQuery } from "./self-service.service";
import { searchArticles } from "./knowledge-base.service";
import { glpi } from "@/lib/glpi";
import { executeTicketAction } from "./supabase.service";
import { slaEngine } from "./sla-engine.service";
import { ticketAssignment } from "./ticket-assignment.service";
import { ticketRateLimiter } from "./ticket-rate-limiter.service";
import { glpiPollingService } from "./glpi-polling.service";
import { ticketAutoResolution } from "./ticket-auto-resolution.service";
import { actionExecutor } from "./action-executor.service";
import { verificationService } from "./verification.service";
import { commandDetector } from "./command-detector.service";
import { commandExecutor } from "./command-executor.service";
import { problemCommandMapper } from "./problem-command-mapper.service";
import { mcpClient } from "./mcp-client.service";
import { createClient } from "@supabase/supabase-js";

/**
 * Detect if a ticket is SAP-related
 * SAP tickets should be created directly in Supabase, not in GLPI
 */
function detectSapTicket(userMessage) {
  if (!userMessage) return false;

  const messageLower = userMessage.toLowerCase();
  const sapKeywords = [
    "sap",
    "solman",
    "solution manager",
    "erp",
    "sap fico",
    "sap mm",
    "sap sd",
    "sap hcm",
    "sap bw",
    "sap basis",
    "sap transaction",
    "sap module",
    "sap report",
    "sap workflow",
    "sap system",
    "sap access",
    "sap login",
    "sap error",
    "sap issue",
  ];

  return sapKeywords.some((keyword) => messageLower.includes(keyword));
}

export async function processUserRequest(
  userMessage,
  source = "chat",
  userEmail = null,
  skipKB = false, // Flag to skip KB search (e.g., when user explicitly requests ticket after viewing KB)
  language = "en" // Language preference for multi-language support (en, hi, hinglish)
) {
  console.log("=== STARTING 3-PART PIPELINE ===");
  console.log("📥 PART 1: Collected message:", userMessage.substring(0, 100));
  console.log("📧 Source:", source, userEmail ? `| User: ${userEmail}` : "");
  console.log("🔍 Skip KB search:", skipKB);
  console.log("🌐 Language:", language);

  try {
    // PART 0.5: Check for direct password reset requests FIRST (before KB search and ticket creation)
    // If user says "I forgot my password" or similar, handle it directly - NO KB articles, NO tickets
    const passwordResetPatterns = [
      "forgot password",
      "forgot my password",
      "reset password",
      "reset my password",
      "can't login",
      "cannot login",
      "password expired",
      "password reset",
      "i forgot my password",
      "i need to reset my password",
    ];

    const messageLower = userMessage.toLowerCase();
    const isPasswordResetRequest = passwordResetPatterns.some((pattern) =>
      messageLower.includes(pattern)
    );

    if (isPasswordResetRequest && userEmail) {
      console.log(
        "🔐 Password reset request detected - handling directly (no KB, no ticket)"
      );

      try {
        // Ensure userEmail is a string
        const emailString =
          typeof userEmail === "string"
            ? userEmail.toLowerCase().trim()
            : String(userEmail || "")
                .toLowerCase()
                .trim();

        if (!emailString) {
          return {
            success: false,
            action: "password_reset",
            error: "Email address is required for password reset",
            message:
              "I need your email address to reset your password. Please make sure you're logged in or provide your email.",
            ticket_created: false,
          };
        }

        // Get user from database
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL,
          process.env.SUPABASE_SERVICE_ROLE_KEY
        );

        const { data: user, error: userError } = await supabase
          .from("users")
          .select("user_id, email, full_name, username")
          .eq("email", emailString)
          .maybeSingle();

        if (userError || !user) {
          return {
            success: true,
            action: "password_reset",
            requiresVerification: true,
            error: "User not found. Please check your email address.",
            message:
              "I couldn't find your account. Please make sure you're using the correct email address.",
            ticket_created: false,
            prevent_ticket_creation: true,
          };
        }

        // Initiate verification
        const verificationResult =
          await verificationService.initiateVerification(
            user,
            "password_reset",
            "email"
          );

        if (verificationResult.success) {
          return {
            success: true,
            action: "password_reset",
            requiresVerification: true,
            verificationMethod: verificationResult.method,
            contact: user.email,
            user_id: user.user_id,
            message: `I've sent a verification code to ${user.email.replace(
              /(.{2})(.*)(@.*)/,
              "$1***$3"
            )}. Please enter the code to reset your password.`,
            // Don't create ticket - handle directly
            ticket_created: false,
            prevent_ticket_creation: true,
          };
        } else {
          return {
            success: false,
            action: "password_reset",
            error:
              verificationResult.error || "Failed to send verification code",
            message:
              "I'm having trouble sending the verification code. Please try again or contact IT support.",
            ticket_created: false,
            prevent_ticket_creation: true,
          };
        }
      } catch (error) {
        console.error("Error handling password reset:", error);
        return {
          success: false,
          action: "password_reset",
          error: error.message,
          message:
            "An error occurred while processing your password reset request. Please try again.",
          ticket_created: false,
          prevent_ticket_creation: true,
        };
      }
    }

    // PART 0.6: Check for command-solvable queries (only in chat interface)
    // This allows auto-execution of simple commands like system info, DNS flush, etc.
    if (source === "chat") {
      console.log(
        "🔧 PART 0.6: Checking if query can be solved with a command..."
      );

      try {
        // Use MCP client to detect commands (provides MCP tool interface)
        // This integrates MCP tools with the chat interface
        const commandDetection = await mcpClient.detectCommand(userMessage);

        if (commandDetection.canExecute && commandDetection.command) {
          console.log(
            `✅ Explicit command detected: ${commandDetection.command} (${commandDetection.confidence} confidence)`
          );
          console.log(`📝 Reason: ${commandDetection.reason}`);

          // Return confirmation request instead of executing immediately
          // User must confirm before command is executed
          const commandDesc =
            commandDetection.description ||
            commandDetection.commandDescription ||
            commandDetection.command ||
            "this command";

          return {
            success: true,
            action: "command_confirmation_required",
            command: commandDetection.command,
            commandKey: commandDetection.commandKey,
            commandDescription: commandDesc,
            confidence: commandDetection.confidence,
            reason: commandDetection.reason,
            userQuery: userMessage, // Include original user query for output analysis
            message: `I can help you with that by running: **${commandDesc}**\n\nWould you like me to execute this command? Please confirm to proceed.`,
            ticket_created: false,
            prevent_ticket_creation: true, // Don't create ticket for command-solvable queries
          };
        }

        // If no explicit command, check if the problem can be solved with a command
        // Use MCP client for problem detection (provides MCP tool interface)
        console.log("🔍 Checking if problem can be solved with a command...");
        const problemDetection = await mcpClient.detectProblemCommand(
          userMessage
        );

        if (problemDetection.canSolve && problemDetection.command) {
          console.log(
            `✅ Problem-solvable command detected: ${problemDetection.command} (${problemDetection.confidence} confidence)`
          );
          console.log(`📝 Explanation: ${problemDetection.explanation}`);

          // Return confirmation request with problem explanation
          const problemDesc =
            problemDetection.description ||
            problemDetection.commandDescription ||
            problemDetection.command ||
            "this command";

          return {
            success: true,
            action: "command_confirmation_required",
            command: problemDetection.command,
            commandKey: problemDetection.commandKey,
            commandDescription: problemDesc,
            confidence: problemDetection.confidence,
            reason: problemDetection.reason,
            explanation: problemDetection.explanation,
            userQuery: userMessage, // Include original user query for output analysis
            message: `${
              problemDetection.explanation || "I can help resolve this issue."
            }\n\nI can run **${problemDesc}** to help resolve this. Would you like me to execute this command?`,
            ticket_created: false,
            prevent_ticket_creation: true, // Don't create ticket if command can solve it
          };
        } else {
          console.log(
            `⏭️ No command detected for problem: ${
              problemDetection.reason || "No match found"
            }`
          );
        }
      } catch (error) {
        console.error("Error in command/problem detection:", error);
        // Continue with normal pipeline if command detection fails
      }
    }

    // PART 1: Check Knowledge Base (after password reset and command checks)
    // This prevents ticket creation if a relevant KB article exists
    // Skip if user explicitly requested ticket creation after viewing KB articles
    let kbResults = { articles: [], total: 0 };

    if (!skipKB) {
      console.log(
        "📚 PART 1: Checking knowledge base BEFORE ticket creation..."
      );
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
          "⚠️ No articles found with 50% threshold, trying vector search with lower 30% threshold..."
        );
        kbResults = await searchArticles(userMessage, {
          limit: 3,
          minRelevance: 0.3, // Lower threshold for better matching
          useVectorSearch: true, // Ensure vector search is still used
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
      console.log(
        "⏭️ Skipping KB search - user explicitly requested ticket creation"
      );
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
      console.log(
        "⏭️ Skipping KB search - user explicitly requested ticket creation"
      );
    }

    // PART 2: Analysis & Routing
    console.log("🤖 PART 2: Analyzing with LLM router...");
    const action = await determineGLPIAction(userMessage, language);
    console.log("LLM determined action:", action);

    // Check if this is an SAP-related ticket (should NOT go to GLPI)
    const isSapTicket = detectSapTicket(userMessage);
    if (isSapTicket) {
      console.log(
        "🔵 SAP ticket detected - will create directly in Supabase (skipping GLPI)"
      );
    }

    let result;
    let requestBody = null;

    if (action === "general") {
      // Self-service - no GLPI API call needed
      console.log("💡 PART 3: Handling general query (self-service)");
      const selfServiceResponse = await handleGeneralQuery(
        userMessage,
        language
      );
      result = {
        success: true,
        message: selfServiceResponse,
        action: "general",
        glpi_api_called: false,
      };
    } else if (isSapTicket && action === "create") {
      // SAP tickets - create in solman_tickets table (skip GLPI and ticket_details)
      console.log(
        "🔵 PART 3: Creating SAP ticket in solman_tickets table (skipping GLPI and ticket_details)"
      );

      // Check rate limit before creating ticket
      console.log(
        "🔒 Checking rate limit for SAP ticket, userEmail:",
        userEmail
      );
      const rateLimitCheck = await ticketRateLimiter.checkRateLimit(userEmail);
      console.log("🔒 Rate limit check result:", rateLimitCheck);
      if (!rateLimitCheck.allowed) {
        console.log("⛔ Rate limit exceeded:", rateLimitCheck.reason);
        return {
          success: false,
          action: "rate_limited",
          message: rateLimitCheck.reason,
          rateLimitInfo: {
            waitTime: rateLimitCheck.waitTime,
            limitType: rateLimitCheck.limitType,
          },
          ticket_created: false,
        };
      }

      requestBody = await generateGLPIRequestBody(
        userMessage,
        action,
        source,
        userEmail,
        language
      );
      console.log("Generated request body:", requestBody);

      // PART 2.5: Sentiment Analysis & Priority Adjustment (for SAP tickets)
      if (action === "create" && requestBody.priority) {
        try {
          const { analyzeSentiment, adjustPriorityBySentiment } = await import(
            "./sentiment-analysis.service.js"
          );
          const sentiment = await analyzeSentiment(userMessage);
          const originalPriority = requestBody.priority;
          const adjustedPriority = adjustPriorityBySentiment(
            sentiment,
            originalPriority
          );

          if (adjustedPriority !== originalPriority) {
            console.log(
              `📊 Sentiment analysis: ${
                sentiment.label
              } (score: ${sentiment.score.toFixed(
                2
              )}) - Priority adjusted from ${originalPriority} to ${adjustedPriority}`
            );
            requestBody.priority = adjustedPriority;
          } else {
            console.log(
              `📊 Sentiment analysis: ${
                sentiment.label
              } (score: ${sentiment.score.toFixed(
                2
              )}) - Priority unchanged: ${originalPriority}`
            );
          }
        } catch (sentimentError) {
          console.warn(
            "Sentiment analysis failed (non-critical):",
            sentimentError
          );
          // Continue without adjustment
        }
      }

      // Create ticket in solman_tickets table
      try {
        const { createClient } = await import("@supabase/supabase-js");
        const supabaseClient = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL,
          process.env.SUPABASE_SERVICE_ROLE_KEY
        );

        // Map requestBody fields to solman_tickets schema
        // Get requester name from email if available
        let requesterName = userEmail || "Unknown";
        if (userEmail) {
          try {
            const { data: requesterData } = await supabaseClient
              .from("users")
              .select("full_name, email")
              .eq("email", userEmail)
              .maybeSingle();

            if (requesterData?.full_name) {
              requesterName = requesterData.full_name;
            }
          } catch (err) {
            console.warn("Could not fetch requester name:", err);
          }
        }

        // Map priority from number to text
        // Map priority to text - matches PRIORITY_LABELS from ticket_details
        // 1=Very Low, 2=Low, 3=Medium, 4=High, 5=Very High, 6=Major
        const priorityMap = {
          1: "Very Low",
          2: "Low",
          3: "Medium",
          4: "High",
          5: "Very High",
          6: "Major", // Changed from "Critical" to "Major" to match ticket_details
        };
        const priorityText = priorityMap[requestBody.priority] || "Medium";

        // Map status from number to text
        // Since tickets are auto-assigned immediately, default to "Processing" instead of "New"
        const statusMap = {
          1: "New",
          2: "Processing",
          3: "Planned",
          4: "Pending",
          5: "Solved",
          6: "Closed",
        };
        // Default to "Processing" since tickets are auto-assigned immediately
        // Only use "New" if explicitly set by AI or if assignment fails
        const statusText = statusMap[requestBody.status] || "Processing";

        // Determine incident_type from category
        const categoryMap = {
          1: "VPN Access",
          2: "Network Issues",
          3: "Software Installation",
          4: "Hardware Repair",
          5: "Phone/Telecom",
          6: "Permissions & Access",
          7: "Database Issues",
          8: "Server Issues",
          9: "Security Incidents",
          10: "Application Access/Onboarding",
          11: "System Integration",
          12: "General IT",
        };
        const incidentType =
          categoryMap[requestBody.itilcategories_id] || "General IT";

        // Check for similar parent ticket before creating
        const { findSimilarParentTicket } = await import(
          "./ticket-similarity.service.js"
        );
        const parentTicketMatch = await findSimilarParentTicket({
          title: requestBody.name || "SAP Issue",
          description: requestBody.content || userMessage,
          category: incidentType,
        });

        // Prepare solman_tickets record
        const solmanTicket = {
          title: requestBody.name || "SAP Issue",
          description: requestBody.content || userMessage,
          incident_type: incidentType,
          status: statusText,
          priority: priorityText,
          requester_email: userEmail,
          requester_name: requesterName,
          assigned_to: null, // Will be set after assignment (unless linked)
          category: incidentType,
          group_assigned_id:
            requestBody._groups_id_assign ||
            requestBody._groups_assign_id ||
            null,
          // Link to parent ticket if found
          ...(parentTicketMatch
            ? {
                parent_ticket_id: parentTicketMatch.parent_ticket_id,
                parent_ticket_type: parentTicketMatch.parent_ticket_type,
                is_linked: true,
                linked_ticket_status: "pending_resolution",
                assigned_to: null, // Linked tickets are not assigned
                group_assigned_id: null, // Linked tickets are not assigned to teams
                status: "New", // Linked tickets start as "New"
              }
            : {}),
        };

        if (parentTicketMatch) {
          console.log(
            `🔗 Linking new ticket to parent ${parentTicketMatch.parent_ticket_type}#${parentTicketMatch.parent_ticket_id} (similarity: ${(parentTicketMatch.similarity_score * 100).toFixed(1)}%)`
          );
        }

        console.log(`📝 Creating SAP ticket in solman_tickets table...`);
        const { data: solmanResult, error: solmanError } = await supabaseClient
          .from("solman_tickets")
          .insert(solmanTicket)
          .select()
          .single();

        if (solmanError) {
          throw new Error(
            `Failed to create SAP ticket: ${solmanError.message}`
          );
        }

        const solmanTicketId = solmanResult.id;
        console.log(
          `✅ SAP ticket created in solman_tickets: #${solmanTicketId}`
        );

        // Assign ticket to team member (if team is assigned)
        let assignmentInfo = {
          assignedTo: null,
          assignedToName: null,
          assignmentMethod: null,
        };

        if (requestBody._groups_id_assign || requestBody._groups_assign_id) {
          try {
            const teamId =
              requestBody._groups_id_assign || requestBody._groups_assign_id;
            console.log(
              `👤 Calculating workload and assigning SAP ticket ${solmanTicketId} to team ${teamId} member...`
            );

            // Get least busy team member using workload calculator
            const { workloadCalculator } = await import(
              "./workload-calculator.service.js"
            );
            const member = await workloadCalculator.getLeastBusyMember(teamId);

            console.log(
              `🔍 getLeastBusyMember returned:`,
              member
                ? {
                    userId: member.userId,
                    user_id: member.user_id,
                    glpi_id: member.glpi_id,
                    full_name: member.full_name,
                    role: member.role,
                    workload: member.workload,
                  }
                : null
            );

            if (member && member.role === "support employee") {
              // getLeastBusyMember returns userId field (set from user_id)
              // This is the correct field to use for assignment
              // The _users_id_assign column references users.user_id, not glpi_id
              const userId = member.userId;

              if (!userId || userId === -1 || userId === '-1') {
                console.error(
                  `⚠️ Invalid userId for member: ${
                    member.full_name || "Unknown"
                  } (userId: ${userId}). Skipping assignment.`
                );
                console.error("Member object:", member);
                console.error("Available fields:", Object.keys(member));
                // Skip assignment for this member
              } else {
                // Ensure userId is a string (assigned_to is text field in solman_tickets)
                const userIdString = String(userId);

                console.log(
                  `🔍 Assignment details: userId=${userIdString}, member=${member.full_name}, team=${teamId}`
                );

                // Get member name
                let memberName = member.full_name || userIdString;

                console.log(
                  `📋 Assigning SAP ticket ${solmanTicketId} to user: ${userIdString} (${memberName})`
                );

                // Update solman_tickets with assignment
                // Note: solman_tickets.assigned_to is text field - store user_id as string
                const { error: updateError } = await supabaseClient
                  .from("solman_tickets")
                  .update({
                    assigned_to: userIdString, // Store user_id as string
                    status: "Processing", // Update status when assigned
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", solmanTicketId);

                if (updateError) {
                  console.error(
                    "Failed to update solman_tickets assignment:",
                    updateError
                  );
                } else {
                  console.log(
                    `✅ SAP ticket ${solmanTicketId} assigned to support employee ${memberName} (user_id: ${userIdString}, workload: ${member.workload})`
                  );

                  // Verify the assignment was saved correctly
                  const { data: verifyTicket } = await supabaseClient
                    .from("solman_tickets")
                    .select("assigned_to, status")
                    .eq("id", solmanTicketId)
                    .single();

                  console.log(
                    `🔍 Verification - Ticket ${solmanTicketId} assigned_to: ${verifyTicket?.assigned_to}, status: ${verifyTicket?.status}`
                  );

                  assignmentInfo = {
                    assignedTo: userIdString,
                    assignedToName: memberName,
                    assignmentMethod: "workload_based",
                  };
                }
              }
            } else {
              console.warn(
                `⚠️ No available support employees for team ${teamId}`
              );
            }
          } catch (assignmentError) {
            console.error(
              "SAP ticket assignment failed (non-critical):",
              assignmentError
            );
          }
        }

        // Skip SLA tracking for SAP tickets (solman_tickets)
        // SLA tracking is designed for ticket_details table structure
        // SAP tickets have different schema and don't need SLA tracking
        console.log(
          `ℹ️  Skipping SLA tracking for SAP ticket ${solmanTicketId} (solman_tickets table)`
        );

        // Check if ticket can be auto-resolved (basic tasks)
        let autoResolutionResult = null;
        try {
          console.log(
            `🤖 Checking if SAP ticket ${solmanTicketId} can be auto-resolved...`
          );
          autoResolutionResult = await ticketAutoResolution.checkAndAutoResolve(
            {
              ...solmanTicket,
              id: solmanTicketId,
            },
            "solman"
          );

          if (autoResolutionResult.autoResolved) {
            console.log(`✅ SAP ticket ${solmanTicketId} auto-resolved by AI`);
            console.log(
              `   Solution: ${autoResolutionResult.solution?.substring(
                0,
                100
              )}...`
            );
          } else {
            console.log(
              `ℹ️  SAP ticket ${solmanTicketId} requires human intervention: ${autoResolutionResult.reason}`
            );
          }
        } catch (autoResError) {
          console.error(
            "❌ Auto-resolution check failed (non-critical):",
            autoResError
          );
          // Don't fail ticket creation if auto-resolution check fails
        }

        // Create result
        result = {
          success: true,
          action: action,
          glpi_api_called: false, // SAP tickets don't go to GLPI
          sap_ticket: true, // Flag to indicate this is an SAP ticket
          solman_ticket: true, // Flag to indicate this is in solman_tickets table
          data: { id: solmanTicketId },
          ticket_created: true,
          ticket_id: solmanTicketId,
          assigned_to: assignmentInfo.assignedTo,
          assigned_to_name: assignmentInfo.assignedToName,
          assignedTo: assignmentInfo.assignedTo,
          assignedToName: assignmentInfo.assignedToName,
          assignmentMethod: assignmentInfo.assignmentMethod,
        };
      } catch (supabaseError) {
        console.error("SAP ticket creation failed:", supabaseError);
        result = {
          success: false,
          action: action,
          glpi_api_called: false,
          sap_ticket: true,
          solman_ticket: true,
          error: supabaseError.message,
          fallback_message:
            "Failed to create SAP ticket. Please try again or contact support.",
        };
      }
    } else {
      // GLPI actions - generate request and call API
      // Pass source parameter: 'chat' for chat interface, 'email' for email, 'glpi' for direct
      requestBody = await generateGLPIRequestBody(
        userMessage,
        action,
        source,
        userEmail,
        language
      );
      console.log("Generated request body:", requestBody);

      // PART 2.5: Sentiment Analysis & Priority Adjustment (for create actions)
      if (action === "create" && requestBody.priority) {
        try {
          const { analyzeSentiment, adjustPriorityBySentiment } = await import(
            "./sentiment-analysis.service.js"
          );
          const sentiment = await analyzeSentiment(userMessage);
          const originalPriority = requestBody.priority;
          const adjustedPriority = adjustPriorityBySentiment(
            sentiment,
            originalPriority
          );

          if (adjustedPriority !== originalPriority) {
            console.log(
              `📊 Sentiment analysis: ${
                sentiment.label
              } (score: ${sentiment.score.toFixed(
                2
              )}) - Priority adjusted from ${originalPriority} to ${adjustedPriority}`
            );
            requestBody.priority = adjustedPriority;
          } else {
            console.log(
              `📊 Sentiment analysis: ${
                sentiment.label
              } (score: ${sentiment.score.toFixed(
                2
              )}) - Priority unchanged: ${originalPriority}`
            );
          }
        } catch (sentimentError) {
          console.warn(
            "Sentiment analysis failed (non-critical):",
            sentimentError
          );
          // Continue without adjustment
        }
      }

      // Check rate limit before creating ticket (only for create action)
      if (action === "create") {
        console.log(
          "🔒 Checking rate limit for GLPI ticket, userEmail:",
          userEmail
        );
        const rateLimitCheck = await ticketRateLimiter.checkRateLimit(
          userEmail
        );
        console.log("🔒 Rate limit check result:", rateLimitCheck);
        if (!rateLimitCheck.allowed) {
          console.log("⛔ Rate limit exceeded:", rateLimitCheck.reason);
          return {
            success: false,
            action: "rate_limited",
            message: rateLimitCheck.reason,
            rateLimitInfo: {
              waitTime: rateLimitCheck.waitTime,
              limitType: rateLimitCheck.limitType,
            },
            ticket_created: false,
          };
        }

        // Check for similar parent ticket before creating GLPI ticket
        const { findSimilarParentTicket } = await import(
          "./ticket-similarity.service.js"
        );
        const categoryMap = {
          1: "VPN Access",
          2: "Network Issues",
          3: "Software Installation",
          4: "Hardware Repair",
          5: "Phone/Telecom",
          6: "Permissions & Access",
          7: "Database Issues",
          8: "Server Issues",
          9: "Security Incidents",
          10: "Application Access/Onboarding",
          11: "System Integration",
          12: "General IT",
        };
        const categoryLabel =
          categoryMap[requestBody.itilcategories_id] || "General IT";

        const parentTicketMatch = await findSimilarParentTicket({
          title: requestBody.name || userMessage.substring(0, 100),
          description: requestBody.content || userMessage,
          category: categoryLabel,
        });

        // Store parent ticket info for later use in Supabase sync
        if (parentTicketMatch) {
          requestBody._parent_ticket_id = parentTicketMatch.parent_ticket_id;
          requestBody._parent_ticket_type = parentTicketMatch.parent_ticket_type;
          requestBody._is_linked = true;
          console.log(
            `🔗 Will link new GLPI ticket to parent ${parentTicketMatch.parent_ticket_type}#${parentTicketMatch.parent_ticket_id} (similarity: ${(parentTicketMatch.similarity_score * 100).toFixed(1)}%)`
          );
        }
      }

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
          // Initialize assignment info for create actions
          let assignmentInfo = {
            assignedTo: null,
            assignedToName: null,
            assignmentMethod: null,
          };

          // Try to sync to Supabase first
          let syncSuccess = false;
          try {
            const supabasePayload = {
              ...requestBody,
              ...(glpiResponse?.id ? { id: glpiResponse.id } : {}),
            };

            // Add linking information if parent ticket was found
            if (action === "create" && requestBody._is_linked) {
              supabasePayload.parent_ticket_id = requestBody._parent_ticket_id;
              supabasePayload.parent_ticket_type = requestBody._parent_ticket_type;
              supabasePayload.is_linked = true;
              supabasePayload.linked_ticket_status = "pending_resolution";
              // Linked tickets are not assigned
              supabasePayload._groups_assign_id = null;
              supabasePayload._groups_id_assign = null;
              supabasePayload._users_id_assign = null;
              // Linked tickets start as "New"
              supabasePayload.status_id = 1;
              supabasePayload.status_label = "New";
            }

            await executeTicketAction(action, supabasePayload);
            syncSuccess = true;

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
            syncSuccess = false;
          }

          // For new tickets, ensure they exist in Supabase before assignment
          // If direct sync failed, try syncing from GLPI
          if (action === "create" && glpiResponse?.id && !syncSuccess) {
            console.log(
              `🔄 Direct sync failed, attempting to sync ticket ${glpiResponse.id} from GLPI...`
            );
            try {
              const syncResult = await glpiPollingService.syncTicketById(
                glpiResponse.id
              );
              if (syncResult.success) {
                console.log(
                  `✅ Successfully synced ticket ${glpiResponse.id} from GLPI`
                );
                syncSuccess = true;
              } else {
                console.error(
                  `❌ Failed to sync ticket ${glpiResponse.id} from GLPI:`,
                  syncResult.error
                );
              }
            } catch (syncError) {
              console.error(
                `❌ Error syncing ticket ${glpiResponse.id} from GLPI:`,
                syncError
              );
            }
          }

          // Assign ticket to team member (if team is assigned)
          // Only attempt if ticket exists in Supabase
          // Skip assignment for linked tickets
          if (
            action === "create" &&
            glpiResponse?.id &&
            !requestBody._is_linked
          ) {
            if (
              requestBody._groups_id_assign ||
              requestBody._groups_assign_id
            ) {
              // Verify ticket exists in Supabase before assignment
              if (!syncSuccess) {
                console.warn(
                  `⚠️ Ticket ${glpiResponse.id} not in Supabase yet - skipping assignment. Ticket will be assigned on next sync.`
                );
              } else {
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

                  // Store assignment info for result
                  assignmentInfo = {
                    assignedTo: assignmentResult.assignedTo,
                    assignedToName: assignmentResult.assignedToName,
                    assignmentMethod: "workload_based",
                  };
                } catch (assignmentError) {
                  console.error(
                    "Ticket assignment failed (non-critical):",
                    assignmentError
                  );
                  // Don't fail ticket creation if assignment fails
                }
              }
            } else {
              console.log(
                `⚠️ Ticket ${glpiResponse.id} has no team assignment - skipping auto-assignment`
              );
            }

            // Check if ticket can be auto-resolved (basic tasks)
            // Only check after ticket is synced to Supabase
            let autoResolutionResult = null;
            if (action === "create" && glpiResponse?.id && syncSuccess) {
              try {
                console.log(
                  `🤖 Checking if ticket ${glpiResponse.id} can be auto-resolved...`
                );

                // Create Supabase client for fetching ticket
                const { createClient } = await import("@supabase/supabase-js");
                const supabaseClient = createClient(
                  process.env.NEXT_PUBLIC_SUPABASE_URL,
                  process.env.SUPABASE_SERVICE_ROLE_KEY
                );

                // Fetch the ticket from Supabase to get full details
                const { data: supabaseTicket } = await supabaseClient
                  .from("ticket_details")
                  .select("*")
                  .eq("id", glpiResponse.id)
                  .single();

                if (supabaseTicket) {
                  autoResolutionResult =
                    await ticketAutoResolution.checkAndAutoResolve(
                      supabaseTicket,
                      "glpi"
                    );

                  if (autoResolutionResult.autoResolved) {
                    console.log(
                      `✅ Ticket ${glpiResponse.id} auto-resolved by AI`
                    );
                    console.log(
                      `   Solution: ${autoResolutionResult.solution?.substring(
                        0,
                        100
                      )}...`
                    );
                  } else {
                    console.log(
                      `ℹ️  Ticket ${glpiResponse.id} requires human intervention: ${autoResolutionResult.reason}`
                    );
                  }
                }
              } catch (autoResError) {
                console.error(
                  "❌ Auto-resolution check failed (non-critical):",
                  autoResError
                );
                // Don't fail ticket creation if auto-resolution check fails
              }
            }

            // Create result with assignment info
            result = {
              success: true,
              action: action,
              glpi_api_called: true,
              data: glpiResponse,
              glpi_response: glpiResponse,
              ticket_created: action === "create", // Mark that ticket was created
              ticket_id: glpiResponse?.id || glpiResponse?.data?.id,
              assigned_to: assignmentInfo.assignedTo,
              assigned_to_name: assignmentInfo.assignedToName,
              assignedTo: assignmentInfo.assignedTo,
              assignedToName: assignmentInfo.assignedToName,
              assignmentMethod: assignmentInfo.assignmentMethod,
              autoResolved: autoResolutionResult?.autoResolved || false,
              autoResolutionResult: autoResolutionResult || null,
            };
          } else {
            // For non-create actions, create result without assignment info
            result = {
              success: true,
              action: action,
              glpi_api_called: true,
              data: glpiResponse,
              glpi_response: glpiResponse,
              ticket_created: false,
            };
          }
        } else {
          // If no Supabase sync, still create result
          result = {
            success: true,
            action: action,
            glpi_api_called: true,
            data: glpiResponse,
            glpi_response: glpiResponse,
            ticket_created: action === "create",
            ticket_id: glpiResponse?.id || glpiResponse?.data?.id,
          };
        }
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
