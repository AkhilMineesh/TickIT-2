"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  CheckCircle2,
  XCircle,
  Clock,
  Mail,
  Phone,
  RefreshCw,
} from "lucide-react";

export default function VerificationModal({
  isOpen,
  onClose,
  onVerify,
  method = "email", // "email" or "sms"
  email = "",
  phoneNumber = "",
  expiresIn = 600, // seconds (10 minutes)
  onResend,
  isLoading = false,
  allowClose = true, // Allow closing modal (default true, set to false for password reset)
}) {
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(expiresIn);
  const [isResending, setIsResending] = useState(false);
  const inputRefs = useRef([]);

  // Timer countdown
  useEffect(() => {
    if (!isOpen || timeRemaining <= 0) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, timeRemaining]);

  // Reset when modal opens
  useEffect(() => {
    if (isOpen) {
      setCode(["", "", "", "", "", ""]);
      setError("");
      setSuccess(false);
      setTimeRemaining(expiresIn);
      // Focus first input
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    }
  }, [isOpen, expiresIn]);

  const handleCodeChange = (index, value) => {
    // Only allow digits
    if (value && !/^\d$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);
    setError("");

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all 6 digits entered
    if (
      newCode.every((digit) => digit !== "") &&
      newCode.join("").length === 6
    ) {
      handleVerify(newCode.join(""));
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (pastedData.length === 6) {
      const newCode = pastedData.split("");
      setCode(newCode);
      inputRefs.current[5]?.focus();
      handleVerify(pastedData);
    }
  };

  const handleVerify = async (codeToVerify) => {
    if (codeToVerify.length !== 6) {
      setError("Please enter a 6-digit code");
      return;
    }

    setError("");
    const result = await onVerify(codeToVerify);

    if (result.success) {
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    } else {
      setError(result.error || "Invalid verification code");
      // Clear code and refocus first input
      setCode(["", "", "", "", "", ""]);
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    setError("");
    setTimeRemaining(expiresIn);
    setCode(["", "", "", "", "", ""]);

    if (onResend) {
      await onResend();
    }

    setTimeout(() => {
      setIsResending(false);
      inputRefs.current[0]?.focus();
    }, 1000);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const maskedContact =
    method === "email"
      ? email.replace(/(.{2})(.*)(@.*)/, "$1***$3")
      : phoneNumber.replace(/\d(?=\d{4})/g, "*");

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        onClick={allowClose ? onClose : undefined}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside modal
        >
          {/* Header */}
          <div className="relative bg-linear-to-r from-blue-600 to-purple-600 p-6 text-white">
            {allowClose && (
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}

            <div className="flex items-center gap-3 mb-2">
              {method === "email" ? (
                <Mail className="w-6 h-6" />
              ) : (
                <Phone className="w-6 h-6" />
              )}
              <h2 className="text-2xl font-bold">Verify Your Identity</h2>
            </div>
            <p className="text-blue-100 text-sm">
              We sent a verification code to {maskedContact}
            </p>
          </div>

          {/* Content */}
          <div className="p-6">
            {success ? (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-center py-8"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 200 }}
                >
                  <CheckCircle2 className="w-20 h-20 text-green-500 mx-auto mb-4" />
                </motion.div>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  Verified!
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Your identity has been verified successfully
                </p>
              </motion.div>
            ) : (
              <>
                {/* Code Input */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                    Enter 6-digit code
                  </label>
                  <div
                    className="flex gap-2 justify-center"
                    onPaste={handlePaste}
                  >
                    {code.map((digit, index) => (
                      <motion.input
                        key={index}
                        ref={(el) => (inputRefs.current[index] = el)}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) =>
                          handleCodeChange(index, e.target.value)
                        }
                        onKeyDown={(e) => handleKeyDown(index, e)}
                        className="w-12 h-14 text-center text-2xl font-bold border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                        disabled={isLoading || timeRemaining === 0}
                      />
                    ))}
                  </div>
                </div>

                {/* Timer */}
                <div className="flex items-center justify-center gap-2 mb-4">
                  <Clock className="w-4 h-4 text-gray-500" />
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Code expires in{" "}
                    <span
                      className={`font-semibold ${
                        timeRemaining < 60
                          ? "text-red-500"
                          : "text-gray-900 dark:text-white"
                      }`}
                    >
                      {formatTime(timeRemaining)}
                    </span>
                  </span>
                </div>

                {/* Error Message */}
                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2"
                    >
                      <XCircle className="w-5 h-5 text-red-500 shrink-0" />
                      <p className="text-sm text-red-700 dark:text-red-400">
                        {error}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Resend Button */}
                <div className="text-center">
                  <button
                    onClick={handleResend}
                    disabled={timeRemaining > 0 || isResending || isLoading}
                    className="inline-flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${isResending ? "animate-spin" : ""}`}
                    />
                    {isResending
                      ? "Sending..."
                      : timeRemaining > 0
                      ? `Resend code in ${formatTime(timeRemaining)}`
                      : "Resend verification code"}
                  </button>
                </div>

                {/* Loading Overlay */}
                {isLoading && (
                  <div className="absolute inset-0 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm flex items-center justify-center rounded-2xl">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Verifying...
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer */}
          {!success && (
            <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-200 dark:border-gray-700">
              <p className="text-xs text-center text-gray-500 dark:text-gray-400">
                Didn't receive the code? Check your spam folder or try
                resending.
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
