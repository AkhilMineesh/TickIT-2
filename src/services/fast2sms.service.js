/**
 * Fast2SMS Service
 * Handles SMS notifications via Fast2SMS API
 *
 * Documentation: https://www.fast2sms.com/dev/quick
 */

import "dotenv/config";

const FAST2SMS_API_URL = "https://www.fast2sms.com/dev/bulkV2";
const FAST2SMS_WHATSAPP_API_URL = "https://www.fast2sms.com/dev/bulk-wa"; // WhatsApp API endpoint
const FAST2SMS_API_KEY = process.env.FAST2SMS_API_KEY;

class Fast2SMSService {
  constructor() {
    this.apiKey = FAST2SMS_API_KEY;
    this.apiUrl = FAST2SMS_API_URL;
    this.whatsappApiUrl = FAST2SMS_WHATSAPP_API_URL;
  }

  /**
   * Send SMS via Fast2SMS
   * @param {string|number} phoneNumber - Recipient phone number (10 digits, without country code)
   * @param {string} message - SMS message content
   * @param {object} options - Additional options
   * @returns {Promise<object>} API response
   */
  async sendSMS(phoneNumber, message, options = {}) {
    try {
      if (!this.apiKey) {
        console.warn("⚠️ Fast2SMS API key not configured. Skipping SMS.");
        return { success: false, error: "API key not configured" };
      }

      // Validate phone number (should be 10 digits for Indian numbers)
      const cleanPhone = String(phoneNumber).replace(/\D/g, "");
      if (cleanPhone.length !== 10) {
        console.error(
          `❌ Invalid phone number: ${phoneNumber}. Must be 10 digits.`
        );
        return { success: false, error: "Invalid phone number format" };
      }

      // Validate message length (Fast2SMS supports up to 1000 characters)
      if (message.length > 1000) {
        console.warn(
          `⚠️ Message too long (${message.length} chars). Truncating to 1000 chars.`
        );
        message = message.substring(0, 1000);
      }

      // Prepare request payload (Fast2SMS requires authorization in header, not body)
      const payload = {
        message: message,
        numbers: cleanPhone,
        route: options.route || "q", // q = Quick Transactional, d = DLT Promotional
        variables_values: options.variables || "",
        flash: options.flash || 0, // 0 = Normal SMS, 1 = Flash SMS
      };

      // Make API request
      // Fast2SMS requires authorization key in header, not body
      const response = await fetch(this.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          authorization: this.apiKey, // API key goes in header
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.return === true) {
        console.log(`✅ SMS sent successfully to ${cleanPhone}`);
        return {
          success: true,
          messageId: data.request_id,
          phoneNumber: cleanPhone,
          data: data,
        };
      } else {
        console.error(
          `❌ Fast2SMS API error:`,
          data.message || "Unknown error"
        );
        return {
          success: false,
          error: data.message || "Failed to send SMS",
          data: data,
        };
      }
    } catch (error) {
      console.error(`❌ Error sending SMS via Fast2SMS:`, error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Send SMS to multiple recipients
   * @param {string[]|number[]} phoneNumbers - Array of phone numbers
   * @param {string} message - SMS message content
   * @param {object} options - Additional options
   * @returns {Promise<object>} Results for each phone number
   */
  async sendBulkSMS(phoneNumbers, message, options = {}) {
    const results = [];

    // Fast2SMS supports bulk sending by comma-separated numbers
    const cleanNumbers = phoneNumbers
      .map((num) => String(num).replace(/\D/g, ""))
      .filter((num) => num.length === 10)
      .join(",");

    if (!cleanNumbers) {
      return { success: false, error: "No valid phone numbers provided" };
    }

    try {
      const payload = {
        message: message,
        numbers: cleanNumbers,
        route: options.route || "q",
        variables_values: options.variables || "",
        flash: options.flash || 0,
      };

      const response = await fetch(this.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          authorization: this.apiKey, // API key goes in header
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.return === true) {
        console.log(
          `✅ Bulk SMS sent successfully to ${phoneNumbers.length} recipients`
        );
        return {
          success: true,
          messageId: data.request_id,
          recipients: phoneNumbers.length,
          data: data,
        };
      } else {
        console.error(`❌ Fast2SMS bulk API error:`, data.message);
        return {
          success: false,
          error: data.message || "Failed to send bulk SMS",
          data: data,
        };
      }
    } catch (error) {
      console.error(`❌ Error sending bulk SMS:`, error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Format SMS message for SLA alerts
   * @param {object} alertData - Alert data
   * @returns {string} Formatted SMS message
   */
  formatSLAAlertMessage(alertData) {
    const {
      ticketId,
      alertType,
      category,
      message,
      ticketName,
      deadline,
      timeRemaining,
    } = alertData;

    // Remove emojis for SMS to avoid Unicode (70 char limit) and reduce cost
    // Emojis force Unicode mode: 70 chars/SMS = 3 SMS = ₹15
    // Without emojis: 160 chars/SMS = 1 SMS = ₹5 (67% savings!)
    let prefix = "";
    if (alertType === "breached") {
      prefix = "SLA BREACHED"; // Removed 🚨 to save cost
    } else if (alertType === "critical") {
      prefix = "SLA CRITICAL"; // Removed ⚠️ to save cost
    } else if (alertType === "warning") {
      prefix = "SLA WARNING"; // Removed ⚠️ to save cost
    }

    const categoryText = category === "response" ? "Response" : "Resolution";

    // Format ticket name (truncate if too long)
    let ticketInfo = `Ticket #${ticketId}`;
    if (ticketName) {
      const shortName =
        ticketName.length > 40
          ? ticketName.substring(0, 37) + "..."
          : ticketName;
      ticketInfo = `#${ticketId}: ${shortName}`;
    }

    // Format deadline if provided
    let deadlineText = "";
    if (deadline) {
      const deadlineDate = new Date(deadline);
      deadlineText = `Deadline: ${deadlineDate.toLocaleString("en-IN", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })}`;
    }

    // Format time remaining if provided
    let timeText = "";
    if (
      timeRemaining !== null &&
      timeRemaining !== undefined &&
      alertType !== "breached"
    ) {
      if (timeRemaining < 60) {
        timeText = `Time left: ${Math.round(timeRemaining)} min`;
      } else {
        const hours = Math.floor(timeRemaining / 60);
        const mins = Math.round(timeRemaining % 60);
        timeText = `Time left: ${hours}h ${mins}m`;
      }
    }

    // Build SMS message (optimized for cost - no emojis, concise)
    // Target: Under 160 chars for single SMS (non-Unicode) = ₹5 instead of ₹15
    let smsMessage = `${prefix} - ${categoryText} SLA\n${ticketInfo}`;

    if (timeText) {
      smsMessage += `\n${timeText}`;
    }

    if (deadlineText) {
      smsMessage += `\n${deadlineText}`;
    }

    // Add concise alert message
    if (message) {
      // Clean up message text
      let messageText = message
        .replace(/Response SLA breached! Deadline was /gi, "Breached: ")
        .replace(/Response SLA warning: /gi, "")
        .replace(/Response SLA critical: /gi, "")
        .replace(/Resolution SLA breached! Deadline was /gi, "Breached: ")
        .replace(/Resolution SLA warning: /gi, "")
        .replace(/Resolution SLA critical: /gi, "")
        .replace(/ minutes remaining/gi, " min left")
        .replace(/Response SLA breached!/gi, "Breached")
        .replace(/Resolution SLA breached!/gi, "Breached");

      // Keep message short to stay under 160 chars total
      const currentLength = smsMessage.length;
      const maxTotalLength = 155; // Leave buffer for single SMS
      const availableSpace = maxTotalLength - currentLength - 2; // 2 for "\n"

      if (availableSpace > 0 && messageText.length > availableSpace) {
        messageText = messageText.substring(0, availableSpace - 3) + "...";
      }

      if (messageText.trim()) {
        smsMessage += `\n${messageText.trim()}`;
      }
    }

    // Ensure message stays under 160 chars for single SMS (non-Unicode)
    // This keeps cost at ₹5 instead of ₹15 (3 SMS with Unicode)
    if (smsMessage.length > 160) {
      // Truncate ticket name if needed
      const excess = smsMessage.length - 160;
      if (ticketInfo && ticketInfo.length > excess + 10) {
        const newTicketInfo =
          ticketInfo.substring(0, ticketInfo.length - excess - 3) + "...";
        smsMessage = smsMessage.replace(ticketInfo, newTicketInfo);
      }

      // If still over, truncate message part
      if (smsMessage.length > 160) {
        const parts = smsMessage.split("\n");
        const lastPart = parts[parts.length - 1];
        if (lastPart && lastPart.length > 20) {
          const newLastPart =
            lastPart.substring(0, lastPart.length - (smsMessage.length - 157)) +
            "...";
          parts[parts.length - 1] = newLastPart;
          smsMessage = parts.join("\n");
        }
      }
    }

    // Final safety check
    if (smsMessage.length > 1000) {
      smsMessage = smsMessage.substring(0, 997) + "...";
    }

    // Log if message is optimized
    if (smsMessage.length <= 160) {
      console.log(`✅ SMS optimized: ${smsMessage.length} chars (1 SMS = ₹5)`);
    } else {
      console.log(
        `⚠️ SMS: ${smsMessage.length} chars (will split into ${Math.ceil(
          smsMessage.length / 160
        )} SMS)`
      );
    }

    return smsMessage;
  }

  /**
   * Format WhatsApp message for SLA alerts (with emojis - no character limit concerns)
   * @param {object} alertData - Alert data
   * @returns {string} Formatted WhatsApp message with emojis
   */
  formatWhatsAppAlertMessage(alertData) {
    const {
      ticketId,
      alertType,
      category,
      message,
      ticketName,
      deadline,
      timeRemaining,
    } = alertData;

    // WhatsApp can have emojis - no cost concern
    let prefix = "";
    if (alertType === "breached") {
      prefix = "🚨 SLA BREACHED";
    } else if (alertType === "critical") {
      prefix = "⚠️ SLA CRITICAL";
    } else if (alertType === "warning") {
      prefix = "⚠️ SLA WARNING";
    }

    const categoryText = category === "response" ? "Response" : "Resolution";

    // Format ticket name (full name for WhatsApp)
    let ticketInfo = `Ticket #${ticketId}`;
    if (ticketName) {
      ticketInfo = `#${ticketId}: ${ticketName}`;
    }

    // Format deadline
    let deadlineText = "";
    if (deadline) {
      const deadlineDate = new Date(deadline);
      deadlineText = `Deadline: ${deadlineDate.toLocaleString("en-IN", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })}`;
    }

    // Format time remaining
    let timeText = "";
    if (
      timeRemaining !== null &&
      timeRemaining !== undefined &&
      alertType !== "breached"
    ) {
      if (timeRemaining < 60) {
        timeText = `Time left: ${Math.round(timeRemaining)} min`;
      } else {
        const hours = Math.floor(timeRemaining / 60);
        const mins = Math.round(timeRemaining % 60);
        timeText = `Time left: ${hours}h ${mins}m`;
      }
    }

    // Build comprehensive WhatsApp message (no length limit concerns)
    let whatsappMessage = `${prefix}\n${categoryText} SLA\n\n${ticketInfo}`;

    if (timeText) {
      whatsappMessage += `\n${timeText}`;
    }

    if (deadlineText) {
      whatsappMessage += `\n${deadlineText}`;
    }

    if (message) {
      whatsappMessage += `\n\n${message}`;
    }

    return whatsappMessage;
  }

  /**
   * Send WhatsApp message via Fast2SMS
   * @param {string|number} phoneNumber - Recipient phone number (10 digits with country code, e.g., 919876543210)
   * @param {string} message - WhatsApp message content
   * @param {object} options - Additional options
   * @returns {Promise<object>} API response
   */
  async sendWhatsApp(phoneNumber, message, options = {}) {
    try {
      if (!this.apiKey) {
        console.warn("⚠️ Fast2SMS API key not configured. Skipping WhatsApp.");
        return { success: false, error: "API key not configured" };
      }

      // WhatsApp requires phone number with country code (91 for India)
      const cleanPhone = String(phoneNumber).replace(/\D/g, "");
      let whatsappNumber;

      if (cleanPhone.length === 10) {
        // Add country code 91 for India
        whatsappNumber = `91${cleanPhone}`;
      } else if (cleanPhone.length === 12 && cleanPhone.startsWith("91")) {
        // Already has country code
        whatsappNumber = cleanPhone;
      } else {
        console.error(
          `❌ Invalid phone number for WhatsApp: ${phoneNumber}. Must be 10 digits (will add 91) or 12 digits with country code.`
        );
        return { success: false, error: "Invalid phone number format" };
      }

      // Prepare request payload for WhatsApp
      const payload = {
        authorization: this.apiKey,
        message: message,
        numbers: whatsappNumber,
        flash: options.flash || 0,
      };

      // Make API request to WhatsApp endpoint
      const response = await fetch(this.whatsappApiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          authorization: this.apiKey,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.return === true) {
        console.log(`✅ WhatsApp sent successfully to ${whatsappNumber}`);
        return {
          success: true,
          messageId: data.request_id,
          phoneNumber: whatsappNumber,
          data: data,
        };
      } else {
        console.error(
          `❌ Fast2SMS WhatsApp API error:`,
          data.message || "Unknown error"
        );
        return {
          success: false,
          error: data.message || "Failed to send WhatsApp",
          data: data,
        };
      }
    } catch (error) {
      console.error(`❌ Error sending WhatsApp via Fast2SMS:`, error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Check if Fast2SMS is configured
   * @returns {boolean}
   */
  isConfigured() {
    return !!this.apiKey;
  }
}

export const fast2smsService = new Fast2SMSService();
