"use client";

import { useState } from "react";
import VerificationModal from "@/components/verification/VerificationModal";
import { useVerification } from "@/components/verification/useVerification";

export default function TestVerificationPage() {
  const [showModal, setShowModal] = useState(false);
  const [testResults, setTestResults] = useState([]);
  const { initiateVerification, verifyCode, resendCode, isVerifying, error } =
    useVerification();

  // Test user - Your actual user data
  const testUser = {
    user_id: "emp_1", // Your user ID from database
    email: "akashbalachandar.bmp@gmail.com", // Your email
    full_name: "Akash Balachandar",
  };

  const handleStartVerification = async () => {
    console.log("🚀 Starting verification...");
    setTestResults([...testResults, "📤 Initiating verification..."]);

    try {
      const result = await initiateVerification(
        testUser,
        "password_reset",
        "email"
      );

      if (result.success) {
        setTestResults([
          ...testResults,
          `✅ Verification code sent via ${result.method}`,
          `⏰ Code expires at: ${new Date(
            result.expiresAt
          ).toLocaleTimeString()}`,
        ]);
        setShowModal(true);
      } else {
        setTestResults([
          ...testResults,
          `❌ Failed to send: ${result.error || error || "Unknown error"}`,
        ]);
      }
    } catch (err) {
      console.error("Error starting verification:", err);
      setTestResults([
        ...testResults,
        `❌ Error: ${err.message || "Failed to start verification"}`,
      ]);
    }
  };

  const handleVerify = async (code) => {
    console.log("🔍 Verifying code and executing password reset:", code);
    setTestResults([...testResults, `🔍 Verifying code: ${code}`]);

    // Call the API that verifies AND executes password reset
    try {
      const response = await fetch("/api/verification/execute-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: testUser.user_id,
          code: code,
          email: testUser.email,
        }),
      });

      const result = await response.json();

      if (result.success && result.verified && result.passwordReset) {
        setTestResults([
          ...testResults,
          `✅ Code verified successfully!`,
          `🔐 Password reset executed!`,
          `🎉 ${result.message || "Password reset complete!"}`,
        ]);
        return {
          success: true,
          message: result.message || "Password reset successfully!",
        };
      } else if (result.verified && !result.passwordReset) {
        setTestResults([
          ...testResults,
          `✅ Code verified, but password reset failed: ${result.error}`,
        ]);
        return {
          success: false,
          error: result.error || "Password reset failed",
        };
      } else {
        setTestResults([
          ...testResults,
          `❌ Verification failed: ${result.error}`,
        ]);
        return { success: false, error: result.error || "Invalid code" };
      }
    } catch (err) {
      console.error("Verification error:", err);
      setTestResults([...testResults, `❌ Error: ${err.message}`]);
      return { success: false, error: err.message };
    }
  };

  const handleResend = async () => {
    console.log("🔄 Resending code...");
    setTestResults([...testResults, "🔄 Resending verification code..."]);

    const result = await resendCode(testUser, "password_reset", "email");

    if (result.success) {
      setTestResults([...testResults, `✅ New code sent via ${result.method}`]);
    } else {
      setTestResults([...testResults, `❌ Failed to resend: ${result.error}`]);
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 to-blue-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h1 className="text-3xl font-bold mb-2">
            🔐 Verification Modal Test
          </h1>
          <p className="text-gray-600 mb-8">
            Test the verification modal component before integrating it
          </p>

          {/* Test User Info */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <h2 className="font-semibold text-blue-900 mb-2">
              Test User Configuration
            </h2>
            <div className="text-sm text-blue-800 space-y-1">
              <p>
                <strong>User ID:</strong> {testUser.user_id}
              </p>
              <p>
                <strong>Email:</strong> {testUser.email}
              </p>
              <p></p>
              <p className="text-xs text-blue-600 mt-2">
                💡 Update these values in the code to match your database
              </p>
            </div>
          </div>

          {/* Test Buttons */}
          <div className="flex gap-4 mb-6">
            <button
              onClick={handleStartVerification}
              disabled={isVerifying || showModal}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
            >
              {isVerifying ? "Sending..." : "🚀 Start Verification"}
            </button>

            <button
              onClick={clearResults}
              className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
            >
              Clear Results
            </button>
          </div>

          {/* Test Results */}
          {testResults.length > 0 && (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6">
              <h3 className="font-semibold mb-3">Test Results:</h3>
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {testResults.map((result, index) => (
                  <div
                    key={index}
                    className={`text-sm p-2 rounded ${
                      result.startsWith("✅")
                        ? "bg-green-50 text-green-800"
                        : result.startsWith("❌")
                        ? "bg-red-50 text-red-800"
                        : "bg-blue-50 text-blue-800"
                    }`}
                  >
                    {result}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Instructions */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <h3 className="font-semibold text-yellow-900 mb-2">
              📋 Testing Instructions
            </h3>
            <ol className="text-sm text-yellow-800 space-y-2 list-decimal list-inside">
              <li>Click "Start Verification" to send a code</li>
              <li>Check your email (or console logs) for the code</li>
              <li>Enter the 6-digit code in the modal</li>
              <li>Try entering wrong code to see error handling</li>
              <li>Try resending code after timer expires</li>
              <li>Test paste functionality (paste 6 digits)</li>
            </ol>
          </div>

          {/* API Testing */}
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
            <h3 className="font-semibold text-purple-900 mb-2">
              🔧 API Endpoints
            </h3>
            <div className="text-sm text-purple-800 space-y-2">
              <div>
                <strong>POST /api/verification/send</strong>
                <pre className="bg-white p-2 rounded mt-1 text-xs overflow-x-auto">
                  {JSON.stringify(
                    {
                      user_id: testUser.user_id,
                      action: "password_reset",
                      method: "email",
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
              <div>
                <strong>POST /api/verification/verify</strong>
                <pre className="bg-white p-2 rounded mt-1 text-xs overflow-x-auto">
                  {JSON.stringify(
                    {
                      user_id: testUser.user_id,
                      code: "123456",
                      action: "password_reset",
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            </div>
          </div>
        </div>

        {/* Verification Modal */}
        <VerificationModal
          isOpen={showModal}
          onClose={() => {
            setShowModal(false);
            setTestResults([...testResults, "🚪 Modal closed"]);
          }}
          onVerify={handleVerify}
          method="email"
          email={testUser.email}
          email={testUser.email}
          expiresIn={600} // 10 minutes
          onResend={handleResend}
          isLoading={isVerifying}
        />
      </div>
    </div>
  );
}
