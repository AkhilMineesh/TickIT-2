import { getOpenAIClient, isOpenAIConfigured } from "@/lib/openai";
import { createClient } from "@supabase/supabase-js";
import { actionExecutor } from "./action-executor.service";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

class TicketAutoResolutionService {
  constructor() {
    this.ticketDetailsTable = "ticket_details";
    this.solmanTicketsTable = "solman_tickets";

    // Basic tasks that can be auto-resolved
    this.autoResolvablePatterns = [
      "password reset",
      "forgot password",
      "reset password",
      "password expired",
      "unlock account",
      "account locked",
      "cannot login",
      "login issue",
      "access denied",
      "permission denied",
      "how to",
      "where is",
      "how do i",
      "where can i find",
      "simple question",
      "faq",
      "quick question",
    ];
  }

  /**
   * Analyze a ticket to determine if it can be auto-resolved
   * @param {Object} ticket - Ticket object
   * @param {string} ticketSource - 'glpi' or 'solman'
   * @returns {Promise<Object>} Analysis result with canAutoResolve flag and solution
   */
  async analyzeTicketForAutoResolution(ticket, ticketSource = "glpi") {
    try {
      if (!isOpenAIConfigured()) {
        console.log(
          "⚠️ OpenAI not configured, skipping auto-resolution analysis"
        );
        return { canAutoResolve: false, reason: "AI not configured" };
      }

      console.log(
        `🤖 Analyzing ticket for auto-resolution (source: ${ticketSource})...`
      );
      console.log(`   Ticket ID: ${ticket.id || "new"}`);

      const ticketContent = this.extractTicketContent(ticket, ticketSource);
      const ticketTitle = ticket.name || ticket.title || "";

      // Quick pattern check first (faster)
      const isBasicTask = this.isBasicTask(ticketTitle, ticketContent);

      if (!isBasicTask) {
        console.log("   ❌ Not a basic task - requires human intervention");
        return {
          canAutoResolve: false,
          reason: "Complex issue requiring human support",
        };
      }

      // Use AI to analyze and generate solution
      const analysis = await this.analyzeWithAI(
        ticketTitle,
        ticketContent,
        ticketSource
      );

      if (analysis.canAutoResolve && analysis.confidence >= 70) {
        console.log(
          `   ✅ Can auto-resolve (confidence: ${analysis.confidence}%)`
        );

        // Try to actually execute the action (password reset, account unlock, etc.)
        let executionResult = null;
        try {
          console.log(`   ⚡ Attempting to execute action automatically...`);
          // Pass full ticket object for authorization verification
          executionResult = await actionExecutor.executeAction(
            ticketTitle,
            ticketContent,
            ticket // Pass ticket for authorization checks
          );

          if (executionResult.executed) {
            console.log(
              `   ✅ Action executed successfully: ${executionResult.action}`
            );
            // Update solution with actual execution results
            analysis.solution = this.buildSolutionFromExecution(
              executionResult,
              analysis.solution
            );
            analysis.resolutionNotes = `Action automatically executed: ${executionResult.action}. ${executionResult.message}`;
          } else if (executionResult.requiresVerification) {
            // Action requires verification - store this info for UI
            console.log(
              `   🔐 Action requires verification: ${executionResult.verificationMethod}`
            );
            analysis.requiresVerification = true;
            analysis.verificationMethod = executionResult.verificationMethod;
            analysis.verificationContact = executionResult.contact;
            analysis.verificationAction = executionResult.action;
            analysis.verificationMessage = executionResult.message;
            analysis.resolutionNotes = `Action requires verification. ${executionResult.message}`;
          } else {
            console.log(
              `   ⚠️  Action could not be executed: ${executionResult.reason}`
            );
            // Keep the original solution but note that action wasn't executed
            analysis.resolutionNotes = `Auto-resolution attempted but action could not be executed automatically: ${executionResult.reason}. Please follow manual steps below.`;
          }
        } catch (execError) {
          console.error(`   ❌ Error executing action:`, execError);
          // Continue with instructions-based resolution
          analysis.resolutionNotes = `Auto-resolution attempted but encountered an error. Please follow manual steps below.`;
        }

        return {
          canAutoResolve: true,
          confidence: analysis.confidence,
          solution: analysis.solution,
          troubleshootingSteps: analysis.troubleshootingSteps,
          systemDetails: analysis.systemDetails,
          issueDescription: analysis.issueDescription,
          resolutionNotes: analysis.resolutionNotes,
          actionExecuted: executionResult?.executed || false,
          executionResult: executionResult || null,
        };
      } else {
        console.log(
          `   ❌ Cannot auto-resolve (confidence: ${analysis.confidence}%)`
        );
        return {
          canAutoResolve: false,
          reason: analysis.reason || "Low confidence or complex issue",
          confidence: analysis.confidence,
        };
      }
    } catch (error) {
      console.error("❌ Error analyzing ticket for auto-resolution:", error);
      return { canAutoResolve: false, reason: error.message };
    }
  }

