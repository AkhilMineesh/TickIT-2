"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Lock, Mail, CheckCircle2, AlertCircle } from "lucide-react";
import VerificationModal from "@/components/verification/VerificationModal";
import { useVerification } from "@/components/verification/useVerification";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabaseClient";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [showVerification, setShowVerification] = useState(false);
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("idle"); // idle, sending, verifying, success, error
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const {
    initiateVerification,
    verifyCode,
    resendCode,
    isVerifying,
    error: verificationError,
  } = useVerification();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setStatus("sending");

    if (!supabase) {
      setError(
        "Database connection error. Please refresh the page and try again."
      );
      setStatus("error");
      return;
    }

    try {
      // Find user by email
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("user_id, email, full_name, username")
        .eq("email", email.toLowerCase().trim())
        .maybeSingle();

      if (userError) {
        console.error("Supabase error:", userError);
        setError(
          `Database error: ${userError.message || "Unable to find user"}`
        );
        setStatus("error");
        return;
      }

      if (!userData) {
        setError("User not found. Please check your email address.");
        setStatus("error");
        return;
      }

      // Initiate verification with timeout
      const verificationPromise = initiateVerification(
        {
          user_id: userData.user_id,
          email: userData.email,
          full_name: userData.full_name || "",
        },
        "password_reset",
        "email"
      );

      // Add timeout to prevent infinite loading
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error("Request timed out. Please try again.")),
          30000
        )
      );

      const result = await Promise.race([verificationPromise, timeoutPromise]);

      if (result.success) {
        setUser(userData);
        setShowVerification(true);
        setStatus("verifying");
      } else {
        setError(result.error || "Failed to send verification code");
        setStatus("error");
      }
    } catch (err) {
      console.error("Error initiating password reset:", err);
      setError(err.message || "An error occurred. Please try again.");
      setStatus("error");
    }
  };

  const handleVerifyCode = async (code) => {
    try {
      setError("");
      setStatus("verifying");

      // Call execute-password-reset API
      const response = await fetch("/api/verification/execute-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: user.user_id,
          code: code,
          email: user.email,
        }),
      });

      const result = await response.json();

      if (result.success && result.passwordReset) {
        setStatus("success");
        setShowVerification(false);
        setSuccessMessage(
          result.message ||
            "Password reset successfully! Check your email for the new password."
        );
        return { success: true, message: result.message };
      } else {
        setError(result.error || "Password reset failed");
        setStatus("error");
        return { success: false, error: result.error };
      }
    } catch (err) {
      console.error("Error verifying code:", err);
      setError(err.message || "Verification failed");
      setStatus("error");
      return { success: false, error: err.message };
    }
  };

  const handleResendCode = async () => {
    try {
      await resendCode(user, "password_reset", "email");
    } catch (err) {
      console.error("Error resending code:", err);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-blue-50/30 to-purple-50/10 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white dark:bg-gray-800 shadow-xl rounded-2xl p-8"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full mb-4">
            <Lock className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Reset Password
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Enter your email to receive a verification code
          </p>
        </div>

        {status === "success" ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center"
          >
            <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              Password Reset Successful!
            </h2>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              {successMessage}
            </p>
            <Button
              onClick={() => {
                setStatus("idle");
                setEmail("");
                setUser(null);
                setSuccessMessage("");
              }}
              className="w-full"
            >
              Reset Another Password
            </Button>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label
                htmlFor="email"
                className="text-gray-700 dark:text-gray-300"
              >
                Email Address
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your.email@example.com"
                required
                disabled={status === "sending" || status === "verifying"}
                className="mt-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg text-red-700 dark:text-red-300"
              >
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p className="text-sm">{error}</p>
              </motion.div>
            )}

            <Button
              type="submit"
              disabled={
                !email || status === "sending" || status === "verifying"
              }
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            >
              {status === "sending" ? (
                <>
                  <Mail className="w-4 h-4 mr-2 animate-pulse" />
                  Sending Code...
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4 mr-2" />
                  Send Verification Code
                </>
              )}
            </Button>

            <p className="text-xs text-center text-gray-500 dark:text-gray-400">
              A 6-digit verification code will be sent to your email address.
              The code expires in 10 minutes.
            </p>
          </form>
        )}

        <VerificationModal
          isOpen={showVerification}
          onClose={() => {
            setShowVerification(false);
            if (status !== "success") {
              setStatus("idle");
            }
          }}
          onVerify={handleVerifyCode}
          method="email"
          email={user?.email || email}
          expiresIn={600} // 10 minutes
          onResend={handleResendCode}
          isLoading={isVerifying || status === "verifying"}
          error={verificationError || error}
          success={status === "success"}
          allowClose={true}
        />
      </motion.div>
    </div>
  );
}
