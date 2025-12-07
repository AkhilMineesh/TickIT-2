"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, MicOff, Square, AlertCircle } from "lucide-react";

/**
 * Azure Speech Services Voice Input Button
 * Uses Azure Speech SDK (WebSocket-based) for accurate, multi-language speech recognition
 *
 * Features:
 * - Better accuracy than Web Speech API
 * - Multi-language support (English, Hindi, Hinglish)
 * - Better handling of accents and dialects
 * - Real-time transcription
 * - Enterprise-grade reliability
 * - Automatic format conversion (supports WebM, WAV, etc.)
 */
export default function AzureVoiceInputButton({
  onTranscript,
  disabled = false,
  className = "",
  language = "en-US", // Azure format: "en-US", "hi-IN", "en-IN" for Hinglish
}) {
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState("Ready");
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [isSupported, setIsSupported] = useState(false);

  const recognizerRef = useRef(null);
  const speechSDKRef = useRef(null);
  const hasSentRef = useRef(false);
  const authTokenRef = useRef(null);
  const tokenExpiryRef = useRef(null);

  // Azure Speech SDK initialization
  useEffect(() => {
    const initializeAzureSpeech = async () => {
      try {
        // Check if Azure Speech is configured
        const subscriptionKey = process.env.NEXT_PUBLIC_AZURE_SPEECH_KEY;
        const region = process.env.NEXT_PUBLIC_AZURE_SPEECH_REGION;
        const endpoint = process.env.NEXT_PUBLIC_AZURE_SPEECH_ENDPOINT;

        if (!subscriptionKey || (!region && !endpoint)) {
          console.warn(
            "⚠️ Azure Speech Services not configured - check environment variables"
          );
          setIsSupported(false);
          return;
        }

        // Check if browser supports required APIs
        if (typeof window === "undefined" || !navigator.mediaDevices) {
          console.warn("Browser does not support required audio APIs");
          setIsSupported(false);
          return;
        }

        // Try to load Azure Speech SDK dynamically
        try {
          console.log("🔄 Loading Azure Speech SDK...");
          // Dynamic import of Azure Speech SDK (browser version)
          // Use dynamic import to avoid SSR issues
          const speechSdkModule = await import(
            "microsoft-cognitiveservices-speech-sdk"
          );

          // Azure Speech SDK exports differently - handle both default and named exports
          let speechsdk;
          if (speechSdkModule.default) {
            // If there's a default export, use it
            speechsdk = speechSdkModule.default;
          } else if (speechSdkModule.SpeechConfig) {
            // If named exports are available directly
            speechsdk = speechSdkModule;
          } else {
            // Try the module itself
            speechsdk = speechSdkModule;
          }

          // Verify SDK structure
          if (
            !speechsdk ||
            (!speechsdk.SpeechConfig && !speechsdk.sdk?.SpeechConfig)
          ) {
            throw new Error(
              "Azure Speech SDK structure not recognized. SDK may not be compatible with this environment."
            );
          }

          // Store SDK reference
          speechSDKRef.current = speechsdk;
          setIsSupported(true);
          setStatus("Ready (Azure Speech SDK)");
          console.log("✅ Azure Speech SDK loaded successfully");
          console.log("✅ SDK structure:", {
            hasSpeechConfig: !!speechsdk.SpeechConfig,
            hasAudioConfig: !!speechsdk.AudioConfig,
            hasSpeechRecognizer: !!speechsdk.SpeechRecognizer,
            hasResultReason: !!speechsdk.ResultReason,
            keys: Object.keys(speechsdk).slice(0, 15),
          });
        } catch (importError) {
          console.error("❌ Could not load Azure Speech SDK:", importError);
          console.error("❌ Import error details:", {
            message: importError?.message,
            stack: importError?.stack,
            name: importError?.name,
          });
          setIsSupported(false);
          setError(
            `Azure Speech SDK not available: ${
              importError?.message || "Unknown error"
            }. Please ensure microsoft-cognitiveservices-speech-sdk is installed.`
          );
        }
      } catch (error) {
        console.error("Error initializing Azure Speech:", error);
        setIsSupported(false);
      }
    };

    initializeAzureSpeech();
  }, []);

  // Convert language code from Web Speech API format to Azure format
  const convertLanguageCode = (lang) => {
    const langMap = {
      en: "en-US",
      "en-US": "en-US",
      hi: "hi-IN",
      "hi-IN": "hi-IN",
      hinglish: "en-IN", // English (India) for Hinglish support
      "en-IN": "en-IN",
    };
    return langMap[lang?.toLowerCase()] || lang || "en-US";
  };

  // Get Azure Speech token for browser authentication
  const getAuthToken = async () => {
    try {
      // Check if we have a valid cached token (tokens expire after ~10 minutes)
      const now = Date.now();
      if (
        authTokenRef.current &&
        tokenExpiryRef.current &&
        now < tokenExpiryRef.current
      ) {
        console.log("✅ Azure Speech Token: Using cached token");
        return authTokenRef.current;
      }

      console.log("🔄 Azure Speech Token: Fetching new token...");
      setStatus("Getting authentication token...");

      // Fetch token from our API endpoint
      const response = await fetch("/api/azure-speech-token", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || `Failed to get token: ${response.status}`
        );
      }

      const data = await response.json();
      const { token, region: tokenRegion } = data;

      if (!token) {
        throw new Error("No token received from server");
      }

      // Cache token (expires after ~9 minutes to be safe, actual expiry is ~10 minutes)
      authTokenRef.current = { token, region: tokenRegion };
      tokenExpiryRef.current = now + 9 * 60 * 1000; // 9 minutes in milliseconds

      console.log("✅ Azure Speech Token: Token received successfully");
      return authTokenRef.current;
    } catch (error) {
      console.error("❌ Azure Speech Token: Error:", error);
      throw new Error(`Failed to get authentication token: ${error.message}`);
    }
  };

  const startListening = async () => {
    if (isListening) {
      console.log("⚠️ Azure Speech: Already listening");
      return;
    }

    try {
      setError(null);
      setTranscript("");
      setInterimTranscript("");
      hasSentRef.current = false;
      setStatus("Starting...");

      if (!speechSDKRef.current) {
        throw new Error(
          "Azure Speech SDK not loaded. Please refresh the page."
        );
      }

      // Get authentication token (required for browser-based SDK)
      const { token, region } = await getAuthToken();
      const azureLanguage = convertLanguageCode(language);

      console.log("🔄 Azure Speech SDK: Initializing recognizer...");
      console.log("🔄 Azure Speech SDK: Language:", azureLanguage);
      console.log("🔄 Azure Speech SDK: Region:", region);

      const speechsdk = speechSDKRef.current;

      console.log("🔄 Azure Speech SDK: SDK structure:", {
        hasSpeechConfig: !!speechsdk.SpeechConfig,
        hasAudioConfig: !!speechsdk.AudioConfig,
        hasSpeechRecognizer: !!speechsdk.SpeechRecognizer,
      });

      // Handle SDK structure - it might be nested under 'sdk' or directly accessible
      const SpeechConfig =
        speechsdk.SpeechConfig || speechsdk.sdk?.SpeechConfig;
      const AudioConfig = speechsdk.AudioConfig || speechsdk.sdk?.AudioConfig;
      const SpeechRecognizer =
        speechsdk.SpeechRecognizer || speechsdk.sdk?.SpeechRecognizer;
      const ResultReason =
        speechsdk.ResultReason || speechsdk.sdk?.ResultReason;
      const CancellationReason =
        speechsdk.CancellationReason || speechsdk.sdk?.CancellationReason;

      if (!SpeechConfig || !AudioConfig || !SpeechRecognizer) {
        throw new Error(
          "Azure Speech SDK classes not found. SDK may not be properly loaded."
        );
      }

      // Create speech config using token authentication (required for browser)
      // Use fromAuthorizationToken instead of fromSubscription for browser
      const speechConfig = SpeechConfig.fromAuthorizationToken(token, region);

      if (!speechConfig) {
        throw new Error("Failed to create Azure Speech configuration");
      }

      console.log(
        "✅ Azure Speech SDK: Speech config created with token authentication"
      );

      // Set recognition language
      speechConfig.speechRecognitionLanguage = azureLanguage;

      // Create audio config from default microphone
      console.log("🎤 Azure Speech SDK: Requesting microphone access...");
      const audioConfig = AudioConfig.fromDefaultMicrophoneInput();

      // Create recognizer
      const recognizer = new SpeechRecognizer(speechConfig, audioConfig);
      recognizerRef.current = recognizer;

      // Set up event handlers
      recognizer.recognizing = (s, e) => {
        if (e.result.text) {
          console.log("🎤 Azure Speech SDK (interim):", e.result.text);
          setInterimTranscript(e.result.text);
          setStatus(`Listening: "${e.result.text}"`);
        }
      };

      recognizer.recognized = (s, e) => {
        if (e.result.reason === ResultReason.RecognizedSpeech) {
          const text = e.result.text.trim();
          if (text) {
            console.log("✅ Azure Speech SDK (final):", text);
            setTranscript((prev) => {
              const combined = (prev ? prev + " " : "") + text;
              return combined.trim();
            });
            setInterimTranscript("");
            setStatus(`Got: "${text}"`);
          }
        } else if (e.result.reason === ResultReason.NoMatch) {
          console.log("⚠️ Azure Speech SDK: No speech could be recognized");
          setStatus("No speech detected");
        }
      };

      recognizer.canceled = (s, e) => {
        console.log("❌ Azure Speech SDK: Canceled -", e.errorDetails);
        if (e.reason === CancellationReason.Error) {
          const errorMsg = `Azure Speech error: ${e.errorDetails}`;
          console.error("❌", errorMsg);
          setError(errorMsg);
          setStatus("Error");
        } else if (e.reason === CancellationReason.EndOfStream) {
          console.log("🛑 Azure Speech SDK: End of stream");
        }
        setIsListening(false);
      };

      recognizer.sessionStopped = (s, e) => {
        console.log("🛑 Azure Speech SDK: Session stopped");
        setIsListening(false);
        setInterimTranscript("");

        // Send final transcript if we have one
        if (transcript && !hasSentRef.current && onTranscript) {
          const finalText = transcript.trim();
          if (finalText) {
            hasSentRef.current = true;
            console.log("✅ Azure Speech SDK: Sending transcript:", finalText);
            onTranscript(finalText);

            setTimeout(() => {
              setTranscript("");
              hasSentRef.current = false;
            }, 500);
          }
        }
      };

      // Start continuous recognition
      console.log("🎤 Azure Speech SDK: Starting continuous recognition...");
      recognizer.startContinuousRecognitionAsync(
        () => {
          console.log("✅ Azure Speech SDK: Started listening");
          setIsListening(true);
          setStatus("Listening...");
        },
        (err) => {
          console.error(
            "❌ Azure Speech SDK: Error starting recognition:",
            err
          );
          setError(`Failed to start: ${err}`);
          setStatus("Error");
          setIsListening(false);
        }
      );
    } catch (error) {
      console.error("❌ Azure Speech SDK: Error starting:", error);
      setError(
        error.message?.includes("permission") ||
          error.name === "NotAllowedError"
          ? "Microphone permission denied. Please allow microphone access."
          : `Failed to start: ${error.message || error}`
      );
      setStatus("Error");
      setIsListening(false);
    }
  };

  const stopListening = () => {
    try {
      setStatus("Stopping...");
      setIsListening(false);

      // Stop Azure Speech SDK recognizer
      if (recognizerRef.current) {
        console.log("🛑 Azure Speech SDK: Stopping recognition...");
        recognizerRef.current.stopContinuousRecognitionAsync(
          () => {
            console.log("✅ Azure Speech SDK: Stopped successfully");
          },
          (err) => {
            console.error("Error stopping recognizer:", err);
          }
        );
        recognizerRef.current.close();
        recognizerRef.current = null;
      }

      // Send final transcript if we have one
      if (transcript && !hasSentRef.current && onTranscript) {
        const finalText = transcript.trim();
        if (finalText) {
          hasSentRef.current = true;
          console.log("✅ Azure Speech SDK: Sending transcript:", finalText);
          onTranscript(finalText);

          setTimeout(() => {
            setTranscript("");
            hasSentRef.current = false;
          }, 500);
        }
      }

      setStatus("Ready");
    } catch (error) {
      console.error("❌ Azure Speech SDK: Error stopping:", error);
      setIsListening(false);
      setStatus("Ready");
    }
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  if (!isSupported) {
    return (
      <div className={`relative ${className}`}>
        <motion.button
          disabled
          className="p-3 rounded-xl bg-muted text-muted-foreground opacity-50 cursor-not-allowed"
          title={error || "Azure Speech Services not configured"}
        >
          <MicOff className="w-5 h-5" />
        </motion.button>
      </div>
    );
  }

  const currentTranscript = interimTranscript || transcript;

  return (
    <div className={`relative ${className}`}>
      <motion.button
        onClick={toggleListening}
        disabled={disabled}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.9 }}
        className={`
          relative p-3 rounded-xl transition-all duration-200
          ${
            isListening
              ? "bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/50 ring-2 ring-red-400 ring-offset-2"
              : "bg-muted hover:bg-muted/80 text-foreground hover:ring-2 hover:ring-primary/20"
          }
          disabled:opacity-40 disabled:cursor-not-allowed
        `}
        aria-label={
          isListening ? "Stop recording" : "Start voice input (Azure Speech)"
        }
        title={
          isListening
            ? "Stop recording (click to stop)"
            : "Start voice input using Azure Speech Services"
        }
      >
        {isListening ? (
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          >
            <Square className="w-5 h-5" />
          </motion.div>
        ) : (
          <Mic className="w-5 h-5" />
        )}

        {/* Active indicator dot */}
        {isListening && (
          <motion.div
            className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-background"
            animate={{ scale: [1, 1.3, 1], opacity: [1, 0.7, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          />
        )}

        {/* Pulse animation when listening */}
        <AnimatePresence>
          {isListening && (
            <motion.div
              className="absolute inset-0 rounded-xl bg-red-500"
              initial={{ scale: 1, opacity: 0.8 }}
              animate={{ scale: 1.4, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "easeOut",
              }}
            />
          )}
        </AnimatePresence>
      </motion.button>

      {/* Status indicator */}
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          className={`absolute -top-10 left-1/2 transform -translate-x-1/2 px-3 py-1.5 text-xs rounded-md whitespace-nowrap shadow-lg z-50 ${
            isListening
              ? "bg-red-500 text-white"
              : error
              ? "bg-orange-500 text-white"
              : "bg-blue-500 text-white"
          }`}
        >
          <div className="flex items-center gap-2">
            {isListening ? (
              <>
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 0.5, repeat: Infinity }}
                  className="w-2 h-2 bg-white rounded-full"
                />
                <span>🎤 Azure SDK: {status}</span>
              </>
            ) : (
              <span>🎤 Azure SDK: {status}</span>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Error message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-red-500 text-white rounded-lg shadow-lg max-w-xs text-xs z-50 whitespace-normal"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Transcript preview */}
      <AnimatePresence>
        {isListening && currentTranscript && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-4 py-2 bg-card border border-border rounded-lg shadow-lg max-w-xs text-sm z-50"
          >
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              <span className="text-muted-foreground text-xs">
                Azure Speech SDK...
              </span>
            </div>
            <p className="text-foreground">
              {interimTranscript && (
                <span className="text-muted-foreground italic">
                  {interimTranscript}
                </span>
              )}
              {transcript && !interimTranscript && (
                <span className="font-medium">{transcript}</span>
              )}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
