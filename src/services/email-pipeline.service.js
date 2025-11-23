import { google } from "googleapis";
import { determineGLPIAction } from "./llm-router.service";
import { generateGLPIRequestBody } from "./glpi-request-generator.service";
import { glpi } from "@/lib/glpi";
import { executeTicketAction } from "./supabase.service";
import { slaEngine } from "./sla-engine.service";
import { ticketAssignment } from "./ticket-assignment.service";

class EmailPipelineService {
  constructor() {
    this.gmail = google.gmail({
      version: "v1",
      auth: this.getAuthClient(),
    });
    this.watcherInterval = null;
    this.isWatcherActive = false;
    this.fallbackQueue = [];
    this.processedEmails = new Set(); // Track processed emails to prevent duplicates
  }

  // Simple auth client
  getAuthClient() {
    const auth = new google.auth.OAuth2(
      process.env.GMAIL_CLIENT_ID,
      process.env.GMAIL_CLIENT_SECRET
    );

    auth.setCredentials({
      refresh_token: process.env.GMAIL_REFRESH_TOKEN,
    });

    return auth;
  }

  // Start email watcher
  startEmailWatcher() {
    if (this.isWatcherActive) {
      console.log("⚠️ Email watcher already running");
      return;
    }

    console.log("🚀 Starting email watcher...");
    this.isWatcherActive = true;

    // Initial check
    this.checkNewEmails();

    // Poll every 30 seconds
    this.watcherInterval = setInterval(() => {
      this.checkNewEmails();
    }, 30000);

    console.log("✅ Email watcher started (30s intervals)");
  }

  // Stop watcher
  stop() {
    if (this.watcherInterval) {
      clearInterval(this.watcherInterval);
      this.watcherInterval = null;
    }
    this.isWatcherActive = false;
    console.log("🛑 Email watcher stopped");
  }

  // Check for new emails
  async checkNewEmails() {
    try {
      console.log("🔍 Checking for new emails...");

      const response = await this.gmail.users.messages.list({
        userId: "me",
        q: "is:unread label:inbox",
        maxResults: 20,
      });

      const messages = response.data.messages || [];
      console.log(`📧 Found ${messages.length} new emails`);

      const processed = [];

      for (const message of messages) {
        // Skip if already processed to prevent duplicates
        if (this.processedEmails.has(message.id)) {
          console.log(`⏭️ Already processed, skipping: ${message.id}`);
          // Still mark as read even if already processed
          await this.markEmailAsRead(message.id);
          continue;
        }

        try {
          await this.processEmail(message.id);
          processed.push(message.id);
        } catch (error) {
          console.error(`❌ Failed to process ${message.id}:`, error);
          this.addToFallbackQueue(message.id);
        }
      }

      return processed;
    } catch (error) {
      console.error("💥 Error checking emails:", error);
      return [];
    }
  }

  // Process single email
  async processEmail(messageId) {
    console.log(`📨 Processing email: ${messageId}`);

    try {
      // Get email data
      const message = await this.gmail.users.messages.get({
        userId: "me",
        id: messageId,
      });

      const emailData = this.parseEmail(message.data);

      // Skip if not helpdesk email
      if (!this.isHelpdeskEmail(emailData.to)) {
        console.log(`⏭️ Skipping non-helpdesk email from: ${emailData.from}`);
        // MARK AS READ even if not helpdesk to avoid reprocessing
        await this.markEmailAsRead(messageId);
        return;
      }

      console.log(`🤖 Processing helpdesk email: "${emailData.subject}"`);

      // Process through AI pipeline
      await this.processWithAIPipeline(emailData);

      // MARK AS READ after successful processing
      await this.markEmailAsRead(messageId);

      // ADD TO PROCESSED SET to prevent duplicates
      this.processedEmails.add(messageId);

      console.log(`✅ Email processed and marked as read: ${messageId}`);
    } catch (error) {
      console.error(`💥 Failed to process email ${messageId}:`, error);

      // MARK AS READ even on error to prevent infinite retries
      try {
        await this.markEmailAsRead(messageId);
        console.log(`📭 Marked as read despite error: ${messageId}`);
      } catch (markError) {
        console.error(
          `❌ Failed to mark email as read: ${messageId}`,
          markError
        );
      }

      throw error;
    }
  }

