/**
 * DWService Remote Desktop Integration Service
 *
 * This service handles integration with DWService for remote desktop support.
 * Uses installation codes that end users enter when installing DWAgent.
 */

/**
 * Assign an installation code to a ticket
 * @param {string} ticketId - The ticket ID
 * @param {string} installationCode - The DWService installation code
 * @param {string} agentName - Name/identifier for the agent
 * @param {string} requesterUserId - User ID of the requester
 * @param {string} assignedByUserId - User ID of support staff assigning the code
 * @param {string} ticketSource - Source of ticket (glpi or sap)
 * @returns {Promise<{success: boolean, agentId?: string, error?: string}>}
 */
export async function assignInstallationCode(
  ticketId,
  installationCode,
  agentName,
  requesterUserId,
  assignedByUserId,
  ticketSource = "glpi"
) {
  try {
    // Use server-side Supabase client for API routes
    const { createClient } = await import("@supabase/supabase-js");
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase environment variables not configured");
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Check if installation code already exists
    const { data: existingAgent, error: checkError } = await supabase
      .from("dwservice_agents")
      .select("id, ticket_id, ticket_source")
      .eq("installation_code", installationCode)
      .maybeSingle();

    // If error and it's not a "not found" error, return error
    if (checkError && checkError.code !== "PGRST116") {
      console.error("Error checking existing agent:", checkError);
      return {
        success: false,
        error: "Failed to check existing installation code. Please try again.",
      };
    }

    if (existingAgent) {
      // Check if it's already assigned to this ticket
      if (
        existingAgent.ticket_id === ticketId &&
        existingAgent.ticket_source === ticketSource
      ) {
        // Code already assigned to this ticket - check if notification was sent
        // If not, send notification now via API route (server-side only)
        if (typeof window === "undefined") {
          const appUrl =
            process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
          fetch(`${appUrl}/api/remote-support/notify`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              ticket_id: ticketId,
              ticket_source: ticketSource,
              installation_code: installationCode,
              requester_user_id: requesterUserId,
            }),
          }).catch((error) => {
            // Don't fail the assignment if notification fails
            console.error("Error sending notification to employee:", error);
          });
        }

        return {
          success: true,
          agentId: existingAgent.id,
          message: "Installation code already assigned to this ticket",
        };
      } else {
        return {
          success: false,
          error: "This installation code is already assigned to another ticket",
        };
      }
    }

    // Create new agent record
    const { data: agent, error } = await supabase
      .from("dwservice_agents")
      .insert({
        agent_name: agentName || `Agent-${ticketId}`,
        installation_code: installationCode,
        ticket_id: ticketId,
        ticket_source: ticketSource,
        assigned_to_user_id: requesterUserId,
        assigned_by_user_id: assignedByUserId,
        device_status: "pending",
      })
      .select("id")
      .single();

    if (error) {
      console.error("Error assigning installation code:", error);
      console.error("Supabase error details:", {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      return {
        success: false,
        error:
          error.message ||
          "Failed to assign installation code. Please try again.",
      };
    }

    // Log to ticket conversations
    await logRemoteSession(
      ticketId,
      agent.id,
      "installation_code_assigned",
      assignedByUserId,
      ticketSource
    );

    // Send notification to the employee (requester) about the installation code
    // Call API route instead of importing email service directly (to avoid client-side bundling issues)
    // Use dynamic import to ensure this only runs server-side
    if (typeof window === "undefined") {
      // Server-side: make internal API call
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      fetch(`${appUrl}/api/remote-support/notify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ticket_id: ticketId,
          ticket_source: ticketSource,
          installation_code: installationCode,
          requester_user_id: requesterUserId,
        }),
      }).catch((error) => {
        // Don't fail the assignment if notification fails
        console.error("Error sending notification to employee:", error);
      });
    }

    return {
      success: true,
      agentId: agent.id,
    };
  } catch (error) {
    console.error("Error assigning installation code:", error);
    console.error("Exception details:", {
      message: error.message,
      stack: error.stack,
    });
    return {
      success: false,
      error:
        error.message ||
        "Failed to assign installation code. Please try again.",
    };
  }
}

/**
 * Get agent information for a ticket
 * @param {string} ticketId - The ticket ID
 * @param {string} ticketSource - Source of ticket (glpi or sap)
 * @returns {Promise<{success: boolean, agent?: object, error?: string}>}
 */
export async function getTicketAgent(ticketId, ticketSource = "glpi") {
  try {
    // Use server-side Supabase client for API routes
    const { createClient } = await import("@supabase/supabase-js");
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase environment variables not configured");
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: agent, error } = await supabase
      .from("dwservice_agents")
      .select("*")
      .eq("ticket_id", ticketId)
      .eq("ticket_source", ticketSource)
      .maybeSingle();

    if (error) {
      console.error("Error fetching agent:", error);
      return {
        success: false,
        error: "Failed to fetch agent information",
      };
    }

    return {
      success: true,
      agent: agent || null,
    };
  } catch (error) {
    console.error("Error fetching agent:", error);
    return {
      success: false,
      error: "Failed to fetch agent information",
    };
  }
}

/**
 * Update agent status (e.g., when device becomes available)
 * @param {string} agentId - The agent ID
 * @param {object} updates - Fields to update (device_status, device_name, etc.)
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function updateAgentStatus(agentId, updates) {
  try {
    // Use server-side Supabase client for API routes
    const { createClient } = await import("@supabase/supabase-js");
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase environment variables not configured");
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const updateData = {
      ...updates,
      updated_at: new Date().toISOString(),
    };

    if (updates.device_status === "available") {
      updateData.last_connected_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from("dwservice_agents")
      .update(updateData)
      .eq("id", agentId);

    if (error) {
      console.error("Error updating agent status:", error);
      return {
        success: false,
        error: "Failed to update agent status",
      };
    }

    return {
      success: true,
    };
  } catch (error) {
    console.error("Error updating agent status:", error);
    return {
      success: false,
      error: "Failed to update agent status",
    };
  }
}

/**
 * Log a remote support connection
 * @param {string} agentId - The agent ID
 * @param {string} ticketId - The ticket ID
 * @param {string} ticketSource - Source of ticket (glpi or sap)
 * @param {string} connectedByUserId - User ID of support staff connecting
 * @param {string} action - Action (started, ended, etc.)
 * @returns {Promise<{success: boolean, logId?: string, error?: string}>}
 */
export async function logConnection(
  agentId,
  ticketId,
  ticketSource,
  connectedByUserId,
  action = "started"
) {
  try {
    // Use server-side Supabase client for API routes
    const { createClient } = await import("@supabase/supabase-js");
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase environment variables not configured");
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // If starting a connection, create a new log entry
    if (action === "started") {
      const { data: log, error } = await supabase
        .from("dwservice_connection_logs")
        .insert({
          agent_id: agentId,
          ticket_id: ticketId,
          ticket_source: ticketSource,
          connected_by_user_id: connectedByUserId,
          status: "active",
        })
        .select("id")
        .single();

      if (error) {
        console.error("Error logging connection:", error);
        return {
          success: false,
          error: "Failed to log connection",
        };
      }

      // Update agent status
      await updateAgentStatus(agentId, { device_status: "in_use" });

      // Log to ticket conversations
      await logRemoteSession(
        ticketId,
        agentId,
        "connection_started",
        connectedByUserId,
        ticketSource
      );

      return {
        success: true,
        logId: log.id,
      };
    }

    // If ending a connection, update the log
    if (action === "ended" || action === "terminated") {
      // Find the active log for this agent
      const { data: activeLog } = await supabase
        .from("dwservice_connection_logs")
        .select("id, connection_started_at")
        .eq("agent_id", agentId)
        .eq("status", "active")
        .order("connection_started_at", { ascending: false })
        .limit(1)
        .single();

      if (activeLog) {
        const duration =
          Math.floor(
            (new Date() - new Date(activeLog.connection_started_at)) / 1000
          ) || 0;

        const { error } = await supabase
          .from("dwservice_connection_logs")
          .update({
            status: action === "ended" ? "completed" : "terminated",
            connection_ended_at: new Date().toISOString(),
            duration_seconds: duration,
          })
          .eq("id", activeLog.id);

        if (error) {
          console.error("Error updating connection log:", error);
        }
      }

      // Update agent status back to available
      await updateAgentStatus(agentId, { device_status: "available" });

      // Log to ticket conversations
      await logRemoteSession(
        ticketId,
        agentId,
        `connection_${action}`,
        connectedByUserId,
        ticketSource
      );
    }

    return {
      success: true,
    };
  } catch (error) {
    console.error("Error logging connection:", error);
    return {
      success: false,
      error: "Failed to log connection",
    };
  }
}

/**
 * Log a remote support session to ticket conversations
 * @param {string} ticketId - The ticket ID
 * @param {string} agentId - The agent ID or session identifier
 * @param {string} action - Action taken (installation_code_assigned, connection_started, etc.)
 * @param {string} userId - User ID of support staff
 * @param {string} ticketSource - Source of ticket (glpi or sap)
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function logRemoteSession(
  ticketId,
  agentId,
  action,
  userId,
  ticketSource = "glpi"
) {
  try {
    // Use server-side Supabase client for API routes
    const { createClient } = await import("@supabase/supabase-js");
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase environment variables not configured");
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    let message = "";
    if (action === "installation_code_assigned") {
      message = `🔗 Remote Support: Installation code assigned. User should install DWAgent and enter the code.`;
    } else if (action === "connection_started") {
      message = `🔗 Remote Support: Connection started to device.`;
    } else if (action === "connection_ended") {
      message = `🔗 Remote Support: Connection ended.`;
    } else if (action === "connection_terminated") {
      message = `🔗 Remote Support: Connection terminated.`;
    } else {
      message = `🔗 Remote Support: ${action}`;
    }

    // Add conversation entry
    const { error } = await supabase.from("ticket_conversations").insert({
      ticket_id: ticketId,
      ticket_source: ticketSource,
      sender_id: userId,
      sender_type: "team",
      message_type: "system",
      message: message,
      metadata: {
        type: "remote_support",
        agentId,
        action,
        timestamp: new Date().toISOString(),
      },
    });

    if (error) {
      console.error("Error logging remote session:", error);
      return {
        success: false,
        error: "Failed to log remote session",
      };
    }

    return {
      success: true,
    };
  } catch (error) {
    console.error("Error logging remote session:", error);
    return {
      success: false,
      error: "Failed to log remote session",
    };
  }
}

/**
 * Get DWService dashboard URL for connecting to an agent
 * @param {string} agentId - The agent ID (optional, can use installation code)
 * @returns {string} Dashboard URL
 */
export function getDWServiceDashboardUrl(agentId = null) {
  const serverUrl =
    process.env.DWSERVICE_SERVER_URL || "https://www.dwservice.net";
  // DWService dashboard URL - support staff can connect to agents from here
  return `${serverUrl}/dashboard`;
}

/**
 * Get instructions for installing DWAgent
 * @returns {object} Instructions object
 */
export function getInstallationInstructions() {
  const serverUrl =
    process.env.DWSERVICE_SERVER_URL || "https://www.dwservice.net";

  const downloadPageUrl = `${serverUrl}/en/download.html`;

  return {
    forRequester: {
      title: "How to Install DWAgent for Remote Support",
      steps: [
        "Download DWAgent from the official website",
        `Visit: ${downloadPageUrl}`,
        "Select your operating system (Windows, Mac, or Linux)",
        "Download and run the installer on your device",
        "During installation, select 'Enter installation code'",
        "Enter the installation code provided by support staff",
        "Complete the installation",
        "Your device will appear as 'Available' in the support dashboard",
        "Support staff can now connect to assist you remotely",
      ],
      downloadLinks: {
        windows: downloadPageUrl,
        mac: downloadPageUrl,
        linux: downloadPageUrl,
        main: downloadPageUrl,
      },
    },
    forSupport: {
      title: "How to Provide Remote Support with DWService",
      steps: [
        "1. Create an agent in your DWService dashboard",
        "2. Copy the installation code for that agent",
        "3. Click 'Request Remote Support' in the ticket",
        "4. Enter the installation code and assign it to the ticket",
        "5. Share installation instructions with the requester",
        "6. Wait for the device to appear as 'Available' in your dashboard",
        "7. Connect to the device from your DWService dashboard",
        "8. Session will be automatically logged in ticket history",
      ],
    },
  };
}

/**
 * Check if remote support is available for a ticket
 * @param {object} ticket - The ticket object
 * @param {object} user - The current user
 * @returns {boolean} Whether remote support can be initiated
 */
export function canInitiateRemoteSupport(ticket, user) {
  // Only support employees (software, hardware, network teams) and admins can initiate remote support
  // Regular employees (role = 'employee') CANNOT initiate - they are the requesters who receive installation codes
  // Based on users table schema: allowed roles are 'support employee', 'admin', 'super admin'
  // Note: 'employee' role is NOT included - employees are end users who install DWAgent, not support providers
  const allowedRoles = [
    "support employee", // Network, Software, Hardware team members who provide support
    "support_employee", // Alternative format for compatibility
    "admin", // Administrators
    "super admin", // Super administrators
    "super_admin", // Alternative format for compatibility
  ];
  const userRole = user?.role?.toLowerCase();

  if (!allowedRoles.includes(userRole)) {
    return false;
  }

  // Can't initiate if ticket is resolved
  const status = (ticket.status || "").toLowerCase();
  if (
    status.includes("resolved") ||
    status.includes("solved") ||
    status.includes("closed")
  ) {
    return false;
  }

  return true;
}
