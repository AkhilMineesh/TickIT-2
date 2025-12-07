/**
 * Azure Speech Services Client
 * Provides speech-to-text functionality using Azure Speech Services
 */

let speechConfig = null;
let audioConfig = null;

/**
 * Initialize Azure Speech configuration
 */
export function initializeAzureSpeech() {
  if (typeof window === "undefined") {
    // Server-side rendering - return null
    return null;
  }

  const subscriptionKey = process.env.NEXT_PUBLIC_AZURE_SPEECH_KEY;
  const region = process.env.NEXT_PUBLIC_AZURE_SPEECH_REGION;
  const endpoint = process.env.NEXT_PUBLIC_AZURE_SPEECH_ENDPOINT;

  if (!subscriptionKey || (!region && !endpoint)) {
    console.warn("Azure Speech Services not configured");
    return null;
  }

  try {
    // Dynamic import of Azure Speech SDK (browser only)
    return {
      subscriptionKey,
      region,
      endpoint,
    };
  } catch (error) {
    console.error("Error initializing Azure Speech:", error);
    return null;
  }
}

/**
 * Check if Azure Speech is configured
 */
export function isAzureSpeechConfigured() {
  if (typeof window === "undefined") return false;

  const subscriptionKey = process.env.NEXT_PUBLIC_AZURE_SPEECH_KEY;
  const region = process.env.NEXT_PUBLIC_AZURE_SPEECH_REGION;
  const endpoint = process.env.NEXT_PUBLIC_AZURE_SPEECH_ENDPOINT;

  return !!(subscriptionKey && (region || endpoint));
}

/**
 * Get Azure Speech configuration
 */
export function getAzureSpeechConfig() {
  return initializeAzureSpeech();
}

