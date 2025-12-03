import { createClient } from "@supabase/supabase-js";
import { fast2smsService } from "./fast2sms.service";

// Import email service (lazy import to avoid client-side issues)
let emailServiceInstance = null;
async function getEmailService() {
  if (!emailServiceInstance) {
    const { emailService } = await import("./email-pipeline.service");
    emailServiceInstance = emailService;
  }
  return emailServiceInstance;
}

// Lazy initialization of Supabase client (only on server-side)
let supabase = null;
function getSupabaseClient() {
  if (!supabase) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error(
        "Supabase environment variables not configured. Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY"
      );
    }
    supabase = createClient(url, key);
  }
  return supabase;
}

class VerificationService {
  constructor() {
    // Verification code expiration time (10 minutes)
    this.codeExpirationMinutes = 10;

    // Maximum verification attempts
    this.maxAttempts = 3;

    // In-memory store for verification codes (key: userId_action, value: { code, expiresAt, attempts, method })
    this.codes = new Map();
  }

  /**
   * Generate a random verification code
   * @param {number} length - Code length (default: 6)
   * @returns {string} Verification code
   */
  generateVerificationCode(length = 6) {
    const digits = "0123456789";
    let code = "";
    for (let i = 0; i < length; i++) {
      code += digits[Math.floor(Math.random() * digits.length)];
    }
    return code;
  }

