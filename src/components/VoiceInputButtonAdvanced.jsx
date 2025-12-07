"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, MicOff, Square, AlertCircle } from "lucide-react";

/**
 * Advanced Voice Input Button using react-speech-recognition with fallback to Web Speech API
 *
 * Features:
 * - Better browser compatibility handling
 * - More reliable transcription
 * - Better error handling
 * - Configurable language support
 * - Falls back to native Web Speech API if react-speech-recognition fails
 */
export default function VoiceInputButtonAdvanced({
  onTranscript,
  disabled = false,
  className = "",
  language = "en-US",
  continuous = true,
}) {
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState(null);
  const [isSupported, setIsSupported] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [wasClicked, setWasClicked] = useState(false);
  const [status, setStatus] = useState("Ready");
  const [debugInfo, setDebugInfo] = useState(null);
  const recognitionRef = useRef(null);
  const speechRecognitionModuleRef = useRef(null);
  const hasSentRef = useRef(false); // Prevent duplicate sends
  const startTimeoutRef = useRef(null); // Track start timeout

  // Initialize speech recognition - use native Web Speech API (more reliable)
  useEffect(() => {
    let recognition = null;

    const initSpeechRecognition = () => {
      try {
        // Use native Web Speech API (more reliable than react-speech-recognition for our use case)
        const NativeSpeechRecognition =
          window.SpeechRecognition || window.webkitSpeechRecognition;

        if (NativeSpeechRecognition) {
          recognition = new NativeSpeechRecognition();
          recognition.continuous = continuous;
          recognition.interimResults = true;
          recognition.lang = language;

          recognition.onstart = () => {
            console.log("🎤 Voice: Started listening");
            setStatus("Listening...");
            setDebugInfo((prev) => ({
              ...prev,
              status: "listening",
              started: new Date().toISOString(),
            }));
            setIsListening(true);
            setTranscript("");
            setInterimTranscript("");
            setFinalTranscript("");
            setError(null);
            // Clear any start timeout
            if (startTimeoutRef.current) {
              clearTimeout(startTimeoutRef.current);
              startTimeoutRef.current = null;
            }
          };

          recognition.onresult = (event) => {
            let interim = "";
            let final = "";

            for (let i = event.resultIndex; i < event.results.length; i++) {
              const transcript = event.results[i][0].transcript;
              if (event.results[i].isFinal) {
                final += transcript + " ";
              } else {
                interim += transcript;
              }
            }

            if (interim) {
              console.log("🎤 Voice: Interim transcript:", interim);
              setStatus(`Listening: "${interim}"`);
            }
            if (final) {
              console.log("🎤 Voice: Final transcript:", final);
              setStatus(`Got: "${final.trim()}"`);
            }

            setInterimTranscript(interim);
            if (final) {
              const newFinal = final.trim();
              setFinalTranscript((prev) => {
                const combined = (prev + " " + newFinal).trim();
                console.log("🎤 Voice: Combined transcript:", combined);
                return combined;
              });
            }
          };

          recognition.onerror = (event) => {
            console.error("❌ Voice: Speech recognition error:", event.error);
            setStatus(`Error: ${event.error}`);
            setDebugInfo((prev) => ({
              ...prev,
              error: event.error,
              errorTime: new Date().toISOString(),
            }));
            setIsListening(false);
            setWasClicked(false);
            // Clear any start timeout
            if (startTimeoutRef.current) {
              clearTimeout(startTimeoutRef.current);
              startTimeoutRef.current = null;
            }
            if (event.error === "not-allowed") {
              setError(
                "Microphone permission denied. Please allow microphone access in your browser settings."
              );
            } else if (event.error === "no-speech") {
              setError("No speech detected. Please try speaking again.");
            } else if (event.error === "aborted") {
              setError("Speech recognition was aborted. Please try again.");
            } else if (event.error === "audio-capture") {
              setError(
                "No microphone found. Please check your microphone connection."
              );
            } else if (event.error === "network") {
              setError("Network error. Please check your internet connection.");
            } else {
              setError("Speech recognition error: " + event.error);
            }
          };

          recognition.onend = () => {
            console.log("🛑 Voice: Stopped listening");
            setIsListening(false);
            setWasClicked(false);
            // The useEffect will handle sending the transcript when isListening becomes false
            console.log(
              "🛑 Voice: Waiting for useEffect to process final transcript"
            );
          };

          recognitionRef.current = recognition;
          const moduleData = {
            recognition,
            type: "native",
          };
          speechRecognitionModuleRef.current = moduleData;
          console.log("✅ Voice: Using native Web Speech API");
          console.log("✅ Voice: Module stored:", {
            type: moduleData.type,
            hasRecognition: !!moduleData.recognition,
            recognitionType: typeof moduleData.recognition,
          });
          setStatus("Ready (Web Speech API)");
          setDebugInfo({ type: "native", status: "ready" });
          setIsSupported(true);
        } else {
          console.error("❌ Voice: No speech recognition support available");
          setStatus("Not Supported");
          setDebugInfo({ type: "none", status: "not_supported" });
          setIsSupported(false);
        }
      } catch (err) {
        console.error("Error initializing speech recognition:", err);
        setIsSupported(false);
      }
    };

    initSpeechRecognition();

    return () => {
      if (recognition) {
        try {
          recognition.stop();
        } catch (e) {
          // Ignore errors on cleanup
        }
      }
    };
  }, [language, continuous]);

  // Update final transcript callback - this is the single source of truth for sending
  useEffect(() => {
    if (
      finalTranscript &&
      !isListening &&
      onTranscript &&
      !hasSentRef.current
    ) {
      const final = finalTranscript.trim();
      if (final) {
        console.log(
          "✅ Voice: Final transcript ready, calling onTranscript:",
          final
        );
        console.log("✅ Voice: Transcript length:", final.length);
        console.log(
          "✅ Voice: onTranscript function exists:",
          typeof onTranscript === "function"
        );
        setStatus(`Sending: "${final}"`);

        // Mark as sent to prevent duplicates
        hasSentRef.current = true;

        // Call onTranscript to send the message
        try {
          onTranscript(final);
          console.log("✅ Voice: onTranscript called successfully");
        } catch (error) {
          console.error("❌ Voice: Error calling onTranscript:", error);
          setError("Failed to send message: " + error.message);
          hasSentRef.current = false; // Reset so user can try again
        }

        // Clear transcripts after sending
        setFinalTranscript("");
        setInterimTranscript("");
        setTranscript("");

        // Reset status and sent flag after a delay
        setTimeout(() => {
          setStatus("Ready");
          hasSentRef.current = false;
        }, 2000);
      } else {
        console.warn("⚠️ Voice: Final transcript is empty after trim");
      }
    }
  }, [finalTranscript, isListening, onTranscript]);

  // Clear click feedback after a delay if not listening
  useEffect(() => {
    if (wasClicked && !isListening) {
      const timer = setTimeout(() => {
        setWasClicked(false);
      }, 500); // Clear after 500ms
      return () => clearTimeout(timer);
    }
  }, [wasClicked, isListening]);

  const startListening = () => {
    try {
      // Don't start if already listening
      if (isListening) {
        console.log("⚠️ Voice: Already listening, ignoring start request");
        return;
      }

      console.log("🖱️ Voice: Button clicked - starting...");
      setError(null);
      setTranscript("");
      setInterimTranscript("");
      setFinalTranscript("");
      setWasClicked(true);
      setStatus("Starting...");
      hasSentRef.current = false; // Reset sent flag when starting

      const module = speechRecognitionModuleRef.current;
      const recognition = recognitionRef.current;

      console.log("🎤 Voice: Checking available recognition sources:", {
        hasModule: !!module,
        moduleType: module?.type,
        hasModuleRecognition: !!module?.recognition,
        hasRecognitionRef: !!recognition,
        isSupported: isSupported,
      });

      // Clear any existing timeout
      if (startTimeoutRef.current) {
        clearTimeout(startTimeoutRef.current);
      }

      // Add timeout to detect if recognition doesn't start
      // Use a longer timeout to account for permission prompts
      startTimeoutRef.current = setTimeout(() => {
        // Check if we're still not listening after timeout
        setIsListening((current) => {
          if (!current) {
            console.error(
              "❌ Voice: Recognition didn't start within 5 seconds"
            );
            setError(
              "Speech recognition didn't start. Please check microphone permissions and try again."
            );
            setStatus("Error: Timeout - Check microphone");
            setWasClicked(false);
            // Try to stop any recognition that might be stuck
            try {
              const module = speechRecognitionModuleRef.current;
              const recognitionToStop =
                module && module.type === "native" && module.recognition
                  ? module.recognition
                  : recognitionRef.current;
              if (recognitionToStop) {
                recognitionToStop.stop();
              }
            } catch (e) {
              // Ignore errors
            }
            return false;
          }
          return current;
        });
        startTimeoutRef.current = null;
      }, 5000); // Increased to 5 seconds for permission prompts

      // Determine which recognition to use - prefer module, fallback to recognitionRef
      let recognitionToUse = null;
      if (module && module.type === "native" && module.recognition) {
        recognitionToUse = module.recognition;
        console.log("🎤 Voice: Using recognition from module");
      } else if (recognition) {
        recognitionToUse = recognition;
        console.log("🎤 Voice: Using recognition from recognitionRef");
      } else {
        console.error("❌ Voice: No recognition available");
        if (startTimeoutRef.current) {
          clearTimeout(startTimeoutRef.current);
          startTimeoutRef.current = null;
        }
        setError(
          "Speech recognition not initialized. Please refresh the page."
        );
        setStatus("Error: Not initialized");
        setWasClicked(false);
        return;
      }

      if (recognitionToUse) {
        // Use native Web Speech API
        console.log("🎤 Voice: Using native recognition.start()");
        try {
          // Check microphone permission first
          navigator.mediaDevices
            .getUserMedia({ audio: true })
            .then(() => {
              console.log(
                "✅ Voice: Microphone permission granted, starting recognition..."
              );
              // Don't clear timeout here - let onstart handler clear it
              // This ensures we only clear timeout when recognition actually starts
              try {
                recognitionToUse.start();
              } catch (startErr) {
                // If start fails, clear timeout and show error
                if (startTimeoutRef.current) {
                  clearTimeout(startTimeoutRef.current);
                  startTimeoutRef.current = null;
                }
                console.error(
                  "❌ Voice: Error starting recognition:",
                  startErr
                );
                setError(
                  "Failed to start speech recognition. Please try again."
                );
                setStatus("Error: Start failed");
                setWasClicked(false);
                setIsListening(false);
              }
            })
            .catch((permErr) => {
              if (startTimeoutRef.current) {
                clearTimeout(startTimeoutRef.current);
                startTimeoutRef.current = null;
              }
              console.error("❌ Voice: Microphone permission denied:", permErr);
              setError(
                "Microphone permission denied. Please allow microphone access in your browser settings and refresh the page."
              );
              setStatus("Error: Permission denied");
              setWasClicked(false);
              setIsListening(false);
            });
        } catch (err) {
          if (startTimeoutRef.current) {
            clearTimeout(startTimeoutRef.current);
            startTimeoutRef.current = null;
          }
          console.error("❌ Voice: Error calling recognition.start():", err);
          // If getUserMedia is not available, try starting anyway
          if (
            err.name === "TypeError" &&
            err.message.includes("getUserMedia")
          ) {
            console.log(
              "⚠️ Voice: getUserMedia not available, trying direct start"
            );
            try {
              recognitionToUse.start();
            } catch (startErr) {
              console.error("❌ Voice: Error starting recognition:", startErr);
              throw startErr;
            }
          } else {
            throw err;
          }
        }
      }
    } catch (err) {
      console.error("❌ Voice: Error starting speech recognition:", err);
      setError(
        `Failed to start voice input: ${err.message}. Please check microphone permissions.`
      );
      setStatus(`Error: ${err.message}`);
      setWasClicked(false);
      setIsListening(false);
    }
  };

  const stopListening = () => {
    try {
      console.log("🛑 Voice: Stopping...");
      setStatus("Stopping...");
      const module = speechRecognitionModuleRef.current;
      const recognitionToStop =
        module && module.type === "native" && module.recognition
          ? module.recognition
          : recognitionRef.current;

      if (recognitionToStop) {
        recognitionToStop.stop();
      }
      setWasClicked(false);
    } catch (err) {
      console.error("❌ Voice: Error stopping speech recognition:", err);
      setWasClicked(false);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // Check browser support
  if (!isSupported) {
    return (
      <div className={`relative ${className}`}>
        <motion.button
          disabled
          className="p-3 rounded-xl bg-muted text-muted-foreground opacity-50 cursor-not-allowed"
          title="Speech recognition not supported in this browser"
        >
          <MicOff className="w-5 h-5" />
        </motion.button>
      </div>
    );
  }

  // Get current transcript (interim or final)
  const currentTranscript = interimTranscript || finalTranscript || transcript;

  return (
    <div className={`relative ${className}`}>
      <motion.button
        onClick={toggleListening}
        disabled={disabled}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.9 }}
        animate={{
          scale: wasClicked && !isListening ? [1, 1.2, 1] : 1,
        }}
        transition={{
          duration: 0.3,
        }}
        className={`
          relative p-3 rounded-xl transition-all duration-200
          ${
            isListening
              ? "bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/50 ring-2 ring-red-400 ring-offset-2"
              : wasClicked
              ? "bg-blue-500 hover:bg-blue-600 text-white shadow-lg shadow-blue-500/50"
              : "bg-muted hover:bg-muted/80 text-foreground hover:ring-2 hover:ring-primary/20"
          }
          disabled:opacity-40 disabled:cursor-not-allowed
        `}
        aria-label={isListening ? "Stop recording" : "Start voice input"}
        title={
          isListening
            ? "Stop recording (click to stop)"
            : "Start voice input (click to start)"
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

        {/* Click feedback flash */}
        <AnimatePresence>
          {wasClicked && !isListening && (
            <motion.div
              className="absolute inset-0 rounded-xl bg-blue-400"
              initial={{ opacity: 0.6 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
            />
          )}
        </AnimatePresence>
      </motion.button>

      {/* Status indicator - Always visible for debugging */}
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
                <span>🎤 {status}</span>
              </>
            ) : (
              <span>🎤 {status}</span>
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
            className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-red-500 text-white rounded-lg shadow-lg max-w-xs text-xs z-50 whitespace-nowrap"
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
                Listening...
              </span>
            </div>
            <p className="text-foreground">
              {interimTranscript && (
                <span className="text-muted-foreground italic">
                  {interimTranscript}
                </span>
              )}
              {finalTranscript && (
                <span className="font-medium">{finalTranscript}</span>
              )}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
