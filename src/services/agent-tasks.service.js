/**
 * Agent Tasks Service
 * Manages tasks for the mini-agent system
 */

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn(
    "⚠️ Supabase environment variables not configured for agent tasks"
  );
}

const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;

/**
 * Register or update a device
 * @param {string} deviceId - Unique device identifier
 * @param {object} deviceInfo - Device information
 * @returns {Promise<{success: boolean, device?: object, error?: string}>}
 */
export async function registerDevice(deviceId, deviceInfo = {}) {
  if (!supabase) {
    return { success: false, error: "Supabase not configured" };
  }

  try {
    const { data, error } = await supabase
      .from("agent_devices")
      .upsert(
        {
          device_id: deviceId,
          device_name: deviceInfo.deviceName || deviceId,
          os_info: deviceInfo.osInfo || {},
          status: "online",
          last_seen_at: new Date().toISOString(),
        },
        {
          onConflict: "device_id",
        }
      )
      .select()
      .single();

    if (error) {
      console.error("Error registering device:", error);
      return { success: false, error: error.message };
    }

    return { success: true, device: data };
  } catch (error) {
    console.error("Error registering device:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get pending tasks for a device
 * @param {string} deviceId - Device identifier
 * @returns {Promise<{success: boolean, tasks?: Array, error?: string}>}
 */
export async function getPendingTasks(deviceId) {
  if (!supabase) {
    return { success: false, error: "Supabase not configured" };
  }

  try {
    // Get tasks that are pending, awaiting confirmation, or running
    // (completed/failed tasks are removed from pending list, but we include running for status updates)
    const { data, error } = await supabase
      .from("agent_tasks")
      .select("*")
      .eq("device_id", deviceId)
      .in("status", ["pending", "awaiting_confirmation", "running"])
      .order("created_at", { ascending: true })
      .limit(10);

    if (error) {
      console.error("Error fetching pending tasks:", error);
      return { success: false, error: error.message };
    }

    return { success: true, tasks: data || [] };
  } catch (error) {
    console.error("Error fetching pending tasks:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Update task status and result
 * @param {string} taskId - Task ID
 * @param {object} updates - Updates to apply
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function updateTaskResult(taskId, updates) {
  if (!supabase) {
    return { success: false, error: "Supabase not configured" };
  }

  try {
    const updateData = {
      ...updates,
      // Note: updated_at column doesn't exist in agent_tasks table
      // Removed to avoid schema cache error
    };

    if (updates.status === "running" && !updates.started_at) {
      updateData.started_at = new Date().toISOString();
    }

    if (
      (updates.status === "completed" || updates.status === "failed") &&
      !updates.completed_at
    ) {
      updateData.completed_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from("agent_tasks")
      .update(updateData)
      .eq("id", taskId);

    if (error) {
      console.error("Error updating task result:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error("Error updating task result:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Create a new task for a device
 * @param {object} taskData - Task data
 * @param {string} taskData.deviceId - Device ID
 * @param {string} taskData.taskType - Task type (powershell, cmd, script)
 * @param {string} taskData.command - Command to execute
 * @param {object} taskData.parameters - Optional parameters
 * @param {string} taskData.ticketId - Optional ticket ID
 * @param {string} taskData.ticketSource - Optional ticket source
 * @param {string} taskData.createdByUserId - User ID who created the task
 * @returns {Promise<{success: boolean, task?: object, error?: string}>}
 */
export async function createTask(taskData) {
  if (!supabase) {
    return { success: false, error: "Supabase not configured" };
  }

  try {
    const { data, error } = await supabase
      .from("agent_tasks")
      .insert({
        device_id: taskData.deviceId,
        task_type: taskData.taskType || "powershell",
        command: taskData.command,
        parameters: taskData.parameters || {},
        ticket_id: taskData.ticketId || null,
        ticket_source: taskData.ticketSource || "glpi",
        created_by_user_id: taskData.createdByUserId || null,
        requires_user_confirmation: taskData.requiresUserConfirmation !== false, // Default to true
        status:
          taskData.requiresUserConfirmation !== false
            ? "awaiting_confirmation"
            : "pending",
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating task:", error);
      return { success: false, error: error.message };
    }

    return { success: true, task: data };
  } catch (error) {
    console.error("Error creating task:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get a single task by ID
 * @param {string} taskId - Task ID
 * @returns {Promise<{success: boolean, task?: object, error?: string}>}
 */
export async function getTaskById(taskId) {
  if (!supabase) {
    return { success: false, error: "Supabase not configured" };
  }

  try {
    const { data, error } = await supabase
      .from("agent_tasks")
      .select("*")
      .eq("id", taskId)
      .single();

    if (error) {
      console.error("Error fetching task by ID:", error);
      return { success: false, error: error.message };
    }

    return { success: true, task: data };
  } catch (error) {
    console.error("Error fetching task by ID:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get all tasks for a ticket
 * @param {string} ticketId - Ticket ID
 * @param {string} ticketSource - Ticket source (glpi or sap)
 * @returns {Promise<{success: boolean, tasks?: Array, error?: string}>}
 */
export async function getTasksForTicket(ticketId, ticketSource = "glpi") {
  if (!supabase) {
    return { success: false, error: "Supabase not configured" };
  }

  try {
    const { data, error } = await supabase
      .from("agent_tasks")
      .select("*")
      .eq("ticket_id", ticketId)
      .eq("ticket_source", ticketSource)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching tasks for ticket:", error);
      return { success: false, error: error.message };
    }

    return { success: true, tasks: data || [] };
  } catch (error) {
    console.error("Error fetching tasks for ticket:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get all registered devices
 * @returns {Promise<{success: boolean, devices?: Array, error?: string}>}
 */
export async function getAllDevices() {
  if (!supabase) {
    return { success: false, error: "Supabase not configured" };
  }

  try {
    const { data, error } = await supabase
      .from("agent_devices")
      .select("*")
      .order("last_seen_at", { ascending: false });

    if (error) {
      console.error("Error fetching devices:", error);
      return { success: false, error: error.message };
    }

    return { success: true, devices: data || [] };
  } catch (error) {
    console.error("Error fetching devices:", error);
    return { success: false, error: error.message };
  }
}
