/**
 * Background Services Initialization
 * 
 * This module initializes background services when the server starts.
 * Services are started only once, even if the module is imported multiple times.
 * The glpiPoller service has its own guard to prevent multiple starts.
 */

import { glpiPoller } from "@/services/glpi-poller.service";

let initializationAttempted = false;

/**
 * Initialize all background services
 * This should be called once when the server starts
 */
export function initializeBackgroundServices() {
  // Only run on server side
  if (typeof window !== "undefined") {
    return;
  }

  // Prevent multiple initialization attempts (the services themselves have guards)
  if (initializationAttempted) {
    return;
  }

  initializationAttempted = true;

  // Only start in development mode (when running npm run dev)
  // In production, services should be started via API endpoints or cron jobs
  if (process.env.NODE_ENV === "development") {
    console.log("🚀 Initializing background services for development...");

    // Start GLPI poller (polls every minute for new tickets)
    // The service itself checks if it's already running before starting
    try {
      glpiPoller.start();
      console.log("✅ GLPI poller initialized (will start if not already running)");
    } catch (error) {
      console.error("❌ Failed to initialize GLPI poller:", error);
    }

    console.log("✅ Background services initialization complete");
  } else {
    console.log(
      "ℹ️ Background services not auto-started in production mode"
    );
    console.log(
      "   Use API endpoints to start services: POST /api/glpi/poll { action: 'start' }"
    );
  }
}

// Auto-initialize when this module is imported (in server context)
// In Next.js, this will run when the server starts or when modules are reloaded
if (typeof window === "undefined") {
  // Initialize immediately (services have their own guards)
  initializeBackgroundServices();
}