  // Dedicated method for marking emails as read
  async markEmailAsRead(messageId) {
    try {
      await this.gmail.users.messages.modify({
        userId: "me",
        id: messageId,
        requestBody: {
          removeLabelIds: ["UNREAD"],
        },
      });
      console.log(`📭 Email marked as read: ${messageId}`);
      return true;
    } catch (error) {
      console.error(`❌ Failed to mark email as read: ${messageId}`, error);
      return false;
    }
  }

  // Parse email data
  parseEmail(message) {
    const headers = message.payload.headers;
    const subject =
      headers.find((h) => h.name === "Subject")?.value || "No Subject";
    const from = headers.find((h) => h.name === "From")?.value || "Unknown";
    const to = headers.find((h) => h.name === "To")?.value || "";

    // Extract body
    let body = "";
    if (message.payload.parts) {
      const textPart = message.payload.parts.find(
        (part) => part.mimeType === "text/plain"
      );
      if (textPart && textPart.body.data) {
        body = Buffer.from(textPart.body.data, "base64").toString();
      }
    } else if (message.payload.body.data) {
      body = Buffer.from(message.payload.body.data, "base64").toString();
    }

    return {
      id: message.id,
      subject,
      from: this.extractEmail(from),
      to: this.extractEmail(to),
      body: body || "No body content",
      date: headers.find((h) => h.name === "Date")?.value || "",
    };
  }

  // Extract email from "Name <email@domain.com>"
  extractEmail(field) {
    const match = field.match(/<([^>]+)>/);
    return match ? match[1] : field;
  }

  // Check if helpdesk email
  isHelpdeskEmail(toField) {
    const email = this.extractEmail(toField).toLowerCase();
    const helpdeskEmails =
      process.env.HELPDESK_EMAIL?.toLowerCase().split(",") || [];
    return helpdeskEmails.some((helpdesk) => email.includes(helpdesk));
  }

