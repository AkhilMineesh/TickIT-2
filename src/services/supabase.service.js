import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const TICKET_TABLE = "ticket_details";
const USER_TABLE = "users";

const cleanObject = (payload = {}) =>
  Object.fromEntries(
    Object.entries(payload).filter(
      ([, value]) => value !== undefined && value !== null
    )
  );

const STATUS_LABELS = {
  1: "New",
  2: "Processing (assigned)",
  3: "Processing (planned)",
  4: "Pending",
  5: "Solved",
  6: "Closed",
};

const REQUESTTYPE_LABELS = {
  1: "Helpdesk",
  2: "Email",
  7: "Chat",
  8: "GLPI Website",
};

const URGENCY_IMPACT_LABELS = {
  1: "Very Low",
  2: "Low",
  3: "Medium",
  4: "High",
  5: "Very High",
};

const PRIORITY_LABELS = {
  1: "Very Low",
  2: "Low",
  3: "Medium",
  4: "High",
  5: "Very High",
  6: "Major",
};

const ITIL_CATEGORY_LABELS = {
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

const GROUP_LABELS = {
  1: "Network Team",
  2: "Software Team",
  3: "Hardware Team",
};

const TYPE_LABELS = {
  1: "Incident",
  2: "Request",
};

export function mapTicketFieldLabels(ticket = {}) {
  return {
    status_label: STATUS_LABELS[ticket.status] || "Unknown",
    requesttypes_label: REQUESTTYPE_LABELS[ticket.requesttypes_id] || "Unknown",
    urgency_label: URGENCY_IMPACT_LABELS[ticket.urgency] || "Unknown",
    impact_label: URGENCY_IMPACT_LABELS[ticket.impact] || "Unknown",
    priority_label: PRIORITY_LABELS[ticket.priority] || "Unknown",
    itilcategory_label:
      ITIL_CATEGORY_LABELS[ticket.itilcategories_id] || "Uncategorized",
    _groups_id_assign_label:
      GROUP_LABELS[ticket._groups_id_assign] || "Unassigned Group",
    type_label: TYPE_LABELS[ticket.type] || "Unknown",
  };
}

function buildTicketRecord(payload = {}) {
  const ticketId = payload.id ?? payload.glpi_id ?? payload.ticket_id ?? null;

  const ids = {
    status_id: payload.status_id ?? payload.status,
    requesttypes_id:
      payload.requesttypes_id ??
      payload.requesttype_id ??
      payload.requesttypesId ??
      null,
    urgency_id: payload.urgency_id ?? payload.urgency,
    impact_id: payload.impact_id ?? payload.impact,
    priority_id: payload.priority_id ?? payload.priority,
    itilcategory_id: payload.itilcategory_id ?? payload.itilcategories_id,
    _users_requester_id:
      payload._users_requester_id ?? payload._users_id_requester,
    _groups_assign_id: payload._groups_assign_id ?? payload._groups_id_assign,
    type_id: payload.type_id ?? payload.type,
  };

  const labels = mapTicketFieldLabels({
    status: ids.status_id,
    requesttypes_id: ids.requesttypes_id,
    urgency: ids.urgency_id,
    impact: ids.impact_id,
    priority: ids.priority_id,
    itilcategories_id: ids.itilcategory_id,
    _groups_id_assign: ids._groups_assign_id,
    type: ids.type_id,
  });

  const record = {
    id: ticketId,
    name: payload.name,
    // Note: 'content' column doesn't exist in ticket_details table
    // Ticket description is stored in 'name' field
    ...ids,
    status_label: payload.status_label ?? labels.status_label,
    requesttypes_label: payload.requesttypes_label ?? labels.requesttypes_label,
    urgency_label: payload.urgency_label ?? labels.urgency_label,
    impact_label: payload.impact_label ?? labels.impact_label,
    priority_label: payload.priority_label ?? labels.priority_label,
    itilcategory_label: payload.itilcategory_label ?? labels.itilcategory_label,
    _users_requester_label:
      payload._users_requester_label ??
      payload._users_requester_id ??
      payload._users_id_requester ??
      "",
    _groups_assign_label:
      payload._groups_assign_label ?? labels._groups_id_assign_label,
    type_label: payload.type_label ?? labels.type_label,
    // New schema fields
    issue_description: payload.issue_description ?? payload.content ?? null,
    troubleshooting_attempted: payload.troubleshooting_attempted ?? null,
    system_details: payload.system_details ?? null,
    // Assignment field
    _users_id_assign: payload._users_id_assign ?? null,
    // Ticket linking fields
    parent_ticket_id: payload.parent_ticket_id ?? null,
    parent_ticket_type: payload.parent_ticket_type ?? null,
    is_linked: payload.is_linked ?? false,
    linked_ticket_status: payload.linked_ticket_status ?? null,
    provided_resolution_steps: payload.provided_resolution_steps ?? null,
  };

  return cleanObject(record);
}

// ----- Tickets -----
/**
 * Validate and fix _users_requester_id to ensure it references a valid glpi_id
 * IMPORTANT: _users_requester_id references users.glpi_id (bigint), NOT users.user_id (varchar)
 * @param {Object} record - Ticket record to validate
 * @returns {Promise<Object>} - Record with validated _users_requester_id (must be a valid glpi_id)
 */
async function validateRequesterId(record) {
  // If no requester ID provided, we need to find a default glpi_id
  // This should ideally be handled at the request generation stage
  if (!record._users_requester_id) {
    // Find a default user with a valid glpi_id
    const { data: defaultUser } = await supabase
      .from("users")
      .select("glpi_id")
      .not("glpi_id", "is", null)
      .order("glpi_id")
      .limit(1)
      .maybeSingle();

    if (defaultUser && defaultUser.glpi_id) {
      record._users_requester_id = defaultUser.glpi_id;
      console.warn(`⚠️ No requester ID provided, using default glpi_id ${defaultUser.glpi_id} for ticket ${record.id || 'new'}`);
    } else {
      throw new Error("No valid glpi_id found in users table. Cannot create ticket without requester.");
    }
    return record;
  }

  const requesterId = record._users_requester_id;

  // First, check if this is already a valid glpi_id
  const { data: userByGlpiId, error: glpiError } = await supabase
    .from("users")
    .select("glpi_id")
    .eq("glpi_id", requesterId)
    .maybeSingle();

  if (!glpiError && userByGlpiId && userByGlpiId.glpi_id) {
    // Already a valid glpi_id, return as-is
    return record;
  }

  // If requesterId is not a valid glpi_id, try to find the user and get their glpi_id
  let glpiId = null;

  // Try to find by email (if requesterId is an email string)
  if (typeof requesterId === 'string' && requesterId.includes('@')) {
    const { data: userByEmail } = await supabase
      .from("users")
      .select("glpi_id, email")
      .eq("email", requesterId)
      .maybeSingle();

    if (userByEmail && userByEmail.glpi_id) {
      glpiId = userByEmail.glpi_id;
      console.log(`✅ Mapped email ${requesterId} to glpi_id ${glpiId}`);
    }
  }

  // If not found by email, try to find by user_id (if requesterId is a user_id string)
  if (!glpiId && typeof requesterId === 'string') {
    const { data: userByUserId } = await supabase
      .from("users")
      .select("glpi_id, user_id")
      .eq("user_id", requesterId)
      .maybeSingle();

    if (userByUserId && userByUserId.glpi_id) {
      glpiId = userByUserId.glpi_id;
      console.log(`✅ Mapped user_id ${requesterId} to glpi_id ${glpiId}`);
    }
  }

  // If still no glpi_id found, use a default valid glpi_id
  if (!glpiId) {
    // Find a default user with a valid glpi_id
    const { data: defaultUser } = await supabase
      .from("users")
      .select("glpi_id")
      .not("glpi_id", "is", null)
      .order("glpi_id")
      .limit(1)
      .maybeSingle();

    if (defaultUser && defaultUser.glpi_id) {
      glpiId = defaultUser.glpi_id;
      console.warn(
        `⚠️ Requester ID ${requesterId} not found, using default glpi_id ${glpiId} for ticket ${record.id || 'new'}`
      );
    } else {
      throw new Error(
        "No valid glpi_id found in users table. Cannot create ticket."
      );
    }
  }

  // Set _users_requester_id to the valid glpi_id
  record._users_requester_id = glpiId;
  return record;
}

async function insertTicket(record) {
  // Validate requester_id before inserting (only if present)
  const validatedRecord = record._users_requester_id 
    ? await validateRequesterId(record)
    : record;
  
  const { data, error } = await supabase
    .from(TICKET_TABLE)
    .insert(validatedRecord)
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function updateTicket(ticketId, patch) {
  // Validate requester_id before updating (only if being updated)
  const validatedPatch = patch._users_requester_id !== undefined
    ? await validateRequesterId(patch)
    : patch;
  
  const { data, error } = await supabase
    .from(TICKET_TABLE)
    .update(validatedPatch)
    .eq("id", ticketId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function deleteTicket(ticketId) {
  const { error } = await supabase
    .from(TICKET_TABLE)
    .delete()
    .eq("id", ticketId);
  if (error) throw error;
  return { id: ticketId };
}

export async function executeTicketAction(action, payload = {}) {
  const record = buildTicketRecord(payload);

  if (!Object.keys(record).length) {
    console.warn("Supabase ticket action skipped: no valid fields in payload");
    return null;
  }

  const ticketId = record.id;

  switch (action) {
    case "create": {
      const data = await insertTicket(record);
      return { data };
    }
    case "update": {
      if (!ticketId) {
        throw new Error("Ticket ID required for Supabase update");
      }
      const data = await updateTicket(ticketId, record);
      return { data };
    }
    case "delete": {
      if (!ticketId) {
        throw new Error("Ticket ID required for Supabase delete");
      }
      const data = await deleteTicket(ticketId);
      return { data };
    }
    default:
      console.warn(`Supabase ticket action "${action}" not handled`);
      return null;
  }
}

// ----- Users -----
export async function upsertUser(userPayload) {
  const { data, error } = await supabase
    .from(USER_TABLE)
    .upsert(userPayload, { onConflict: "user_id" })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getUserByEmail(email) {
  const { data, error } = await supabase
    .from(USER_TABLE)
    .select("*")
    .ilike("email", email)
    .maybeSingle();
  if (error) throw error;
  return data;
}
