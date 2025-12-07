# Azure Speech SDK Implementation - Error Summary

This document summarizes all the errors encountered and resolved during the Azure Speech SDK integration.

## 1. Initial REST API Approach Errors

### Error 1: TypeError: fetch failed (CORS Issue)

**Error Message:**

```
TypeError: fetch failed
at recognizeWithAzure (AzureVoiceInputButton.jsx:258:30)
```

**Cause:** Attempting to call Azure Speech REST API directly from the browser, which violates CORS (Cross-Origin Resource Sharing) policies.

**Solution:** Created a Next.js API proxy route (`/api/azure-speech`) to handle requests server-side and avoid CORS restrictions.

---

### Error 2: Azure Speech API 500 Error

**Error Message:**

```
❌ Azure Speech API error: 500 {}
```

**Cause:**

- Empty error details from Azure API
- Malformed request or unsupported audio format (WebM vs WAV/PCM)

**Solution:**

- Improved error logging to capture full error text
- Added specific error messages for different status codes
- Identified that WebM format is not fully supported by REST API

---

### Error 3: Empty Recognition Results

**Error Message:**

```
RecognitionStatus: 'Success'
DisplayText: ''
Text: undefined
NBest[0]: { Confidence: 0, Lexical: "", ITN: "", ... }
```

**Cause:**

- Azure accepted the request but couldn't recognize speech
- WebM audio format not properly decoded by Azure Speech REST API
- REST API conversation/dictation endpoints require WAV/PCM format (16kHz, 16-bit, mono)

**Attempted Solutions:**

- Switched from `conversation` to `dictation` endpoint
- Added logic to extract text from `NBest[0]` fields (Display, Text, Lexical, ITN, MaskedITN)
- Attempted to reconstruct text from Words array

**Final Solution:** Moved to Azure Speech SDK which handles format conversion automatically.

---

## 2. Migration to Azure Speech SDK

### Error 4: Module Not Found

**Error Message:**

```
npm error 404 Not Found - GET https://registry.npmjs.org/@microsoft%2fcognitiveservices-speech-sdk
```

**Cause:** Incorrect package name. Used `@microsoft/cognitiveservices-speech-sdk` instead of `microsoft-cognitiveservices-speech-sdk`.

**Solution:** Installed correct package: `microsoft-cognitiveservices-speech-sdk` (without `@microsoft/` scope).

---

### Error 5: ReferenceError with Old Cached Code

**Error Message:**

```
❌ Azure Speech API error: 404 {}
at recognizeWithAzure (AzureVoiceInputButton.jsx:190:25)
```

**Cause:** Next.js was serving cached code from `.next` folder that still referenced the old REST API implementation (`recognizeWithAzure` function).

**Solution:**

- Cleared `.next` cache folder
- Updated `next.config.mjs` with webpack configuration for SDK
- Restarted development server

---

### Error 6: WebSocket Connection Error (StatusCode 1006)

**Error Message:**

```
Azure Speech error: Unable to contact server. StatusCode: 1006, undefined Reason: undefined
```

**Cause:**

- Browser-based Azure Speech SDK requires **token-based authentication** instead of direct subscription key
- The SDK uses WebSocket connections which need proper authentication tokens
- Using `SpeechConfig.fromSubscription()` doesn't work in browser environment

**Solution:**

- Created `/api/azure-speech-token` endpoint to fetch authentication tokens
- Implemented token caching (9-minute cache, tokens expire after ~10 minutes)
- Changed from `SpeechConfig.fromSubscription()` to `SpeechConfig.fromAuthorizationToken()`
- Updated `startListening()` to fetch token before initializing recognizer

---

### Error 7: ENOTFOUND Error (Malformed URL)

**Error Message:**

```
TypeError: fetch failed
[cause]: [Error: getaddrinfo ENOTFOUND https] {
  errno: -3008,
  code: 'ENOTFOUND',
  syscall: 'getaddrinfo',
  hostname: 'https'
}
```

**Cause:**

- Region environment variable contained `https://` prefix or full endpoint URL
- Token endpoint URL became malformed: `https://https://eastus.api.cognitive.microsoft.com/...`

