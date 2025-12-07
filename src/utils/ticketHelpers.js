/**
 * Helper functions for ticket-related operations
 */

/**
 * Get requester information from GLPI ticket
 */
export const getGLPITicketRequester = async (supabase, ticketId) => {
  const { data: ticket, error } = await supabase
    .from("ticket_details")
    .select(
      `
      id,
      name,
      _users_requester_id,
      users: _users_requester_id (user_id, email, full_name)
    `
    )
    .eq("id", ticketId)
    .single();

  if (error || !ticket) {
    return { error, ticket: null };
  }

  const ticketTitle = ticket.name || `Ticket #${ticketId}`;
  let recipientEmail = null;
  let recipientName = null;
  let requesterUserId = null;

  if (ticket.users) {
    recipientEmail = ticket.users.email;
    recipientName = ticket.users.full_name || recipientEmail;
    requesterUserId = ticket.users.user_id || null;
  }

  // If user_id not available from join, look it up using glpi_id
  if (!requesterUserId && ticket._users_requester_id) {
    const { data: user } = await supabase
      .from("users")
      .select("user_id")
      .eq("glpi_id", ticket._users_requester_id)
      .single();
    requesterUserId = user?.user_id || null;
  }

  return {
    ticketTitle,
    recipientEmail,
    recipientName,
    requesterUserId,
    error: null,
  };
};

/**
 * Get requester information from SAP ticket
 */
export const getSAPTicketRequester = async (supabase, ticketId) => {
  const { data: ticket, error } = await supabase
    .from("solman_tickets")
    .select("id, title, requester_email, requester_name")
    .eq("id", ticketId)
    .single();

  if (error || !ticket) {
    return { error, ticket: null };
  }

  const ticketTitle = ticket.title || `Ticket #${ticketId}`;
  const recipientEmail = ticket.requester_email;
  const recipientName = ticket.requester_name || recipientEmail;
  let requesterUserId = null;

  // For SAP tickets, try to find user by email
  if (recipientEmail) {
    const { data: user } = await supabase
      .from("users")
      .select("user_id")
      .eq("email", recipientEmail)
      .single();
    requesterUserId = user?.user_id || null;
  }

  return {
    ticketTitle,
    recipientEmail,
    recipientName,
    requesterUserId,
    error: null,
  };
};

/**
 * Create email body for installation code notification
 */
export const createInstallationCodeEmailBody = (
  recipientName,
  ticketTitle,
  ticketId,
  installationCode,
  downloadPageUrl,
  appUrl
) => {
  return `Dear ${recipientName || "User"},

A remote support installation code has been provided for your ticket:

Ticket: ${ticketTitle}
Installation Code: ${installationCode}

To enable remote support, please follow these steps:

1. Download DWAgent from: ${downloadPageUrl}
2. Install DWAgent on your device
3. During installation, select "Enter installation code"
4. Enter the installation code: ${installationCode}
5. Complete the installation

Once installed, your device will appear in the support dashboard and our team can connect to assist you remotely.

View your ticket: ${appUrl}/tickets/${ticketId}

Best regards,
TickIT Support Team`;
};