  /**
   * Check if ticket matches basic task patterns
   */
  isBasicTask(title, content) {
    const combined = `${title} ${content}`.toLowerCase();
    return this.autoResolvablePatterns.some((pattern) =>
      combined.includes(pattern)
    );
  }

  /**
   * Extract ticket content for analysis
   */
  extractTicketContent(ticket, source) {
    if (source === "solman") {
      return ticket.description || ticket.title || "";
    }
    return ticket.content || ticket.name || ticket.description || "";
  }

  /**
   * Use AI to analyze ticket and determine if it can be auto-resolved
   */
  async analyzeWithAI(title, content, ticketSource) {
    try {
      const openai = getOpenAIClient();

      const prompt = `You are an IT support ticket analysis system. Analyze the following ticket and determine if it can be automatically resolved with a simple solution.

TICKET TITLE: "${title}"
TICKET CONTENT: "${content.substring(0, 2000)}"

BASIC TASKS THAT CAN BE AUTO-RESOLVED:
- Password resets and account unlocks
- Simple "how-to" questions
- FAQ-style questions
- Access/permission requests that follow standard procedures
- Simple configuration questions
- Basic troubleshooting steps

COMPLEX TASKS THAT REQUIRE HUMAN INTERVENTION:
- Hardware failures
- Security incidents
- Data loss or corruption
- System outages
- Complex technical issues
- Issues requiring investigation
- Problems affecting multiple users
- Critical system failures

ANALYSIS REQUIREMENTS:
1. Determine if this is a basic task that can be resolved with standard instructions
2. If yes, provide a clear solution with step-by-step instructions
3. Provide troubleshooting steps that were attempted/considered
4. Extract any relevant system details mentioned
5. Generate a clear issue description
6. Provide resolution notes

Respond with ONLY valid JSON in this exact format:
{
  "canAutoResolve": true/false,
  "confidence": 0-100,
  "reason": "Brief explanation of why it can/cannot be auto-resolved",
  "solution": "Step-by-step solution if canAutoResolve is true",
  "troubleshootingSteps": "Steps that were considered or attempted",
  "systemDetails": "Any relevant system/environment details mentioned",
  "issueDescription": "Clear description of the issue",
  "resolutionNotes": "Brief notes about the resolution"
}

If canAutoResolve is false, you can omit solution, troubleshootingSteps, systemDetails, and resolutionNotes.`;

      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        temperature: 0.2,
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
        max_tokens: 1500,
      });

      const text = response.choices[0]?.message?.content;
      if (!text) {
        throw new Error("No response from AI");
      }

