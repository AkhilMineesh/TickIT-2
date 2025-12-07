# Voice Input Integration Example

## Quick Integration into ChatInterface.jsx

### Option 1: Using Basic Web Speech API (No dependencies)

1. **Import the component:**

```jsx
import VoiceInputButton from "@/components/VoiceInputButton";
```

2. **Add to your input bar** (around line 1969 in ChatInterface.jsx):

```jsx
<div className="flex items-center gap-2 flex-shrink-0">
  {/* Voice Input Button */}
  <VoiceInputButton
    onTranscript={(text) => {
      setInput(text);
      // Optionally auto-send
      // setTimeout(() => handleSend(text), 100);
    }}
    disabled={isLoading}
  />

  {/* Existing Clear button */}
  <motion.button
    onClick={() => setInput("")}
    whileHover={{ scale: 1.05 }}
    whileTap={{ scale: 0.95 }}
    className="hidden sm:inline-flex px-4 py-2 text-sm font-medium rounded-xl transition-colors text-muted-foreground hover:text-foreground hover:bg-muted"
  >
    Clear
  </motion.button>

  {/* Existing Send button */}
  <motion.button
    onClick={handleSend}
    // ... rest of your code
  >
```

---

### Option 2: Using react-speech-recognition (Recommended for production)

1. **Install the package:**

```bash
npm install react-speech-recognition
```

2. **Create a Speech Provider wrapper** (`src/app/chat/layout.js` or wrap your app):

```jsx
"use client";

import { useEffect } from "react";
import SpeechRecognition from "react-speech-recognition";

export default function ChatLayout({ children }) {
  useEffect(() => {
    // Initialize speech recognition
    if (
      typeof window !== "undefined" &&
      SpeechRecognition.browserSupportsSpeechRecognition()
    ) {
      // Browser supports it, ready to use
    }
  }, []);

  return <>{children}</>;
}
```

3. **Import and use the advanced component:**

```jsx
import VoiceInputButtonAdvanced from "@/components/VoiceInputButtonAdvanced";
```

4. **Add to your input bar:**

```jsx
<div className="flex items-center gap-2 flex-shrink-0">
  <VoiceInputButtonAdvanced
    onTranscript={(text) => {
      setInput(text);
      textareaRef.current?.focus();
    }}
    disabled={isLoading}
    language="en-US"
    continuous={true}
  />

  {/* Rest of your buttons */}
</div>
```

---

## Complete Integration Example

Here's how it would look in your ChatInterface component:

```jsx
// At the top with other imports
import VoiceInputButton from "@/components/VoiceInputButton";
// OR
import VoiceInputButtonAdvanced from "@/components/VoiceInputButtonAdvanced";

// In your component, add state for auto-send (optional)
const [autoSendAfterVoice, setAutoSendAfterVoice] = useState(false);

// In your input bar section (around line 1969):
<div className="flex items-center gap-2 flex-shrink-0">
  {/* Voice Input Button */}
  <VoiceInputButton
    onTranscript={(transcript) => {
      setInput(transcript);
      // Auto-focus the textarea
      textareaRef.current?.focus();
      // Optional: Auto-send after voice input
      if (autoSendAfterVoice && transcript.trim()) {
        setTimeout(() => {
          handleSend(transcript);
        }, 300);
      }
    }}
    disabled={isLoading}
  />

  {/* Rest of your existing buttons */}
  <motion.button
    onClick={() => setInput("")}
    // ... existing code
  >
    Clear
  </motion.button>

  <motion.button
    onClick={handleSend}
    // ... existing code
  >
    Send
  </motion.button>
</div>;
```

---

## Enhanced Features You Can Add

### 1. Auto-send after voice input

```jsx
<VoiceInputButton
  onTranscript={(text) => {
    setInput(text);
    // Wait a moment, then auto-send
    setTimeout(() => {
      if (text.trim()) {
        handleSend(text);
      }
    }, 500);
  }}
/>
```

### 2. Visual feedback in chat

Add a message when voice input starts:

```jsx
const handleVoiceStart = () => {
  setMessages((prev) => [
    ...prev,
    {
      role: "system",
      content: "🎤 Listening...",
      timestamp: new Date(),
    },
  ]);
};
```

### 3. Language selection

```jsx
const [selectedLanguage, setSelectedLanguage] = useState("en-US");

<VoiceInputButtonAdvanced
  language={selectedLanguage}
  // ... other props
/>;
```

### 4. Keyboard shortcut

```jsx
useEffect(() => {
  const handleKeyPress = (e) => {
    // Press and hold Space to start voice input
    if (e.code === "Space" && e.ctrlKey && !isLoading) {
      // Trigger voice input
    }
  };

  window.addEventListener("keydown", handleKeyPress);
  return () => window.removeEventListener("keydown", handleKeyPress);
}, [isLoading]);
```

---

## Testing Checklist

- [ ] Test on Chrome/Edge
- [ ] Test on Safari (iOS)
- [ ] Test microphone permissions
- [ ] Test error handling (no mic, denied permission)
- [ ] Test on mobile devices
- [ ] Test with background noise
- [ ] Test interruption handling
- [ ] Test multiple languages (if applicable)

---

## Troubleshooting

### Issue: "Speech recognition not supported"

- **Solution**: Browser doesn't support Web Speech API. Use Deepgram or another API-based solution.

### Issue: Microphone permission denied

- **Solution**: Guide users to browser settings to enable microphone access.

### Issue: Poor accuracy

- **Solution**:
  1. Ensure HTTPS in production
  2. Check microphone quality
  3. Consider upgrading to Deepgram API

### Issue: Not working on mobile

- **Solution**: iOS Safari 14.5+ supports it. For better mobile support, consider API-based solution.

---

## Next Steps

1. Choose your implementation (basic or advanced)
2. Integrate into ChatInterface
3. Test thoroughly
4. Collect user feedback
5. Consider adding voice output (text-to-speech) for responses