  /**
   * Send verification code via SMS
   * @param {string} phoneNumber - User's phone number
   * @param {string} code - Verification code
   * @param {string} action - Action being verified (e.g., "password reset")
   * @returns {Promise<Object>} Send result
   */
  async sendSMSVerification(phoneNumber, code, action = "action") {
    try {
      if (!phoneNumber) {
        return {
          success: false,
          error: "Phone number is required",
        };
      }

      const message = `Your verification code for ${action} is: ${code}. Valid for ${this.codeExpirationMinutes} minutes. Do not share this code.`;

      // Use existing fast2sms service
      const result = await fast2smsService.sendSMS(phoneNumber, message);

      if (result.success) {
        console.log(`✅ SMS verification code sent to ${phoneNumber}`);
        return {
          success: true,
          method: "sms",
          phoneNumber: phoneNumber.replace(/\d(?=\d{4})/g, "*"), // Mask phone number
        };
      } else {
        return {
          success: false,
          error: result.error || "Failed to send SMS",
        };
      }
    } catch (error) {
      console.error("Error sending SMS verification:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Send verification code via Email
   * @param {string} email - User's email
   * @param {string} code - Verification code
   * @param {string} action - Action being verified
   * @returns {Promise<Object>} Send result
   */
  async sendEmailVerification(email, code, action = "action") {
    try {
      if (!email) {
        return {
          success: false,
          error: "Email is required",
        };
      }

      // TODO: Implement email sending service
      // For now, we'll use a placeholder
      // In production, integrate with your email service (SendGrid, AWS SES, etc.)

      const emailSubject = `Verification Code for ${action}`;

      // Create HTML email body
      const emailBody = `
Your verification code is: ${code}

This code is valid for ${this.codeExpirationMinutes} minutes.

⚠️ Do not share this code with anyone.

If you did not request this, please contact IT support immediately.
      `.trim();

      // Try to send email using Gmail service
      try {
        const emailService = await getEmailService();
        await emailService.sendEmail(email, emailSubject, emailBody);
        console.log(`✅ Email verification code sent to ${email}`);
      } catch (emailError) {
        // If email service fails, log the code for testing
        console.warn(`⚠️ Email service error: ${emailError.message}`);
        console.log(
          `📧 Verification code for ${email}: ${code} (email service unavailable)`
        );
        // Continue - code is still logged for testing
      }

      return {
        success: true,
        method: "email",
        email: email.replace(/(.{2})(.*)(@.*)/, "$1***$3"), // Mask email
      };
    } catch (error) {
      console.error("Error sending email verification:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Store verification code in database
   * @param {string} userId - User ID
   * @param {string} code - Verification code
   * @param {string} action - Action being verified
   * @param {string} method - Verification method (sms/email)
   * @returns {Promise<Object>} Storage result
   */
  async storeVerificationCode(userId, code, action, method) {
    try {
      const expiresAt = new Date(
        Date.now() + this.codeExpirationMinutes * 60 * 1000
      );

      // Store in both memory (for quick access) and database (for persistence)
      const key = `${userId}_${action}`;

      // Memory store (for this instance)
      this.codes.set(key, {
        code,
        expiresAt,
        attempts: 0,
        method,
        createdAt: new Date(),
      });

      // Also store in database for persistence across API requests
      try {
        const supabase = getSupabaseClient();

        // Delete any existing codes for this user/action first
        await supabase
          .from("verification_codes")
          .delete()
          .eq("user_id", userId)
          .eq("action", action);

        // Insert new code
        const { error: dbError } = await supabase
          .from("verification_codes")
          .insert({
            user_id: userId,
            code: code,
            action: action,
            method: method,
            expires_at: expiresAt.toISOString(),
            attempts: 0,
            verified: false,
            created_at: new Date().toISOString(),
          });

        if (dbError) {
          console.warn(
            `⚠️ Database storage failed (using memory only): ${dbError.message}`
          );
          // Continue with memory-only storage
        } else {
          console.log(`💾 Code also stored in database`);
        }
      } catch (dbErr) {
        console.warn(
          `⚠️ Database storage error (using memory only): ${dbErr.message}`
        );
        // Continue with memory-only storage
      }

      // Clean up expired codes periodically
      this.cleanupExpiredCodes();

      console.log(`📝 Verification code stored for user ${userId}`);
      console.log(`   Key: ${key}`);
      console.log(`   Code: ${code}, Expires: ${expiresAt.toISOString()}`);
      console.log(`   Total codes in store: ${this.codes.size}`);

      return {
        success: true,
        expiresAt: expiresAt.toISOString(),
      };
    } catch (error) {
      console.error("Error storing verification code:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Clean up expired verification codes
   */
  cleanupExpiredCodes() {
    const now = new Date();
    for (const [key, value] of this.codes.entries()) {
      if (value.expiresAt < now) {
        this.codes.delete(key);
      }
    }
  }

  /**
   * Verify the code entered by user
   * @param {string} userId - User ID
   * @param {string} code - Code entered by user
   * @param {string} action - Action being verified
   * @returns {Promise<Object>} Verification result
   */
  async verifyCode(userId, code, action) {
    try {
      // Clean up expired codes first
      this.cleanupExpiredCodes();

      // Look up code - try memory first, then database
      const key = `${userId}_${action}`;
      let stored = this.codes.get(key);
      let fromDatabase = false;

      // If not in memory, try database
      if (!stored) {
        try {
          const supabase = getSupabaseClient();
          const { data: dbCode, error: dbError } = await supabase
            .from("verification_codes")
            .select("*")
            .eq("user_id", userId)
            .eq("action", action)
            .eq("verified", false)
            .gt("expires_at", new Date().toISOString())
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (!dbError && dbCode) {
            stored = {
              code: dbCode.code,
              expiresAt: new Date(dbCode.expires_at),
              attempts: dbCode.attempts || 0,
              method: dbCode.method,
              createdAt: new Date(dbCode.created_at),
              dbId: dbCode.id, // Store DB ID for updates
            };
            fromDatabase = true;
            console.log(`💾 Found code in database`);
          }
        } catch (dbErr) {
          console.warn(`⚠️ Database lookup error: ${dbErr.message}`);
        }
      }

      if (!stored) {
        console.log(
          `❌ No verification code found for user ${userId}, action: ${action}`
        );
        console.log(`   Searched key: ${key}`);
        console.log(`   Memory store size: ${this.codes.size}`);
        console.log(
          `   Memory keys: ${Array.from(this.codes.keys()).join(", ")}`
        );

        // Try to check database directly for debugging
        try {
          const supabase = getSupabaseClient();
          const { data: allCodes, error: checkError } = await supabase
            .from("verification_codes")
            .select("*")
            .eq("user_id", userId)
            .eq("action", action)
            .order("created_at", { ascending: false })
            .limit(5);

          if (!checkError && allCodes) {
            console.log(`   Database codes found: ${allCodes.length}`);
            allCodes.forEach((c, i) => {
              console.log(
                `   Code ${i + 1}: ${c.code}, verified: ${
                  c.verified
                }, expires: ${c.expires_at}`
              );
            });
          }
        } catch (dbErr) {
          console.log(`   Database check error: ${dbErr.message}`);
        }

        return {
          verified: false,
          error: "No valid verification code found. Please request a new code.",
        };
      }

      console.log(
        `✅ Found stored code (${fromDatabase ? "database" : "memory"})`
      );
      console.log(`   Stored code: ${stored.code}, Entered code: ${code}`);

      // Check if expired
      if (stored.expiresAt < new Date()) {
        this.codes.delete(key);
        console.log(`❌ Verification code expired for user ${userId}`);
        return {
          verified: false,
          error: "Verification code has expired. Please request a new code.",
        };
      }

      // Check attempts
      if (stored.attempts >= this.maxAttempts) {
        this.codes.delete(key);
        console.log(`❌ Maximum attempts exceeded for user ${userId}`);
        return {
          verified: false,
          error:
            "Maximum verification attempts exceeded. Please request a new code.",
        };
      }

      // Verify code
      if (stored.code !== code) {
        stored.attempts += 1;
        const attemptsRemaining = this.maxAttempts - stored.attempts;
        console.log(
          `❌ Invalid code for user ${userId}. Attempts: ${stored.attempts}/${this.maxAttempts}`
        );

        // Update database if stored there
        if (fromDatabase && stored.dbId) {
          try {
            const supabase = getSupabaseClient();
            await supabase
              .from("verification_codes")
              .update({ attempts: stored.attempts })
              .eq("id", stored.dbId);
          } catch (err) {
            console.warn(
              `⚠️ Failed to update attempts in database: ${err.message}`
            );
          }
        }

        if (stored.attempts >= this.maxAttempts) {
          this.codes.delete(key);
          // Delete from database too
          if (fromDatabase && stored.dbId) {
            try {
              const supabase = getSupabaseClient();
              await supabase
                .from("verification_codes")
                .delete()
                .eq("id", stored.dbId);
            } catch (err) {
              console.warn(`⚠️ Failed to delete from database: ${err.message}`);
            }
          }
        }

        return {
          verified: false,
          error: "Invalid verification code",
          attemptsRemaining: attemptsRemaining > 0 ? attemptsRemaining : 0,
        };
      }

      // Code is valid! Remove it and return success
      this.codes.delete(key);

      // Mark as verified in database
      if (fromDatabase && stored.dbId) {
        try {
          const supabase = getSupabaseClient();
          await supabase
            .from("verification_codes")
            .update({
              verified: true,
              verified_at: new Date().toISOString(),
            })
            .eq("id", stored.dbId);
        } catch (err) {
          console.warn(
            `⚠️ Failed to mark as verified in database: ${err.message}`
          );
        }
      }

      console.log(
        `✅ Code verified successfully for user ${userId}, action: ${action}`
      );

      return {
        verified: true,
        message: "Code verified successfully",
      };
    } catch (error) {
      console.error("Error verifying code:", error);
      return {
        verified: false,
        error: error.message,
      };
    }
  }

  /**
   * Initiate verification process
   * @param {Object} user - User object
   * @param {string} action - Action being verified
   * @param {string} preferredMethod - Preferred method (email only for now)
   * @returns {Promise<Object>} Verification initiation result
   */
  async initiateVerification(user, action, preferredMethod = "email") {
    try {
      // Generate verification code
      const code = this.generateVerificationCode(6);

      // Email only - no SMS
      if (!user.email) {
        return {
          success: false,
          error: "Email is required for verification",
        };
      }

      // Send email verification
      const sendResult = await this.sendEmailVerification(
        user.email,
        code,
        action
      );

      if (!sendResult.success) {
        return {
          success: false,
          error: sendResult.error || "Failed to send verification code",
        };
      }

      if (!sendResult.success) {
        return {
          success: false,
          error: sendResult.error || "Failed to send verification code",
        };
      }

      // Store verification code
      const storeResult = await this.storeVerificationCode(
        user.user_id,
        code,
        action,
        "email" // Always email
      );

      if (!storeResult.success) {
        return {
          success: false,
          error: "Failed to store verification code",
        };
      }

      return {
        success: true,
        method: "email",
        expiresAt: storeResult.expiresAt,
        message: `Verification code sent via email`,
        // In production, don't return the code
        // code: code, // Only for testing - remove in production
      };
    } catch (error) {
      console.error("Error initiating verification:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Check if user's IP address is suspicious
   * @param {string} ipAddress - User's IP address
   * @param {string} userId - User ID
   * @returns {Promise<Object>} IP check result
   */
  async checkIPAddress(ipAddress, userId) {
    try {
      // TODO: Implement IP address validation
      // - Check if IP matches user's usual location
      // - Check against known VPN/proxy lists
      // - Check for geolocation anomalies

      // For now, return safe (implement in production)
      return {
        suspicious: false,
        reason: "IP check not implemented",
      };
    } catch (error) {
      console.error("Error checking IP address:", error);
      return {
        suspicious: false,
        error: error.message,
      };
    }
  }

  /**
   * Verify user's security questions
   * @param {string} userId - User ID
   * @param {Array} answers - User's answers to security questions
   * @returns {Promise<Object>} Verification result
   */
  async verifySecurityQuestions(userId, answers) {
    try {
      // TODO: Implement security questions verification
      // - Fetch user's security questions from database
      // - Compare answers (case-insensitive, handle typos)
      // - Require correct answers to all questions

      return {
        verified: false,
        error: "Security questions not implemented",
      };
    } catch (error) {
      console.error("Error verifying security questions:", error);
      return {
        verified: false,
        error: error.message,
      };
    }
  }

  /**
   * Check if action is within business hours
   * @param {string} timezone - User's timezone
   * @returns {Promise<Object>} Business hours check result
   */
  async checkBusinessHours(timezone = "UTC") {
    try {
      const now = new Date();
      const hour = now.getUTCHours(); // Adjust for timezone in production

      // Business hours: 9 AM - 5 PM (adjust as needed)
      const businessStart = 9;
      const businessEnd = 17;

      const isBusinessHours = hour >= businessStart && hour < businessEnd;
      const isWeekend = now.getDay() === 0 || now.getDay() === 6;

      return {
        allowed: isBusinessHours && !isWeekend,
        isBusinessHours: isBusinessHours,
        isWeekend: isWeekend,
        currentHour: hour,
        message:
          isBusinessHours && !isWeekend
            ? "Within business hours"
            : "Outside business hours - may require additional verification",
      };
    } catch (error) {
      console.error("Error checking business hours:", error);
      return {
        allowed: true, // Fail open
        error: error.message,
      };
    }
  }

  /**
   * Require admin approval for high-risk actions
   * @param {string} action - Action type
   * @param {Object} user - User requesting action
   * @param {Object} target - Target user (if different)
   * @returns {Promise<Object>} Approval request result
   */
  async requestAdminApproval(action, user, target = null) {
    try {
      // TODO: Create admin_approval_requests table
      // - Store approval request
      // - Notify admins
      // - Wait for approval

      console.log(`📋 Admin approval requested for action: ${action}`);
      console.log(`   Requester: ${user.email}`);
      if (target) {
        console.log(`   Target: ${target.email}`);
      }

      return {
        requiresApproval: true,
        approvalRequestId: `req_${Date.now()}`, // Placeholder
        message: "Action requires admin approval",
      };
    } catch (error) {
      console.error("Error requesting admin approval:", error);
      return {
        requiresApproval: true,
        error: error.message,
      };
    }
  }
}

// Export singleton instance
export const verificationService = new VerificationService();
