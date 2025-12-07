import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { emailService } from "@/services/email-pipeline.service";
import {
  getGLPITicketRequester,
  getSAPTicketRequester,
  createInstallationCodeEmailBody,
} from "@/utils/ticketHelpers";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * POST /api/remote-support/notify
 * Send email notification to employee about remote support installation code
 *
 * Body:
 * - ticket_id: Ticket ID
 * - ticket_source: 'glpi' or 'sap'
 * - installation_code: The installation code
 * - requester_user_id: User ID of the requester (optional)
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      ticket_id,
      ticket_source = "glpi",
      installation_code,
      requester_user_id,
    } = body;

    if (!ticket_id || !installation_code) {
      return NextResponse.json(
        { error: "Missing required fields: ticket_id, installation_code" },
        { status: 400 }
      );
    }

    // Check if notification was already sent for this installation code
    const { data: existingNotifications } = await supabase
      .from("ticket_conversations")
      .select("id, metadata")
      .eq("ticket_id", ticket_id)
      .eq("ticket_type", ticket_source) // Use ticket_type (table column name)
      .eq("message_type", "system");

    // Check if a notification was already sent for this specific installation code
    if (existingNotifications && existingNotifications.length > 0) {
      const notificationSent = existingNotifications.some((conv) => {
        const metadata = conv.metadata || {};
        return (
          metadata.type === "remote_support_notification_sent" &&
          metadata.installation_code === installation_code
        );
      });

      if (notificationSent) {
        return NextResponse.json({
          success: true,
          skipped: true,
          message: "Notification already sent",
        });
      }
    }

    // Get requester information using helper functions
    let recipientEmail = null;
    let recipientName = null;
    let ticketTitle = "";
    let requesterUserId = null;

    if (ticket_source === "glpi") {
      const result = await getGLPITicketRequester(supabase, ticket_id);
      if (result.error) {
        console.error("Error fetching GLPI ticket:", result.error);
        return NextResponse.json(
          { error: "Ticket not found" },
          { status: 404 }
        );
      }
      ({ ticketTitle, recipientEmail, recipientName, requesterUserId } =
        result);
    } else if (ticket_source === "sap") {
      const result = await getSAPTicketRequester(supabase, ticket_id);
      if (result.error) {
        console.error("Error fetching SAP ticket:", result.error);
        return NextResponse.json(
          { error: "Ticket not found" },
          { status: 404 }
        );
      }
      ({ ticketTitle, recipientEmail, recipientName, requesterUserId } =
        result);
    }

    if (!recipientEmail) {
      console.warn(
        `⚠️  No email address found for requester on ticket ${ticket_id}, cannot send notification`
      );
      return NextResponse.json(
        {
          success: false,
          error: "No email address available for requester",
        },
        { status: 400 }
      );
    }

    // Send notification via email service
    const serverUrl =
      process.env.DWSERVICE_SERVER_URL || "https://www.dwservice.net";
    const downloadPageUrl = `${serverUrl}/en/download.html`;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://your-app.com";

    const emailSubject = `Remote Support Installation Code for Ticket #${ticket_id}`;
    const emailBody = createInstallationCodeEmailBody(
      recipientName,
      ticketTitle,
      ticket_id,
      installation_code,
      downloadPageUrl,
      appUrl
    );

    try {
      await emailService.sendEmail(recipientEmail, emailSubject, emailBody);

      // Mark that notification was sent by adding a conversation entry
      // Also create a user-friendly message for the employee dashboard
      await supabase.from("ticket_conversations").insert({
        ticket_id: ticket_id,
        ticket_type: ticket_source, // Use ticket_type for consistency with table schema
        sender_id: requester_user_id || null,
        sender_type: "system",
        message_type: "system",
        message: `🔗 Remote Support: Installation code ${installation_code} has been provided. Please install DWAgent and enter this code to enable remote support.`,
        metadata: {
          type: "remote_support_notification_sent",
          installation_code: installation_code,
          timestamp: new Date().toISOString(),
          notification_type: "remote_support_code",
        },
      });

      // Create dashboard alert for the employee (requester)
      // requesterUserId is already set above from the ticket query
      if (requesterUserId) {
        try {
          await supabase.from("sla_alerts").insert({
            ticket_id: ticket_id,
            alert_type: "installation_code",
            alert_category: "remote_support",
            message: `Remote Support: Installation code ${installation_code} has been provided for ticket ${ticketTitle}. Please install DWAgent and enter this code.`,
            is_read: false,
            assigned_user_id: requesterUserId, // Alert is for the requester (employee)
            metadata: {
              type: "remote_support_installation_code",
              installation_code: installation_code,
              ticket_title: ticketTitle,
              ticket_source: ticket_source,
              timestamp: new Date().toISOString(),
            },
          });
        } catch (alertError) {
          // Don't fail the whole notification if alert creation fails
          console.error("Error creating dashboard alert:", alertError);
        }
      }

      return NextResponse.json({
        success: true,
        message: "Notification sent successfully",
      });
    } catch (emailError) {
      console.error("Error sending email notification:", emailError);
      return NextResponse.json(
        {
          success: false,
          error: emailError.message || "Failed to send email notification",
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error in remote support notification:", error);
    return NextResponse.json(
      {
        error: "Failed to send notification",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
