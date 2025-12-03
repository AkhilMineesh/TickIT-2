import { useState } from "react";

export function useVerification() {
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [verificationMethod, setVerificationMethod] = useState(null);
  const [error, setError] = useState(null);

  /**
   * Initiate verification process
   */
  const initiateVerification = async (
    user,
    action = "password_reset",
    preferredMethod = "email"
  ) => {
    try {
      setIsVerifying(true);
      setError(null);

      // Call API route instead of service directly (to avoid client-side env var issues)
      // Add timeout to prevent hanging
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

      let response;
      try {
        response = await fetch("/api/verification/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: user.user_id,
            email: user.email,
            username: user.username,
            action: action,
            method: preferredMethod,
          }),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
      } catch (fetchError) {
        clearTimeout(timeoutId);
        if (fetchError.name === "AbortError") {
          throw new Error(
            "Request timed out. Please check your connection and try again."
          );
        }
        throw fetchError;
      }

      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { error: errorText || `HTTP ${response.status}` };
        }
        throw new Error(errorData.error || "Failed to send verification code");
      }

      const result = await response.json();

      if (result.success) {
        setVerificationSent(true);
        setVerificationMethod(result.method);
        return {
          success: true,
          method: result.method,
          expiresAt: result.expiresAt,
        };
      } else {
        setError(result.error || "Failed to send verification code");
        return {
          success: false,
          error: result.error,
        };
      }
    } catch (err) {
      setError(err.message);
      return {
        success: false,
        error: err.message,
      };
    } finally {
      setIsVerifying(false);
    }
  };

  /**
   * Verify the code
   */
  const verifyCode = async (userId, code, action = "password_reset") => {
    try {
      setIsVerifying(true);
      setError(null);

      // Call API route instead of service directly
      const response = await fetch("/api/verification/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          code: code,
          action: action,
        }),
      });

      const result = await response.json();

      if (result.verified) {
        return {
          success: true,
          message: result.message || "Code verified successfully",
        };
      } else {
        setError(result.error || "Invalid verification code");
        return {
          success: false,
          error: result.error || "Invalid verification code",
        };
      }
    } catch (err) {
      setError(err.message);
      return {
        success: false,
        error: err.message,
      };
    } finally {
      setIsVerifying(false);
    }
  };

  /**
   * Resend verification code
   */
  const resendCode = async (
    user,
    action = "password_reset",
    preferredMethod = "email"
  ) => {
    return await initiateVerification(user, action, preferredMethod);
  };

  return {
    isVerifying,
    verificationSent,
    verificationMethod,
    error,
    initiateVerification,
    verifyCode,
    resendCode,
    reset: () => {
      setVerificationSent(false);
      setVerificationMethod(null);
      setError(null);
    },
  };
}
