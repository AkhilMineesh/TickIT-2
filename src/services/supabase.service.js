
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const TICKET_TABLE = 'ticket_details';
const USER_TABLE = 'users';

const TICKET_FIELDS = [
  'id',
  'name',
  'content',
  'status',
  'requesttypes_id',
  'urgency',
  'impact',
  'priority',
  'itilcategories_id',
  '_users_id_requester',
  '_groups_id_assign',
  'type'
];

const pickTicketFields = (payload = {}) =>
  TICKET_FIELDS.reduce((acc, key) => {
    if (payload[key] !== undefined && payload[key] !== null) {
      acc[key] = payload[key];
    }
    return acc;
  }, {});

// ----- Tickets -----
async function insertTicket(record) {
  const { data, error } = await supabase
    .from(TICKET_TABLE)
    .insert(record)
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function updateTicket(ticketId, patch) {
  const { data, error } = await supabase
    .from(TICKET_TABLE)
    .update(patch)
    .eq('id', ticketId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function deleteTicket(ticketId) {
  const { error } = await supabase.from(TICKET_TABLE).delete().eq('id', ticketId);
  if (error) throw error;
  return { id: ticketId };
}

export async function executeTicketAction(action, payload = {}) {
  const record = pickTicketFields(payload);

  if (!Object.keys(record).length) {
    console.warn('Supabase ticket action skipped: no valid fields in payload');
    return null;
  }

  const ticketId = record.id ?? payload.id;

  switch (action) {
    case 'create':
      if (!record.id && ticketId) {
        record.id = ticketId; // align Supabase row with GLPI ticket id
      }
      return insertTicket(record);
    case 'update':
      if (!ticketId) {
        throw new Error('Ticket ID required for Supabase update');
      }
      return updateTicket(ticketId, record);
    case 'delete':
      if (!ticketId) {
        throw new Error('Ticket ID required for Supabase delete');
      }
      return deleteTicket(ticketId);
    default:
      console.warn(`Supabase ticket action "${action}" not handled`);
      return null;
  }
}

// ----- Users -----
export async function upsertUser(userPayload) {
  const { data, error } = await supabase
    .from(USER_TABLE)
    .upsert(userPayload, { onConflict: 'user_id' })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getUserByEmail(email) {
  const { data, error } = await supabase
    .from(USER_TABLE)
    .select('*')
    .ilike('email', email)
    .maybeSingle();
  if (error) throw error;
  return data;
}