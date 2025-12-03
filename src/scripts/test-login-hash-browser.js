/**
 * Test script to verify browser-side hashing matches server-side
 * This simulates what the login form does
 */

// Simulate browser Web Crypto API hashing
async function hashPasswordBrowser(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashedPassword = hashArray
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return hashedPassword;
}

// Test
const testPassword = "Test@123";
console.log("Testing password:", testPassword);

hashPasswordBrowser(testPassword).then((hash) => {
  console.log("Browser hash:", hash);
  console.log(
    "Expected hash: 8776f108e247ab1e2b323042c049c266407c81fbad41bde1e8dfc1bb66fd267e"
  );
  console.log(
    "Match:",
    hash.toLowerCase() ===
      "8776f108e247ab1e2b323042c049c266407c81fbad41bde1e8dfc1bb66fd267e".toLowerCase()
  );
});
