"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, Mail, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import VerificationModal from "@/components/verification/VerificationModal";
import { useVerification } from "@/components/verification/useVerification";

/**
 * Banner component that appears when a ticket requires verification
 * Shows verification modal when user clicks to verify
 */
export default function VerificationRequiredBanner({
  ticket,
  verificationInfo,
  onVerificationComplete,
  onVerificationFailed,
}) {
  const [showModal, setShowModal] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState("pending"); // pending, verifying, success, failed

  const {
    initiateVerification,
    verifyCode,
    resendCode,
    isVerifying,
    error: verificationError,
  } = useVerification();

  // Get user info from ticket
  const userEmail = ticket?.users?.email || ticket?._users_requester_id || "";
  const userId = ticket?.users?.user_id || ticket?.requester_user_id || "";

  const handleStartVerification = async () => {
    if (!userEmail || !userId) {
      console.error("Missing user email or ID for verification");
      return;
    }

    setVerificationStatus("verifying");
    setShowModal(true);

    try {
      const result = await initiateVerification(
        {
          user_id: userId,
          email: userEmail,
          full_name: ticket?.users?.full_name || "",
        },
        verificationInfo?.action || "password_reset",
        "email"
      );

      if (!result.success) {
        setVerificationStatus("failed");
        if (onVerificationFailed) {
          onVerificationFailed(result.error);
        }
      }
    } catch (err) {
      console.error("Error initiating verification:", err);
      setVerificationStatus("failed");
      if (onVerificationFailed) {
        onVerificationFailed(err.message);
      }
    }
  };

  const handleVerifyCode = async (code) => {
    try {
      setVerificationStatus("verifying");

      // Call the execute-password-reset API which verifies and executes
      const response = await fetch("/api/verification/execute-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          code: code,
          email: userEmail,
        }),
      });

      const result = await response.json();

      if (result.success && result.passwordReset) {
        setVerificationStatus("success");
        setShowModal(false);

        // Notify parent component
        if (onVerificationComplete) {
          onVerificationComplete({
            success: true,
            message: result.message,
            user: result.user,
          });
        }

        return { success: true, message: result.message };
      } else {
        setVerificationStatus("failed");
        return {
          success: false,
          error: result.error || "Password reset failed",
        };
      }
    } catch (err) {
      console.error("Error verifying code:", err);
      setVerificationStatus("failed");
      return { success: false, error: err.message };
    }
  };

  const handleResendCode = async () => {
    try {
      await resendCode(
        {
          user_id: userId,
          email: userEmail,
          full_name: ticket?.users?.full_name || "",
        },
        verificationInfo?.action || "password_reset",
        "email"
      );
    } catch (err) {
      console.error("Error resending code:", err);
    }
  };

  if (!verificationInfo || !verificationInfo.requiresVerification) {
    return null;
  }

  return (
    <>
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="mb-6"
        >
          <div className="bg-linear-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="shrink-0">
                <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">
                  Verification Required
                </h3>
                <p className="text-sm text-blue-700 dark:text-blue-300 mb-3">
                  {verificationInfo.message ||
                    "This action requires email verification to complete."}
                </p>

                {verificationStatus === "pending" && (
                  <button
                    onClick={handleStartVerification}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium transition-colors flex items-center gap-2"
                  >
                    <Mail className="w-4 h-4" />
                    Verify via Email
                  </button>
                )}

                {verificationStatus === "verifying" && (
                  <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-sm">Verifying...</span>
                  </div>
                )}

                {verificationStatus === "success" && (
                  <div className="flex items-center gap-2 text-green-700 dark:text-green-300">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="text-sm font-medium">
                      Verification successful! Password reset completed.
                    </span>
                  </div>
                )}

                {verificationStatus === "failed" && (
                  <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
                    <XCircle className="w-4 h-4" />
                    <span className="text-sm">
                      {verificationError ||
                        "Verification failed. Please try again."}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      <VerificationModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          if (verificationStatus !== "success") {
            setVerificationStatus("pending");
          }
        }}
        onVerify={handleVerifyCode}
        method="email"
        email={userEmail}
        expiresIn={600} // 10 minutes
        onResend={handleResendCode}
        isLoading={isVerifying || verificationStatus === "verifying"}
        error={verificationError}
        success={verificationStatus === "success"}
      />
    </>
  );
}
