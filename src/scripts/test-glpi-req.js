import fetch from "node-fetch";
import dotenv from "dotenv";
dotenv.config({ path: "D:/MyHome/tickit/.env.local" });

const GLPI_URL = process.env.GLPI_BASE_URL;           // https://cit0.in1.glpi-network.cloud/apirest.php
const APP_TOKEN = process.env.GLPI_APP_TOKEN;
const USER_TOKEN = process.env.GLPI_USER_TOKEN;

async function initSession() {
  console.log("→ Initializing session...");

  const res = await fetch(`${GLPI_URL}/apirest.php/initSession`, {
    method: "GET",
    headers: {
      "App-Token": APP_TOKEN,
      "Authorization": `user_token ${USER_TOKEN}`
    }
  });

  if (!res.ok) {
    console.log("Failed to init session:", res.status, await res.text());
    process.exit(1);
  }

  const data = await res.json();
  console.log("✔ Session initialized");
  console.log("Session Token:", data.session_token);
  return data.session_token;
}

async function getTicketSearchOptions(sessionToken) {
  console.log("\n→ Fetching Ticket search options...");

  const res = await fetch(`${GLPI_URL}/listSearchOptions/Ticket`, {
    method: "GET",
    headers: {
      "App-Token": APP_TOKEN,
      "Session-Token": sessionToken,
      "Content-Type": "application/json"
    }
  });

  const text = await res.text();
    console.error("\n------ RAW RESPONSE START ------");
    console.error("Status:", res.status);
    console.error("Headers:", res.headers.raw());
    console.error(text);
    console.error("------ RAW RESPONSE END ------\n");


  // Debug raw response if not JSON
  try {
    const json = JSON.parse(text);
    console.log("✔ Ticket search options received");
    console.log(json);
  } catch (e) {
    console.error("❌ Response was not JSON");
    console.error("Raw response:", text);
    throw e;
  }
}

async function main() {
  try {
    const sessionToken = await initSession();
    await getTicketSearchOptions(sessionToken);
  } catch (err) {
    console.error("Unexpected error:", err);
  }
}

main();
