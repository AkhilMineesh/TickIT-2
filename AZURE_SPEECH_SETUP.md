# Azure Speech Services Setup Guide

This guide will help you integrate Azure Speech Services into the TickIT chatbot for voice input.

## Prerequisites

1. Azure Account with Speech Services resource
2. Azure Speech API Key
3. Azure Speech Region (or Endpoint)

## Step 1: Get Azure Speech Credentials

1. Go to [Azure Portal](https://portal.azure.com)
2. Create a new **Speech Services** resource (or use an existing one)
3. Navigate to **Keys and Endpoint** section
4. Copy:
   - **Key 1** or **Key 2** (your API key)
   - **Region** (e.g., `eastus`, `westus2`, `southeastasia`)
   - **Endpoint** (optional, if you have a custom endpoint)

## Step 2: Configure Environment Variables

Add the following variables to your `.env.local` file (create it if it doesn't exist):

```env
# Azure Speech Services Configuration
NEXT_PUBLIC_AZURE_SPEECH_KEY=your-azure-speech-api-key-here
NEXT_PUBLIC_AZURE_SPEECH_REGION=your-region-here

# Optional: If using a custom endpoint instead of region-based URL
# NEXT_PUBLIC_AZURE_SPEECH_ENDPOINT=https://your-resource.cognitiveservices.azure.com
```

### Example:

```env
NEXT_PUBLIC_AZURE_SPEECH_KEY=abcd1234efgh5678ijkl9012mnop3456
NEXT_PUBLIC_AZURE_SPEECH_REGION=eastus
```

## Step 3: Restart Your Development Server

After adding the environment variables:

```bash
# Stop your current server (Ctrl+C)
# Then restart:
npm run dev
```

## Step 4: Test Azure Speech

1. Open the chatbot in your browser
2. Click the microphone button (🎤)
3. Allow microphone permissions when prompted
4. Speak your message
5. Click the button again to stop recording
6. The transcribed text should appear in the input field and be sent automatically

## How It Works

- **If Azure Speech is configured**: The app uses `AzureVoiceInputButton` with Azure Speech Services
- **If Azure Speech is not configured**: The app falls back to `VoiceInputButtonAdvanced` using Web Speech API

## Supported Languages

The voice input automatically detects the user's language preference:

- **English**: `en-US`
- **Hindi**: `hi-IN`
- **Hinglish** (Hindi-English mix): `en-IN` or `hi-IN`

## Troubleshooting

### "Azure Speech Services not configured"

- Check that your `.env.local` file exists and has the correct variable names
- Make sure you've restarted your dev server after adding the variables
- Verify the variables start with `NEXT_PUBLIC_` (required for client-side access)

### "Microphone permission denied"

- Allow microphone access in your browser settings
- Refresh the page and try again

### "Azure Speech API error"

- Verify your API key is correct
- Check that your Azure Speech resource is active
- Ensure the region matches your resource region
- Check your Azure subscription has available credits

### "Failed to get Azure Speech token"

- Verify your API key is valid
- Check that your region is correct
- Ensure your Azure Speech resource hasn't been deleted or disabled

## Cost Considerations

Azure Speech Services charges per:

- **Audio processed**: ~$1 per 1,000 minutes of audio
- **Free tier**: 5 hours per month

Monitor your usage in the Azure Portal to avoid unexpected charges.

## Features

✅ **Better Accuracy**: Azure Speech Services provides more accurate transcription than Web Speech API

✅ **Multi-Language Support**: Supports English, Hindi, and Hinglish

✅ **Enterprise-Grade**: Reliable service with SLA guarantees

✅ **Automatic Fallback**: Falls back to Web Speech API if Azure is not configured

## Next Steps

Once Azure Speech is working, you can:

1. Customize language detection
2. Add more languages
3. Integrate with Azure Translator for additional language support
4. Use Azure Speech for text-to-speech responses (future enhancement)

