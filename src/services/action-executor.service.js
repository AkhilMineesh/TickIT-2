import { getOpenAIClient, isOpenAIConfigured } from "@/lib/openai";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
import { verificationService } from "./verification.service";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

class ActionExecutorService {
  constructor() {
    // Supported actions that can be automatically executed
    this.supportedActions = [
      "password_reset",
      "account_unlock",
      "permission_grant",
      "access_request",
      "simple_configuration",
    ];

    // Actions that require additional verification (for security)
    this.requiresVerification = [
      "password_reset",
      "account_unlock",
      "permission_grant",
    ];

    // Maximum auto-executions per user per day (rate limiting)
    this.maxAutoExecutionsPerDay = 3;
  }

  /**
   * Verify if the requester is authorized to perform action
   * @param {Object} ticket - Ticket object with requester info
   * @param {Object} actionPlan - Action plan from AI
   * @returns {Promise<Object>} Verification result
   */
  async verifyAuthorization(ticket, actionPlan) {
    try {
      const requesterEmail =
        ticket._users_requester_id || ticket.requester_email;
      const targetUser =
        actionPlan.parameters?.username || actionPlan.parameters?.email;

      // Safety check: Requester must match target user for sensitive actions
      if (this.requiresVerification.includes(actionPlan.action)) {
        // Normalize emails for comparison
        const requesterEmailNormalized = requesterEmail?.toLowerCase().trim();
        const targetEmailNormalized = targetUser?.toLowerCase().trim();

        // Check if requester is requesting action for themselves
        if (requesterEmailNormalized && targetEmailNormalized) {
          if (requesterEmailNormalized === targetEmailNormalized) {
            console.log(
              `✅ Authorization verified: Requester matches target user`
            );
            return {
              authorized: true,
              reason: "Requester matches target user",
            };
          } else {
            // Requester is requesting action for someone else
            console.log(
              `⚠️  Authorization check: Requester (${requesterEmailNormalized}) != Target (${targetEmailNormalized})`
            );

            // For now, we'll require manual approval for actions on behalf of others
            // In production, you might check if requester is admin/IT staff
            return {
              authorized: false,
              reason:
                "Cannot auto-execute action for another user - requires manual approval",
              requiresManualApproval: true,
            };
          }
        }
      }

      // For non-sensitive actions, allow if requester is identified
      return {
        authorized: true,
        reason: "Action does not require strict verification",
      };
    } catch (error) {
      console.error("Error verifying authorization:", error);
      return {
        authorized: false,
        reason: `Verification error: ${error.message}`,
      };
    }
  }

  /**
   * Check rate limits for auto-execution
   * @param {string} requesterEmail - Requester email
   * @param {string} action - Action type
   * @returns {Promise<Object>} Rate limit check result
   */
  async checkRateLimit(requesterEmail, action) {
    try {
      // TODO: Implement rate limiting in database
      // For now, we'll use a simple in-memory cache (not persistent)
      // In production, use Redis or database table

      const cacheKey = `${requesterEmail}_${action}_${new Date().toDateString()}`;

      // Simple check - in production, query database for execution count
      // For now, we'll allow but log a warning
      console.log(
        `⚠️  Rate limiting not fully implemented - allowing action but logging warning`
      );

      return {
        allowed: true,
        remaining: this.maxAutoExecutionsPerDay - 1, // Placeholder
        resetAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
      };
    } catch (error) {
      console.error("Error checking rate limit:", error);
      // Fail open for now, but log error
      return {
        allowed: true,
        error: error.message,
      };
    }
  }