**Solution:**

- Added region cleaning logic in `/api/azure-speech-token/route.js`:
  - Remove `https://` prefix if present
  - Remove `.api.cognitive.microsoft.com` suffix if present
  - Remove `.stt.speech.microsoft.com` suffix if present
- Ensures only clean region name (e.g., `eastus`) is used in URL construction

---

## 3. Side Errors (Unrelated but Fixed)

### Error 8: ReferenceError: deletingChatId is not defined

**Error Message:**

```
ReferenceError: deletingChatId is not defined
at ChatInterface (ChatInterface.jsx:2271:25)
```

**Cause:** Missing state variable declaration in `ChatInterface.jsx`.

**Solution:** Added missing state variables:

```javascript
const [deletingChatId, setDeletingChatId] = useState(null);
const [isDeletingAll, setIsDeletingAll] = useState(false);
const [isClearingHistory, setIsClearingHistory] = useState(false);
const [confirmDeleteChatId, setConfirmDeleteChatId] = useState(null);
```

---

### Error 9: ReferenceError: ImageIcon is not defined

**Error Message:**

```
ReferenceError: ImageIcon is not defined
at ChatInterface (ChatInterface.jsx:2607:22)
```

**Cause:** Missing import from `lucide-react`.

**Solution:** Added to imports:

```javascript
import { ImageIcon, Loader2 } from "lucide-react";
```

---

## 4. Configuration Errors

### Error 10: Environment Variables Issues

**Common Issues:**

- Region variable containing full URL instead of region name
- Missing `NEXT_PUBLIC_` prefix for client-side environment variables
- Incorrect endpoint format

**Best Practices Applied:**

- Use only region name (e.g., `eastus`) in `NEXT_PUBLIC_AZURE_SPEECH_REGION`
- Don't include `https://` or domain suffixes
- Region cleaning logic handles various input formats gracefully

---

## Summary of Solutions

1. **CORS Issues** → Server-side API proxy routes
2. **Audio Format Issues** → Migrated to Azure Speech SDK (handles conversion automatically)
3. **Authentication Issues** → Token-based authentication for browser SDK
4. **URL Construction Issues** → Region cleaning and validation
5. **Caching Issues** → Clear `.next` folder and restart server
6. **Missing Dependencies** → Correct package name and imports

---

## Final Working Implementation

### Architecture:

```
Browser → AzureVoiceInputButton.jsx
  ↓
/api/azure-speech-token (Next.js API)
  ↓
Azure Speech Services (Token Endpoint)
  ↓
Token returned to browser
  ↓
Azure Speech SDK initializes with token
  ↓
WebSocket connection established
  ↓
Real-time speech recognition
```

### Key Features:

- ✅ Token-based authentication (required for browser)
- ✅ Automatic audio format conversion (SDK handles WebM → WAV)
- ✅ Token caching (9-minute cache, auto-refresh)
- ✅ Region cleaning and validation
- ✅ Proper error handling and logging
- ✅ WebSocket-based real-time recognition

---

## Testing Checklist

- [x] SDK loads successfully
- [x] Token generation works
- [x] Token caching works
- [x] Recognizer initializes
- [x] Microphone access granted
- [x] Speech recognition works
- [x] Transcript sent to chatbot
- [x] Error handling works
- [x] Region cleaning works
- [x] WebSocket connection stable

---

## Environment Variables Required

```env
NEXT_PUBLIC_AZURE_SPEECH_KEY=your_subscription_key_here
NEXT_PUBLIC_AZURE_SPEECH_REGION=eastus  # Just the region name, not full URL
# Optional:
# NEXT_PUBLIC_AZURE_SPEECH_ENDPOINT=https://your-custom-endpoint.com
```

---

## References

- Azure Speech SDK Documentation: https://docs.microsoft.com/azure/cognitive-services/speech-service/
- Token Authentication: https://docs.microsoft.com/azure/cognitive-services/speech-service/how-to-use-token-authentication
- Browser Support: https://docs.microsoft.com/azure/cognitive-services/speech-service/speech-sdk?tabs=browser