  // Process email through AI pipeline
  async processWithAIPipeline(emailData) {
    const emailContent = `Subject: ${emailData.subject}\n\nBody: ${emailData.body}`;

    // PART 1: Check Knowledge Base FIRST (before ticket creation)
    console.log("📚 PART 1: Checking knowledge base BEFORE ticket creation...");
    const { searchArticles } = await import("./knowledge-base.service");
    const kbResults = await searchArticles(emailContent, {
      limit: 3,
      minRelevance: 0.5, // Higher threshold - only show highly relevant articles (50%+)
    });

    // If relevant articles found, send them via email and PREVENT ticket creation
    if (kbResults.articles && kbResults.articles.length > 0) {
      console.log(
        `📖 Found ${kbResults.articles.length} relevant KB articles - PREVENTING ticket creation`
      );
      console.log(
        `📋 KB Articles found:`,
        kbResults.articles.map((a) => a.title)
      );

      // Send KB articles via email instead of creating a ticket
      await this.sendKBResponseEmail(
        emailData.from,
        emailData.subject,
        kbResults.articles
      );
      return; // Stop here - no ticket created
    }

    console.log(
      "📚 No relevant KB articles found (relevance < 50%), proceeding with ticket creation flow"
    );

    console.log("🧠 Determining action with AI...");
    const action = await determineGLPIAction(emailContent);
    console.log(`✅ AI action: ${action}`);

    if (action === "general") {
      console.log("💡 General query - sending info email");
      await this.sendInfoEmail(emailData.from, emailData.subject);
      return;
    }

    console.log("🛠️ Generating GLPI request...");
    const requestBody = await generateGLPIRequestBody(
      emailContent,
      action,
      "email",
      emailData.from
    );

    // Override requester with actual email sender (in case it wasn't passed correctly)
    requestBody._users_id_requester = emailData.from;

    console.log("⚡ Executing GLPI API...");
    let result;

    switch (action) {
      case "create":
        result = await glpi.createTicket(requestBody);
        break;
      case "update":
        if (!requestBody.id) throw new Error("Need ticket ID for update");
        const { id, ...updateFields } = requestBody;
        result = await glpi.updateTicket(id, updateFields);
        break;
      case "list":
        result = await glpi.searchTickets(requestBody);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    console.log(`✅ GLPI ${action} successful:`, result);

    // Sync to Supabase and handle assignment for new tickets
    if (action === "create" && result?.id) {
      try {
        // Sync to Supabase
        const supabasePayload = {
          ...requestBody,
          id: result.id,
        };
        await executeTicketAction("create", supabasePayload);

        // Initialize SLA tracking
        try {
          console.log(
            `🎯 Initializing SLA tracking for email ticket: ${result.id}`
          );
          await slaEngine.initializeSlaTracking(result.id, supabasePayload);
        } catch (slaError) {
          console.error("SLA initialization failed (non-critical):", slaError);
        }

        // Assign ticket to team member (if team is assigned)
        if (requestBody._groups_id_assign || requestBody._groups_assign_id) {
          try {
            const teamId =
              requestBody._groups_id_assign || requestBody._groups_assign_id;
            console.log(
              `👤 Assigning email ticket ${result.id} to team ${teamId} member...`
            );
            const assignmentResult =
              await ticketAssignment.assignTicketToMember(result.id, teamId);
            console.log(
              `✅ Email ticket assigned to user ${assignmentResult.assignedTo}`
            );
          } catch (assignmentError) {
            console.error(
              "Ticket assignment failed (non-critical):",
              assignmentError
            );
          }
        }

        // Send acknowledgment email
        await this.sendAckEmail(emailData.from, requestBody, result);
      } catch (supabaseError) {
        console.error("Supabase sync failed (non-critical):", supabaseError);
        // Still send ack email even if sync fails
        await this.sendAckEmail(emailData.from, requestBody, result);
      }
    }
  }

  // Send acknowledgment email
  async sendAckEmail(toEmail, requestBody, glpiResult) {
    const ticketId = glpiResult.id || glpiResult.data?.id;
    const subject = `Ticket #${ticketId} Created: ${requestBody.name}`;

    const body = `
Thank you for contacting POWERGRID IT Support.

Your ticket has been created:

Ticket ID: #${ticketId}
Subject: ${requestBody.name}
Priority: ${this.getPriorityText(requestBody.priority)}
Status: New

We will contact you shortly.

- POWERGRID IT Team
    `.trim();

    await this.sendEmail(toEmail, subject, body);
    console.log(`✅ Ack email sent to: ${toEmail}`);
  }

  // Send KB response email (when KB articles found)
  async sendKBResponseEmail(toEmail, originalSubject, articles) {
    const subject = `Re: ${originalSubject} - Knowledge Base Articles`;

    let body = `
Thank you for contacting POWERGRID IT Support.

We found ${articles.length} article(s) in our Knowledge Base that might help resolve your issue:

`;

    articles.forEach((article, index) => {
      const relevancePercent = Math.round((article.relevance_score || 0) * 100);
      body += `
${index + 1}. ${article.title}
   ${article.summary || article.content.substring(0, 200) + "..."}
   Category: ${article.category || "General"}
   Relevance: ${relevancePercent}%

`;
    });

    body += `
If these articles don't resolve your issue, please reply to this email and we'll create a support ticket for you.

-- POWERGRID IT Team
    `.trim();

    try {
      await this.sendEmail(toEmail, subject, body);
      console.log(`✅ KB response email sent to ${toEmail}`);
    } catch (error) {
      console.error("Failed to send KB response email:", error);
    }
  }

  // Send general info email
  async sendInfoEmail(toEmail, originalSubject) {
    const subject = `Re: ${originalSubject}`;

    const body = `
Thank you for your email.

This appears to be a general inquiry. For immediate help:

• Password reset: https://password.powergrid.com
• VPN: Cisco AnyConnect → vpn.powergrid.com  
• WiFi: POWERGRID-CORP + domain login
• Helpdesk: helpdesk@powergrid.com or x5555

For technical issues, please provide specific details.

- POWERGRID IT Team
    `.trim();

    await this.sendEmail(toEmail, subject, body);
    console.log(`✅ Info email sent to: ${toEmail}`);
  }

  // Send email helper
  async sendEmail(to, subject, body) {
    const message = [
      `To: ${to}`,
      `Subject: ${subject}`,
      "Content-Type: text/plain; charset=utf-8",
      "",
      body,
    ].join("\n");

    const encoded = Buffer.from(message)
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    await this.gmail.users.messages.send({
      userId: "me",
      requestBody: { raw: encoded },
    });
  }

  // Fallback queue methods
  addToFallbackQueue(messageId) {
    this.fallbackQueue.push(messageId);
    console.log(`📥 Added to fallback queue: ${messageId}`);
  }

  getQueueLength() {
    return this.fallbackQueue.length;
  }

  isWatcherActive() {
    return this.isWatcherActive;
  }

  // Helper
  getPriorityText(priority) {
    const map = {
      1: "Very Low",
      2: "Low",
      3: "Medium",
      4: "High",
      5: "Very High",
      6: "Major",
    };
    return map[priority] || "Medium";
  }
}

// Single instance
export const emailService = new EmailPipelineService();