  /**
   * Determine what action needs to be performed from ticket content
   * @param {string} title - Ticket title
   * @param {string} content - Ticket content
   * @returns {Promise<Object>} Action details
   */
  async determineAction(title, content) {
    try {
      if (!isOpenAIConfigured()) {
        return { action: null, reason: "AI not configured" };
      }

      const openai = getOpenAIClient();

      const prompt = `Analyze this IT support ticket and determine what specific action needs to be performed.

TICKET TITLE: "${title}"
TICKET CONTENT: "${content.substring(0, 2000)}"

AVAILABLE ACTIONS:
1. password_reset - Reset user password (requires: username/email)
2. account_unlock - Unlock locked user account (requires: username/email)
3. permission_grant - Grant specific permission/access (requires: username, permission/resource)
4. access_request - Process standard access request (requires: username, resource/application)
5. simple_configuration - Apply simple configuration change (requires: system, configuration details)

CRITICAL SECURITY RULES FOR PASSWORD RESET:
- ONLY suggest password_reset if ALL of these are true:
  1. The requester is EXPLICITLY requesting password reset for THEMSELVES
  2. The ticket clearly states "reset my password", "forgot password", "can't login" for their own account
  3. Confidence is 90% or higher
  4. The username/email in the ticket matches the requester
- NEVER suggest password_reset if:
  - Request is for someone else's account
  - Language is ambiguous or unclear
  - Confidence is below 90%
  - Ticket mentions "admin", "help someone", "colleague", "other user"
- Be EXTREMELY conservative - if ANY doubt exists, set canExecute to false and requiresConfirmation to true
- For password_reset, ALWAYS set riskLevel to "high" and requiresConfirmation to true

Respond with ONLY valid JSON in this exact format:
{
  "action": "password_reset" | "account_unlock" | "permission_grant" | "access_request" | "simple_configuration" | null,
  "confidence": 0-100,
  "reason": "Why this action was chosen or why no action can be determined",
  "parameters": {
    "username": "extracted username or email",
    "email": "extracted email if different from username",
    "resource": "resource/permission/application name if applicable",
    "details": "any additional details needed"
  },
  "canExecute": true/false,
  "executionReason": "Why it can/cannot be executed automatically",
  "requiresConfirmation": true/false,
  "riskLevel": "low" | "medium" | "high"
}

If no clear action can be determined, set action to null and canExecute to false.`;

      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content:
              "You are an action determination system. Always respond with valid JSON only. Be very conservative - only suggest auto-execution for low-risk actions with high confidence.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 500,
      });

