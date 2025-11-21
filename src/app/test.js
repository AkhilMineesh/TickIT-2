// GLPI REST API test script
// Requires: Node 18+ (native fetch) or install node-fetch for older versions
require("dotenv").config({ path: "C:/HackOps/TickIT/.env" }); // Load environment variables

const GLPI_URL = process.env.GLPI_BASE_URL;
const APP_TOKEN = process.env.GLPI_APP_TOKEN;
const USER_TOKEN = process.env.GLPI_USER_TOKEN;
console.log("GLPI_URL:", GLPI_URL);
console.log("APP_TOKEN:", APP_TOKEN);
console.log("USER_TOKEN:", USER_TOKEN);

async function glpiRequest(method, endpoint, body = null, sessionToken = null) {
  const headers = {
    "Content-Type": "application/json",
    "App-Token": APP_TOKEN,
  };
  if (USER_TOKEN) headers["Authorization"] = "user_token " + USER_TOKEN;
  // console.log("USER_TOKEN:", USER_TOKEN);
  // console.log("APP_TOKEN:", APP_TOKEN);
  if (sessionToken) headers["Session-Token"] = sessionToken;

  // Ensure endpoint starts with /apirest.php if base URL doesn't include it
  let fullEndpoint = endpoint;
  if (
    !GLPI_URL.includes("/apirest.php") &&
    !endpoint.startsWith("/apirest.php")
  ) {
    fullEndpoint = "/apirest.php" + endpoint;
  }

  const url = GLPI_URL + fullEndpoint;
  console.log(`Making ${method} request to: ${url}`);

  const response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null,
  });

  console.log(`Response status: ${response.status} ${response.statusText}`);

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Error response for ${endpoint}:`, errorText);
    throw new Error(`GLPI API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json().catch((err) => {
    console.error(`Failed to parse JSON for ${endpoint}:`, err);
    return {};
  });
  console.log("Response for", endpoint, ":", data);
  return data;
}

async function run() {
  console.log("Starting GLPI test...");

  // 1. Start session (GLPI initSession uses GET method, not POST)
  const session = await glpiRequest("GET", "/initSession");
  const sessionToken = session["session_token"];
  console.log("SESSION TOKEN:", sessionToken);

  if (!sessionToken) {
    throw new Error("Failed to get session token from initSession response");
  }

  // 2. Create a ticket
  const ticketPayload = {
    input: {
      name: "Test Ticket - SLA Demo",
      content: "This is a test ticket for SLA endpoint validation",
      itilcategories_id: 1,
      urgency: 3,
      users_id_recipient: 2,
    },
  };

  const ticket = await glpiRequest(
    "POST",
    "/Ticket",
    ticketPayload,
    sessionToken
  );
  const ticketId = ticket.id;
  console.log("TICKET ID:", ticketId);

  // 3. Attach SLA (assuming SLA ID = 5)
  const attachSlaPayload = {
    input: {
      tickets_id: ticketId,
      slas_id: 5,
    },
  };
  await glpiRequest(
    "POST",
    `/Ticket/${ticketId}/SLA`,
    attachSlaPayload,
    sessionToken
  );

  // 4. Fetch SLA for this ticket
  await glpiRequest("GET", `/Ticket/${ticketId}/Sla`, null, sessionToken);

  // 5. Fetch SLA target record(s)
  await glpiRequest("GET", `/Ticket/${ticketId}/TicketSla`, null, sessionToken);

  // 6. Simulate resolution of ticket
  const resolvePayload = {
    input: {
      status: 5,
      solution: "Fixed as part of test script",
    },
  };
  await glpiRequest("PUT", `/Ticket/${ticketId}`, resolvePayload, sessionToken);

  // 7. Get TicketSLA status again (to verify breach or met)
  await glpiRequest("GET", `/Ticket/${ticketId}/TicketSla`, null, sessionToken);

  // End session
  await glpiRequest("POST", "/killSession", null, sessionToken);

  console.log("GLPI test completed.");
}

run().catch((err) => console.error("ERROR:", err));
