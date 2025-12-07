# Azure Translator Service Setup

This guide explains how to set up and use Azure Translator Service in the TickIT application.

## Prerequisites

1. Azure account with Translator Service subscription
2. Translator Service key and endpoint/region

## Configuration

Add the following environment variables to your `.env` file (or `.env.local` if you prefer):

```env
# Azure Translator Service Configuration
TRANSLATE_KEY=your_translator_subscription_key_here
TRANSLATE_ENDPOINT=https://your-custom-endpoint.cognitiveservices.azure.com
```

**Note:** Next.js automatically loads `.env`, `.env.local`, `.env.development`, and `.env.production` files, so you can use whichever you prefer.

### Option 1: Using Custom Endpoint (Recommended)

```env
TRANSLATE_KEY=your_key_here
TRANSLATE_ENDPOINT=https://your-custom-endpoint.cognitiveservices.azure.com
```

### Option 2: Using Region (Alternative)

If you prefer to use region instead of endpoint:

```env
TRANSLATE_KEY=your_key_here
NEXT_PUBLIC_AZURE_TRANSLATOR_REGION=eastus
```

**Note:** Use only the region name (e.g., `eastus`), not the full URL.

## Available Methods

### 1. Translate Single Text

```javascript
import { azureTranslator } from "@/services/azure-translator.service";

// Translate English to Hindi
const result = await azureTranslator.translate(
  "Hello, how can I help you?",
  "hi" // target language
);

console.log(result.translatedText); // "नमस्ते, मैं आपकी कैसे मदद कर सकता हूं?"
```

### 2. Translate with Source Language

```javascript
const result = await azureTranslator.translate(
  "Bonjour",
  "en", // target: English
  "fr" // source: French
);
```

### 3. Auto-detect Language

```javascript
// If sourceLanguage is not provided, Azure will auto-detect
const result = await azureTranslator.translate(
  "Hola, ¿cómo estás?",
  "en" // target: English
);
console.log(result.detectedLanguage); // "es" (Spanish)
```

### 4. Translate to Multiple Languages

```javascript
const translations = await azureTranslator.translateToMultiple(
  "Hello, world!",
  ["hi", "fr", "es", "de"] // target languages
);

console.log(translations);
// {
//   hi: "नमस्ते, दुनिया!",
//   fr: "Bonjour le monde!",
//   es: "¡Hola mundo!",
//   de: "Hallo Welt!"
// }
```

### 5. Detect Language

```javascript
const detection = await azureTranslator.detectLanguage("Bonjour le monde!");
console.log(detection.language); // "fr"
console.log(detection.score); // 0.99 (confidence score)
```

### 6. Batch Translation

```javascript
const texts = ["Hello", "How are you?", "Thank you"];

const results = await azureTranslator.translateBatch(
  texts,
  "hi" // target language
);

results.forEach((result, index) => {
  console.log(`${texts[index]} → ${result.translatedText}`);
});
```

## API Endpoints

### POST /api/translate

Translate a single text.

**Request:**

```json
{
  "text": "Hello, how can I help you?",
  "targetLanguage": "hi",
  "sourceLanguage": "en" // optional
}
```

**Response:**

```json
{
  "success": true,
  "translatedText": "नमस्ते, मैं आपकी कैसे मदद कर सकता हूं?",
  "detectedLanguage": "en",
  "originalText": "Hello, how can I help you?",
  "targetLanguage": "hi",
  "confidence": 1.0
}
```

### PUT /api/translate/batch

Translate multiple texts.

**Request:**

```json
{
  "texts": ["Hello", "How are you?", "Thank you"],
  "targetLanguage": "hi",
  "sourceLanguage": "en" // optional
}
```

**Response:**

```json
{
  "success": true,
  "results": [
    {
      "originalText": "Hello",
      "translatedText": "नमस्ते",
      "detectedLanguage": "en",
      "targetLanguage": "hi"
    }
    // ... more results
  ]
}
```

### PATCH /api/translate/detect

Detect the language of text.

**Request:**

```json
{
  "text": "Bonjour le monde!"
}
```

**Response:**

```json
{
  "success": true,
  "language": "fr",
  "score": 0.99
}
```

## Supported Language Codes

Common language codes:

- `en` - English
- `hi` - Hindi
- `fr` - French
- `es` - Spanish
- `de` - German
- `zh` - Chinese (Simplified)
- `ja` - Japanese
- `ar` - Arabic
- `ru` - Russian
- `pt` - Portuguese
- `it` - Italian
- `ko` - Korean

For a complete list, refer to [Azure Translator supported languages](https://docs.microsoft.com/azure/cognitive-services/translator/language-support).

## Integration Examples

### In Chat Interface (Dynamic Translation)

```javascript
// Translate chatbot responses
const response = await azureTranslator.translate(
  "Your ticket has been created successfully.",
  userLanguage // e.g., "hi" for Hindi
);
```

### In Translation Service (Fallback)

```javascript
// Use Azure Translator as fallback if database translation is missing
import { getTranslation } from "@/lib/translationService";
import { azureTranslator } from "@/services/azure-translator.service";

async function getTranslationWithFallback(key, language) {
  // Try database first
  const dbTranslation = await getTranslation(language, key);
  if (dbTranslation && dbTranslation !== key) {
    return dbTranslation;
  }

  // Fallback to Azure Translator
  if (azureTranslator.isConfigured()) {
    const result = await azureTranslator.translate(key, language, "en");
    return result.translatedText;
  }

  return key; // Fallback to original
}
```

## Error Handling

The service handles errors gracefully:

- Returns original text if translation fails (non-critical)
- Logs errors for debugging
- Throws errors for critical issues

## Testing

Test the service:

```javascript
import { azureTranslator } from "@/services/azure-translator.service";

// Check if configured
if (azureTranslator.isConfigured()) {
  const result = await azureTranslator.translate("Hello", "hi");
  console.log(result.translatedText);
} else {
  console.log("Azure Translator not configured");
}
```

## Troubleshooting

### Error: "Azure Translator is not configured"

- Check that environment variables are set correctly in your `.env` file
- For server-side usage, you can use `TRANSLATE_KEY` and `TRANSLATE_ENDPOINT`
- For client-side usage, use `NEXT_PUBLIC_` prefix (though translation happens server-side in this implementation)
- Restart your development server after adding environment variables

### Error: "401 Unauthorized"

- Verify your subscription key is correct
- Check that your subscription is active
- Ensure the key has Translator Service permissions

### Error: "404 Not Found"

- Verify your endpoint URL is correct
- Check that the region matches your subscription
- Ensure the endpoint doesn't include `/translate` path

## Next Steps

- Integrate with chatbot for real-time translations
- Add translation caching to reduce API calls
- Implement fallback to database translations
- Add support for more language pairs