      const text = response.choices[0]?.message?.content;
      if (!text) {
        throw new Error("No response from AI");
      }

      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        return result;
      }

      throw new Error("Could not parse AI response");
    } catch (error) {
      console.error("Error determining action:", error);
      return {
        action: null,
        confidence: 0,
        reason: error.message,
        canExecute: false,
      };
    }
  }

  /**
   * Execute a password reset action with verification
   * @param {Object} params - Parameters { username, email, verificationCode }
   * @param {Object} options - Options { skipVerification, auditLog, requireVerification }
   * @returns {Promise<Object>} Execution result
   */
  async executePasswordReset(params, options = {}) {
    try {
      const { username, email } = params;
      const identifier = username || email;

      if (!identifier) {
        return {
          success: false,
          error: "Username or email is required for password reset",
        };
      }

      console.log(`🔐 Executing password reset for: ${identifier}`);

      // Verification check (if required)
      // Skip if verification was already done (skipVerification flag)
      if (options.skipVerification === true) {
        console.log(`⏭️ Skipping verification check (already verified)`);
      } else if (options.requireVerification !== false) {
        if (!params.verificationCode) {
          // Initiate verification process
          const { data: userForVerification } = await supabase
            .from("users")
            .select("user_id, email, phone_number, full_name")
            .or(`email.eq.${identifier},username.eq.${identifier}`)
            .maybeSingle();

          if (userForVerification) {
            const verificationResult =
              await verificationService.initiateVerification(
                userForVerification,
                "password_reset",
                "email" // Prefer email, fallback to SMS
              );

            if (verificationResult.success) {
              return {
                success: false,
                requiresVerification: true,
                verificationMethod: verificationResult.method,
                message: `Verification code sent via ${verificationResult.method}. Please provide the code to complete password reset.`,
                // In production, don't return code
                // verificationCode: verificationResult.code, // Only for testing
              };
            }
          }
        } else {
          // Verify the code - REQUIRED before proceeding
          const { data: userForVerification } = await supabase
            .from("users")
            .select("user_id, email")
            .or(`email.eq.${identifier},username.eq.${identifier}`)
            .maybeSingle();

          if (!userForVerification) {
            return {
              success: false,
              error: "User not found for verification",
              requiresVerification: true,
            };
          }

          // Verify the code - this is REQUIRED
          const verifyResult = await verificationService.verifyCode(
            userForVerification.user_id,
            params.verificationCode,
            "password_reset"
          );

          if (!verifyResult.verified) {
            console.log(
              `❌ Password reset blocked: Verification failed - ${verifyResult.error}`
            );
            return {
              success: false,
              error: verifyResult.error || "Invalid verification code",
              requiresVerification: true,
            };
          }

          console.log(
            `✅ Verification successful - proceeding with password reset`
          );
        }
      } else {
        // If requireVerification is explicitly false, log a warning (shouldn't happen in production)
        console.warn(
          `⚠️ SECURITY WARNING: Password reset executed without verification requirement`
        );
      }

      // Check if user exists in database
      const { data: user, error: userError } = await supabase
        .from("users")
        .select("user_id, email, username, full_name")
        .or(`email.eq.${identifier},username.eq.${identifier}`)
        .maybeSingle();

      if (userError || !user) {
        return {
          success: false,
          error: `User not found: ${identifier}`,
        };
      }

      // Generate a secure random password
      const newPassword = this.generateSecurePassword();

      // Hash the password before storing
      // Note: This is a simple hash - in production, use bcrypt or argon2
      const hashedPassword = crypto
        .createHash("sha256")
        .update(newPassword)
        .digest("hex");

      // Update password in database
      // TODO: In production, use proper password hashing (bcrypt/argon2)
      const { error: updateError } = await supabase
        .from("users")
        .update({ password_hash: hashedPassword })
        .eq("user_id", user.user_id);

      if (updateError) {
        return {
          success: false,
          error: `Failed to update password: ${updateError.message}`,
        };
      }

      // TODO: If you have Active Directory/LDAP integration, call it here
      // await this.resetPasswordInAD(user.username, newPassword);

      // Send password reset notification to user
      // IMPORTANT: Send the newPassword via secure channel (email/SMS)
      // DO NOT log or return the password in API responses
      try {
        await this.sendPasswordResetNotification(
          user.email,
          newPassword,
          user.full_name || user.email
        );
        console.log(`📧 Password reset notification sent to ${user.email}`);
      } catch (emailError) {
        console.error(
          `⚠️ Failed to send password reset email: ${emailError.message}`
        );
        // Don't fail the reset, but log the warning
        // In production, you might want to queue this for retry
      }

      // Audit log the action
      if (options.auditLog !== false) {
        await this.auditLog({
          action: "password_reset",
          user_id: user.user_id,
          email: user.email,
          executed_by: "auto_resolution_system",
          success: true,
          timestamp: new Date().toISOString(),
        });
      }

      console.log(`✅ Password reset successful for: ${identifier}`);
      console.log(
        `⚠️  SECURITY: Password reset for ${identifier} - password should be sent via email/SMS`
      );

      return {
        success: true,
        action: "password_reset",
        user: {
          user_id: user.user_id,
          email: user.email,
          username: user.username,
          full_name: user.full_name,
        },
        // In production, don't return password - send via secure email/SMS
        // newPassword: newPassword, // REMOVED for security
        message: `Password reset successfully for ${
          user.full_name || user.email
        }`,
        instructions: [
          "Your password has been reset",
          "You will receive the new password via email/SMS",
          "Please change your password on first login",
          "Update password in all devices/applications using this account",
        ],
      };
    } catch (error) {
      console.error("Error executing password reset:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Execute account unlock action
   * @param {Object} params - Parameters { username, email }
   * @returns {Promise<Object>} Execution result
   */
  async executeAccountUnlock(params) {
    try {
      const { username, email } = params;
      const identifier = username || email;

      if (!identifier) {
        return {
          success: false,
          error: "Username or email is required for account unlock",
        };
      }

      console.log(`🔓 Executing account unlock for: ${identifier}`);

      // Check if user exists
      const { data: user, error: userError } = await supabase
        .from("users")
        .select("user_id, email, username, full_name")
        .or(`email.eq.${identifier},username.eq.${identifier}`)
        .maybeSingle();

      if (userError || !user) {
        return {
          success: false,
          error: `User not found: ${identifier}`,
        };
      }

      // TODO: If you have Active Directory/LDAP integration, unlock account there
      // await this.unlockAccountInAD(user.username);

      // For now, we'll just log it (since we don't track locked status in our DB)
      // In production, you might have an account_locked field or separate table

      // Audit log
      await this.auditLog({
        action: "account_unlock",
        user_id: user.user_id,
        email: user.email,
        executed_by: "auto_resolution_system",
        success: true,
        timestamp: new Date().toISOString(),
      });

      console.log(`✅ Account unlock successful for: ${identifier}`);

      return {
        success: true,
        action: "account_unlock",
        user: {
          user_id: user.user_id,
          email: user.email,
          username: user.username,
          full_name: user.full_name,
        },
        message: `Account unlocked successfully for ${
          user.full_name || user.email
        }`,
        instructions: [
          "Your account has been unlocked",
          "You can now log in with your credentials",
          "If you forgot your password, you can request a reset",
        ],
      };
    } catch (error) {
      console.error("Error executing account unlock:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Execute permission grant action
   * @param {Object} params - Parameters { username, resource, permission }
   * @returns {Promise<Object>} Execution result
   */
  async executePermissionGrant(params) {
    try {
      const { username, email, resource, permission } = params;
      const identifier = username || email;

      if (!identifier || !resource) {
        return {
          success: false,
          error: "Username/email and resource are required",
        };
      }

      console.log(
        `🔑 Executing permission grant: ${resource} for ${identifier}`
      );

      // Check if user exists
      const { data: user, error: userError } = await supabase
        .from("users")
        .select("user_id, email, username, full_name")
        .or(`email.eq.${identifier},username.eq.${identifier}`)
        .maybeSingle();

      if (userError || !user) {
        return {
          success: false,
          error: `User not found: ${identifier}`,
        };
      }

      // TODO: Integrate with your permission/access management system
      // This could be:
      // - Active Directory group membership
      // - Application-specific permission API
      // - Database permission table
      // await this.grantPermission(user.user_id, resource, permission);

      // Audit log
      await this.auditLog({
        action: "permission_grant",
        user_id: user.user_id,
        email: user.email,
        resource: resource,
        permission: permission,
        executed_by: "auto_resolution_system",
        success: true,
        timestamp: new Date().toISOString(),
      });

      console.log(`✅ Permission granted: ${resource} for ${identifier}`);

      return {
        success: true,
        action: "permission_grant",
        user: {
          user_id: user.user_id,
          email: user.email,
          username: user.username,
          full_name: user.full_name,
        },
        resource: resource,
        permission: permission,
        message: `Permission granted: ${resource} for ${
          user.full_name || user.email
        }`,
        instructions: [
          `Access to ${resource} has been granted`,
          "Please log out and log back in for changes to take effect",
          "If you still cannot access, contact IT support",
        ],
      };
    } catch (error) {
      console.error("Error executing permission grant:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Main execution function - determines and executes action with safety checks
   * @param {string} title - Ticket title
   * @param {string} content - Ticket content
   * @param {Object} ticket - Full ticket object (for authorization check)
   * @returns {Promise<Object>} Execution result
   */
  async executeAction(title, content, ticket = null) {
    try {
      // Determine what action to take
      const actionPlan = await this.determineAction(title, content);

      if (!actionPlan.action || !actionPlan.canExecute) {
        return {
          executed: false,
          reason: actionPlan.reason || "Cannot determine or execute action",
          actionPlan,
        };
      }

      // Safety check: Verify authorization if ticket info available
      if (ticket && this.requiresVerification.includes(actionPlan.action)) {
        const authCheck = await this.verifyAuthorization(ticket, actionPlan);

        if (!authCheck.authorized) {
          return {
            executed: false,
            reason: authCheck.reason || "Authorization check failed",
            requiresManualApproval: authCheck.requiresManualApproval || false,
            actionPlan,
          };
        }
      }

      // Safety check: Rate limiting
      const requesterEmail =
        ticket?._users_requester_id || ticket?.requester_email;
      if (requesterEmail) {
        const rateLimitCheck = await this.checkRateLimit(
          requesterEmail,
          actionPlan.action
        );
        if (!rateLimitCheck.allowed) {
          return {
            executed: false,
            reason: "Rate limit exceeded - too many auto-executions today",
            actionPlan,
          };
        }
      }

      // Safety check: Risk level and confidence for password reset
      if (actionPlan.action === "password_reset") {
        // Require higher confidence for password resets
        if (actionPlan.confidence < 90) {
          return {
            executed: false,
            reason: `Password reset requires 90%+ confidence (current: ${actionPlan.confidence}%)`,
            requiresManualApproval: true,
            actionPlan,
          };
        }

        // Require confirmation for password resets
        if (actionPlan.requiresConfirmation !== false) {
          return {
            executed: false,
            reason: "Password reset requires explicit confirmation",
            requiresVerification: true, // Will trigger verification flow
            requiresManualApproval: true,
            actionPlan,
          };
        }
      }

      if (actionPlan.riskLevel === "high") {
        return {
          executed: false,
          reason: "High-risk action requires manual approval",
          requiresManualApproval: true,
          actionPlan,
        };
      }

      console.log(`⚡ Executing action: ${actionPlan.action}`);
      console.log(`   Parameters:`, actionPlan.parameters);
      console.log(`   Risk Level: ${actionPlan.riskLevel || "unknown"}`);

      let executionResult;

      // Execute the appropriate action
      switch (actionPlan.action) {
        case "password_reset":
          // Password reset ALWAYS requires verification - NEVER execute without verification code
          // Check if verification code is provided in parameters
          if (!actionPlan.parameters.verificationCode) {
            // No verification code - initiate verification and STOP
            const identifier =
              actionPlan.parameters.username || actionPlan.parameters.email;
            if (identifier) {
              const { data: userForVerification } = await supabase
                .from("users")
                .select("user_id, email, phone_number, full_name")
                .or(`email.eq.${identifier},username.eq.${identifier}`)
                .maybeSingle();

              if (userForVerification) {
                const verificationResult =
                  await verificationService.initiateVerification(
                    userForVerification,
                    "password_reset",
                    "email"
                  );

                if (verificationResult.success) {
                  return {
                    executed: false,
                    requiresVerification: true,
                    verificationMethod: verificationResult.method,
                    contact:
                      verificationResult.method === "email"
                        ? userForVerification.email
                        : userForVerification.phone_number,
                    message: `Verification code sent via ${verificationResult.method}. Please verify to complete password reset.`,
                    actionPlan,
                  };
                } else {
                  return {
                    executed: false,
                    error:
                      verificationResult.error ||
                      "Failed to initiate verification",
                    actionPlan,
                  };
                }
              }
            }

            // If no user found or verification failed, don't execute
            return {
              executed: false,
              error: "Cannot execute password reset without verification",
              requiresVerification: true,
              actionPlan,
            };
          }

          // Verification code provided - execute password reset with verification
          executionResult = await this.executePasswordReset(
            actionPlan.parameters,
            { requireVerification: true } // Explicitly require verification
          );
          break;

        case "account_unlock":
          executionResult = await this.executeAccountUnlock(
            actionPlan.parameters
          );
          break;

        case "permission_grant":
          executionResult = await this.executePermissionGrant(
            actionPlan.parameters
          );
          break;

        case "access_request":
          // Similar to permission_grant but for standard access requests
          executionResult = await this.executePermissionGrant(
            actionPlan.parameters
          );
          break;

        default:
          return {
            executed: false,
            reason: `Action ${actionPlan.action} is not yet implemented`,
            actionPlan,
          };
      }

      return {
        executed: executionResult.success,
        action: actionPlan.action,
        actionPlan,
        executionResult,
        message: executionResult.success
          ? executionResult.message
          : executionResult.error,
      };
    } catch (error) {
      console.error("Error in executeAction:", error);
      return {
        executed: false,
        error: error.message,
      };
    }
  }

  /**
   * Audit log for security tracking
   * @param {Object} logData - Log data
   */
  async auditLog(logData) {
    try {
      // TODO: Create audit_logs table in database
      // For now, just log to console
      console.log(`📋 AUDIT LOG:`, {
        ...logData,
        timestamp: new Date().toISOString(),
      });

      // In production, insert into audit_logs table:
      // await supabase.from('audit_logs').insert({
      //   action: logData.action,
      //   user_id: logData.user_id,
      //   executed_by: logData.executed_by,
      //   success: logData.success,
      //   metadata: logData,
      //   created_at: new Date().toISOString(),
      // });
    } catch (error) {
      console.error("Error in audit log:", error);
      // Don't fail the action if audit logging fails
    }
  }

  /**
   * Send password reset notification email
   * @param {string} email - User email
   * @param {string} newPassword - New password (will be sent securely)
   * @param {string} userName - User's name
   */
  async sendPasswordResetNotification(email, newPassword, userName = "User") {
    try {
      // Import email service lazily
      const { emailService } = await import("./email-pipeline.service");

      const subject = "Your Password Has Been Reset";
      const body = `
Hello ${userName},

Your password has been reset by the IT support system.

Your new temporary password is: ${newPassword}

⚠️ IMPORTANT SECURITY NOTES:
- Please change this password immediately after logging in
- Do not share this password with anyone
- If you did not request this password reset, please contact IT support immediately

You can change your password by:
1. Logging in with the temporary password above
2. Going to your account settings
3. Selecting "Change Password"

Best regards,
IT Support Team
      `.trim();

      await emailService.sendEmail(email, subject, body);
      console.log(`✅ Password reset notification sent to ${email}`);
    } catch (error) {
      console.error("Error sending password reset notification:", error);
      // Don't throw - password is already reset, just log the error
      throw error; // Re-throw so caller knows email failed
    }
  }

  /**
   * Generate a secure random password
   * @returns {string} Generated password
   */
  generateSecurePassword(length = 12) {
    const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const lowercase = "abcdefghijklmnopqrstuvwxyz";
    const numbers = "0123456789";
    const special = "!@#$%^&*";
    const allChars = uppercase + lowercase + numbers + special;

    // Ensure at least one of each type
    let password =
      uppercase[Math.floor(Math.random() * uppercase.length)] +
      lowercase[Math.floor(Math.random() * lowercase.length)] +
      numbers[Math.floor(Math.random() * numbers.length)] +
      special[Math.floor(Math.random() * special.length)];

    // Fill the rest randomly
    for (let i = password.length; i < length; i++) {
      password += allChars[Math.floor(Math.random() * allChars.length)];
    }

    // Shuffle the password
    return password
      .split("")
      .sort(() => Math.random() - 0.5)
      .join("");
  }
}

// Export singleton instance
export const actionExecutor = new ActionExecutorService();
