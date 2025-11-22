import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * Debug Support Dashboard - Check why tickets aren't showing
 */

async function debugSupportDashboard() {
  console.log("=".repeat(60));
  console.log("🔍 DEBUG: Support Dashboard Ticket Query");
  console.log("=".repeat(60));
  console.log();

  const userId = "admin_software"; // The user from your login

  console.log(`Checking for user: ${userId}`);
  console.log();

  // 1. Check user in database
  console.log("1️⃣ Checking user in database...");
  const { data: userData, error: userError } = await supabase
    .from("users")
    .select("user_id, email, full_name, glpi_id, team_id")
    .eq("email", "dinesh.software@gmail.com")
    .single();

  if (userError) {
    console.error("❌ Error fetching user:", userError);
  } else {
    console.log("✅ User found:");
    console.log(`   user_id: ${userData.user_id}`);
    console.log(`   glpi_id: ${userData.glpi_id || "NULL"}`);
    console.log(`   team_id: ${userData.team_id}`);
    console.log();
  }

  // 2. Check tickets assigned to user_id
  console.log("2️⃣ Checking tickets assigned to user_id...");
  const { data: ticketsByUserId, error: error1 } = await supabase
    .from("ticket_details")
    .select("id, name, _users_id_assign, status_id")
    .eq("_users_id_assign", userData?.user_id)
    .in("status_id", [2, 3, 4, 5]);

  if (error1) {
    console.error("❌ Error:", error1);
  } else {
    console.log(
      `✅ Found ${
        ticketsByUserId?.length || 0
      } tickets with _users_id_assign = '${userData?.user_id}'`
    );
    if (ticketsByUserId && ticketsByUserId.length > 0) {
      ticketsByUserId.forEach((t) => {
        console.log(`   - Ticket #${t.id}: ${t.name} (status: ${t.status_id})`);
      });
    }
    console.log();
  }

  // 3. Check tickets assigned to glpi_id (if exists)
  if (userData?.glpi_id) {
    console.log("3️⃣ Checking tickets assigned to glpi_id...");
    const { data: ticketsByGlpiId, error: error2 } = await supabase
      .from("ticket_details")
      .select("id, name, _users_id_assign, status_id")
      .eq("_users_id_assign", userData.glpi_id)
      .in("status_id", [2, 3, 4, 5]);

    if (error2) {
      console.error("❌ Error:", error2);
    } else {
      console.log(
        `✅ Found ${
          ticketsByGlpiId?.length || 0
        } tickets with _users_id_assign = '${userData.glpi_id}'`
      );
      if (ticketsByGlpiId && ticketsByGlpiId.length > 0) {
        ticketsByGlpiId.forEach((t) => {
          console.log(
            `   - Ticket #${t.id}: ${t.name} (status: ${t.status_id})`
          );
        });
      }
      console.log();
    }
  }

  // 4. Check ALL tickets with assignments
  console.log("4️⃣ Checking ALL assigned tickets...");
  const { data: allAssigned, error: error3 } = await supabase
    .from("ticket_details")
    .select("id, name, _users_id_assign, status_id")
    .not("_users_id_assign", "is", null)
    .in("status_id", [2, 3, 4, 5]);

  if (error3) {
    console.error("❌ Error:", error3);
  } else {
    console.log(`✅ Found ${allAssigned?.length || 0} total assigned tickets:`);
    if (allAssigned && allAssigned.length > 0) {
      allAssigned.forEach((t) => {
        console.log(`   - Ticket #${t.id}: ${t.name}`);
        console.log(
          `     Assigned to: '${t._users_id_assign}' (status: ${t.status_id})`
        );
      });
    }
    console.log();
  }

  // 5. What the query should use
  console.log("5️⃣ Query should use:");
  const queryUserId = userData?.glpi_id || userData?.user_id;
  console.log(`   user.glpi_id || user.user_id = '${queryUserId}'`);
  console.log(
    `   This should match tickets where _users_id_assign = '${queryUserId}'`
  );
  console.log();

  // 6. Test the actual query
  console.log("6️⃣ Testing actual query...");
  const { data: testTickets, error: testError } = await supabase
    .from("ticket_details")
    .select("id, name, _users_id_assign, status_id")
    .eq("_users_id_assign", queryUserId)
    .in("status_id", [2, 3, 4, 5])
    .order("created_at", { ascending: false });

  if (testError) {
    console.error("❌ Query error:", testError);
  } else {
    console.log(`✅ Query returned ${testTickets?.length || 0} tickets`);
    if (testTickets && testTickets.length > 0) {
      testTickets.forEach((t) => {
        console.log(`   - Ticket #${t.id}: ${t.name}`);
      });
    } else {
      console.log("⚠️  No tickets found - this is why dashboard is empty!");
    }
  }
}

debugSupportDashboard()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });

