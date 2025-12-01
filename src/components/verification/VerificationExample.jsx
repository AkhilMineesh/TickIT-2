"use client";

import { useState } from "react";
import VerificationModal from "./VerificationModal";
import { useVerification } from "./useVerification";

/**
 * Example component showing how to use VerificationModal
 * Use this as a reference for integrating into your ticket flow
 */
export default function VerificationExample() {
  const [showModal, setShowModal] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const { initiateVerification, verifyCode, resendCode, isVerifying } =
    useVerification();

  // Example user (in real app, get from context/state)
  const exampleUser = {
    user_id: "user123",
    email: "john.doe@company.com",
    phone_number: "+1234567890",
    full_name: "John Doe",
  };

  const handleStartVerification = async () => {
    const result = await initiateVerification(
      exampleUser,
      "password_reset",
      "email"
    );
    if (result.success) {
      setShowModal(true);
    }
  };

  const handleVerify = async (code) => {
    const result = await verifyCode(
      exampleUser.user_id,
      code,
      "password_reset"
    );
    setVerificationResult(result);
    return result;
  };

  const handleResend = async () => {
    await resendCode(exampleUser, "password_reset", "email");
  };

  return (
    <div className="p-8">
      <div className="max-w-md mx-auto space-y-4">
        <h2 className="text-2xl font-bold">Verification Modal Demo</h2>

        <button
          onClick={handleStartVerification}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Start Verification
        </button>

        {verificationResult && (
          <div
            className={`p-4 rounded-lg ${
              verificationResult.success
                ? "bg-green-50 text-green-800"
                : "bg-red-50 text-red-800"
            }`}
          >
            {verificationResult.success
              ? "✅ Verified!"
              : `❌ ${verificationResult.error}`}
          </div>
        )}

        <VerificationModal
          isOpen={showModal}
          onClose={() => {
            setShowModal(false);
            setVerificationResult(null);
          }}
          onVerify={handleVerify}
          method="email"
          email={exampleUser.email}
          phoneNumber={exampleUser.phone_number}
          expiresIn={600} // 10 minutes
          onResend={handleResend}
          isLoading={isVerifying}
        />
      </div>
    </div>
  );
}