      // Extract JSON from response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        return result;
      }

      throw new Error("Could not parse AI response");
    } catch (error) {
      console.error("Error in AI analysis:", error);
      // Fallback: return cannot auto-resolve
      return {
        canAutoResolve: false,
        confidence: 0,
        reason: error.message,
      };
    }
  }

  /**
   * Auto-resolve a ticket
   * @param {number} ticketId - Ticket ID
   * @param {Object} resolutionData - Resolution data from analysis
   * @param {string} ticketSource - 'glpi' or 'solman'
   * @returns {Promise<Object>} Resolution result
   */
  async autoResolveTicket(ticketId, resolutionData, ticketSource = "glpi") {
    try {
      console.log(
        `🔧 Auto-resolving ticket ${ticketId} (source: ${ticketSource})...`
      );

      const updateData = {
        updated_at: new Date().toISOString(),
      };

      if (ticketSource === "glpi") {
        // Update ticket_details table
        updateData.status_id = 5; // Solved
        updateData.status_label = "Solved";

        // Populate the three fields we discussed
        if (resolutionData.issueDescription) {
          updateData.issue_description = resolutionData.issueDescription;
        }
        if (resolutionData.troubleshootingSteps) {
          updateData.troubleshooting_attempted =
            resolutionData.troubleshootingSteps;
        }
        if (resolutionData.systemDetails) {
          updateData.system_details = resolutionData.systemDetails;
        }

        // Store verification info if action requires verification
        if (resolutionData.requiresVerification) {
          // Store as JSON in a text field (or create a separate column if needed)
          updateData.verification_info = JSON.stringify({
            requiresVerification: true,
            method: resolutionData.verificationMethod,
            contact: resolutionData.verificationContact,
            action: resolutionData.verificationAction,
            message: resolutionData.verificationMessage,
          });
          // Don't mark as solved yet - wait for verification
          updateData.status_id = 2; // Processing (assigned) - pending verification
          updateData.status_label = "Pending Verification";
        }

        const { data, error } = await supabase
          .from(this.ticketDetailsTable)
          .update(updateData)
          .eq("id", ticketId)
          .select()
          .single();

        if (error) {
          throw error;
        }

        console.log(`✅ Ticket ${ticketId} auto-resolved successfully`);
        return {
          success: true,
          ticket_id: ticketId,
          status: "Solved",
          data,
        };
      } else {
        // Update solman_tickets table
        updateData.status = "Solved";
        updateData.resolution =
          resolutionData.solution ||
          resolutionData.resolutionNotes ||
          "Auto-resolved by AI";
        updateData.resolution_notes =
          resolutionData.resolutionNotes || resolutionData.solution || "";

        const { data, error } = await supabase
          .from(this.solmanTicketsTable)
          .update(updateData)
          .eq("id", ticketId)
          .select()
          .single();

        if (error) {
          throw error;
        }

        console.log(`✅ Solman ticket ${ticketId} auto-resolved successfully`);
        return {
          success: true,
          ticket_id: ticketId,
          status: "Solved",
          data,
        };
      }
    } catch (error) {
      console.error(`❌ Error auto-resolving ticket ${ticketId}:`, error);
      return {
        success: false,
        ticket_id: ticketId,
        error: error.message,
      };
    }
  }

  /**
   * Build solution text from execution result
   */
  buildSolutionFromExecution(executionResult, originalSolution) {
    if (!executionResult.executed || !executionResult.executionResult) {
      return originalSolution;
    }

    const exec = executionResult.executionResult;
    let solution = `✅ **Action Automatically Completed:** ${executionResult.action}\n\n`;

    if (exec.message) {
      solution += `${exec.message}\n\n`;
    }

    if (exec.instructions && Array.isArray(exec.instructions)) {
      solution += `**Next Steps:**\n`;
      exec.instructions.forEach((step, index) => {
        solution += `${index + 1}. ${step}\n`;
      });
      solution += `\n`;
    }

    // Add original solution as additional context if available
    if (originalSolution && originalSolution !== solution) {
      solution += `\n---\n\n**Additional Information:**\n${originalSolution}`;
    }

    return solution;
  }

  /**
   * Main function: Check ticket and auto-resolve if possible
   * @param {Object} ticket - Ticket object
   * @param {string} ticketSource - 'glpi' or 'solman'
   * @returns {Promise<Object>} Auto-resolution result
   */
  async checkAndAutoResolve(ticket, ticketSource = "glpi") {
    try {
      // Only check new tickets (status 1 = New)
      const currentStatus =
        ticketSource === "glpi"
          ? ticket.status_id || ticket.status
          : ticket.status || "New";

      if (currentStatus !== 1 && currentStatus !== "New") {
        console.log(
          `ℹ️  Ticket ${ticket.id} is not in 'New' status, skipping auto-resolution`
        );
        return {
          autoResolved: false,
          reason: "Ticket not in New status",
        };
      }

      // Analyze ticket
      const analysis = await this.analyzeTicketForAutoResolution(
        ticket,
        ticketSource
      );

      if (!analysis.canAutoResolve) {
        return {
          autoResolved: false,
          reason: analysis.reason || "Cannot be auto-resolved",
          confidence: analysis.confidence,
        };
      }

      // Auto-resolve the ticket
      if (ticket.id) {
        const resolutionResult = await this.autoResolveTicket(
          ticket.id,
          analysis,
          ticketSource
        );

        return {
          autoResolved: true,
          ticket_id: ticket.id,
          confidence: analysis.confidence,
          solution: analysis.solution,
          resolutionResult,
        };
      } else {
        // Ticket doesn't have ID yet (new ticket)
        return {
          autoResolved: true,
          confidence: analysis.confidence,
          solution: analysis.solution,
          note: "Ticket will be auto-resolved when saved",
          resolutionData: analysis,
        };
      }
    } catch (error) {
      console.error("Error in checkAndAutoResolve:", error);
      return {
        autoResolved: false,
        error: error.message,
      };
    }
  }
}

// Export singleton instance
export const ticketAutoResolution = new TicketAutoResolutionService();
