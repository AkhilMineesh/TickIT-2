/**
 * Azure Translator Service
 * Provides text translation using Azure Translator API
 *
 * Supports:
 * - Single text translation
 * - Batch translation
 * - Language detection
 * - Multiple target languages
 */

import "dotenv/config";

class AzureTranslatorService {
  constructor() {
    // Support multiple naming conventions (user's preference: TRANSLATE_KEY, TRANSLATE_ENDPOINT)
    this.subscriptionKey =
      process.env.TRANSLATE_KEY ||
      process.env.NEXT_PUBLIC_AZURE_TRANSLATOR_KEY ||
      process.env.AZURE_TRANSLATOR_KEY;
    this.region =
      process.env.NEXT_PUBLIC_AZURE_TRANSLATOR_REGION ||
      process.env.AZURE_TRANSLATOR_REGION;
    this.endpoint =
      process.env.TRANSLATE_ENDPOINT ||
      process.env.NEXT_PUBLIC_AZURE_TRANSLATOR_ENDPOINT ||
      process.env.AZURE_TRANSLATOR_ENDPOINT;

    // Build base URL
    if (this.endpoint) {
      // Clean endpoint - remove trailing slash
      let cleanEndpoint = this.endpoint.trim().replace(/\/$/, "");
      // Remove https:// if present (we'll add it)
      cleanEndpoint = cleanEndpoint.replace(/^https?:\/\//, "");
      this.baseUrl = `https://${cleanEndpoint}`;
    } else if (this.region) {
      // Clean region
      let cleanRegion = this.region.trim();
      cleanRegion = cleanRegion.replace(/^https?:\/\//, "");
      cleanRegion = cleanRegion.replace(
        /\.api\.cognitive\.microsoft\.com.*$/,
        ""
      );
      this.baseUrl = `https://api.cognitive.microsofttranslator.com`;
      // Store region for authentication
      this.region = cleanRegion;
    } else {
      this.baseUrl = null;
    }
  }

  /**
   * Check if Azure Translator is configured
   */
  isConfigured() {
    return !!(this.subscriptionKey && (this.region || this.endpoint));
  }

  /**
   * Translate text from source language to target language
   * @param {string} text - Text to translate
   * @param {string} targetLanguage - Target language code (e.g., 'hi', 'en', 'fr')
   * @param {string} sourceLanguage - Source language code (optional, auto-detect if not provided)
   * @returns {Promise<Object>} Translation result with translatedText, detectedLanguage, etc.
   */
  async translate(text, targetLanguage, sourceLanguage = null) {
    if (!this.isConfigured()) {
      throw new Error(
        "Azure Translator is not configured. Please set AZURE_TRANSLATOR_KEY and AZURE_TRANSLATOR_REGION/ENDPOINT in .env"
      );
    }

    if (!text || !text.trim()) {
      return {
        translatedText: text,
        detectedLanguage: sourceLanguage || "en",
        originalText: text,
      };
    }

    try {
      // Build API URL
      const apiPath = "/translate";
      const params = new URLSearchParams({
        "api-version": "3.0",
        to: targetLanguage,
      });

      if (sourceLanguage) {
        params.append("from", sourceLanguage);
      }

      const url = `${this.baseUrl}${apiPath}?${params.toString()}`;

      // Prepare request body
      const body = JSON.stringify([
        {
          text: text,
        },
      ]);

      // Build headers
      const headers = {
        "Ocp-Apim-Subscription-Key": this.subscriptionKey,
        "Content-Type": "application/json",
      };

      // Add region header if using region-based authentication
      if (this.region && !this.endpoint) {
        headers["Ocp-Apim-Subscription-Region"] = this.region;
      }

      console.log(`🔄 Azure Translator: Translating to ${targetLanguage}...`);
      console.log(`🔄 Azure Translator: URL: ${url}`);
      console.log(
        `🔄 Azure Translator: Text length: ${text.length} characters`
      );

      const response = await fetch(url, {
        method: "POST",
        headers: headers,
        body: body,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(
          `❌ Azure Translator API error: ${response.status}`,
          errorText
        );
        throw new Error(
          `Azure Translator API error: ${response.status} - ${errorText}`
        );
      }

      const result = await response.json();

      if (
        !result ||
        !result[0] ||
        !result[0].translations ||
        result[0].translations.length === 0
      ) {
        throw new Error("Invalid response from Azure Translator API");
      }

      const translation = result[0].translations[0];
      const detectedLanguage =
        result[0].detectedLanguage?.language || sourceLanguage || "en";

      console.log(`✅ Azure Translator: Translated successfully`);
      console.log(`   Detected language: ${detectedLanguage}`);
      console.log(`   Target language: ${targetLanguage}`);

      return {
        translatedText: translation.text,
        detectedLanguage: detectedLanguage,
        originalText: text,
        targetLanguage: targetLanguage,
        confidence: result[0].detectedLanguage?.score || null,
      };
    } catch (error) {
      console.error("❌ Azure Translator error:", error);
      throw error;
    }
  }

  /**
   * Translate text to multiple target languages
   * @param {string} text - Text to translate
   * @param {string[]} targetLanguages - Array of target language codes
   * @param {string} sourceLanguage - Source language code (optional)
   * @returns {Promise<Object>} Object with language codes as keys and translations as values
   */
  async translateToMultiple(text, targetLanguages, sourceLanguage = null) {
    if (!this.isConfigured()) {
      throw new Error("Azure Translator is not configured");
    }

    if (!text || !text.trim()) {
      const result = {};
      targetLanguages.forEach((lang) => {
        result[lang] = text;
      });
      return result;
    }

    try {
      // Build API URL
      const apiPath = "/translate";
      const params = new URLSearchParams({
        "api-version": "3.0",
        to: targetLanguages.join(","),
      });

      if (sourceLanguage) {
        params.append("from", sourceLanguage);
      }

      const url = `${this.baseUrl}${apiPath}?${params.toString()}`;

      const body = JSON.stringify([
        {
          text: text,
        },
      ]);

      const headers = {
        "Ocp-Apim-Subscription-Key": this.subscriptionKey,
        "Content-Type": "application/json",
      };

      if (this.region && !this.endpoint) {
        headers["Ocp-Apim-Subscription-Region"] = this.region;
      }

      console.log(
        `🔄 Azure Translator: Translating to multiple languages: ${targetLanguages.join(
          ", "
        )}`
      );

      const response = await fetch(url, {
        method: "POST",
        headers: headers,
        body: body,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Azure Translator API error: ${response.status} - ${errorText}`
        );
      }

      const result = await response.json();

      if (!result || !result[0] || !result[0].translations) {
        throw new Error("Invalid response from Azure Translator API");
      }

      const translations = {};
      result[0].translations.forEach((translation) => {
        translations[translation.to] = translation.text;
      });

      console.log(
        `✅ Azure Translator: Translated to ${targetLanguages.length} languages`
      );

      return translations;
    } catch (error) {
      console.error("❌ Azure Translator error:", error);
      throw error;
    }
  }

  /**
   * Detect the language of a text
   * @param {string} text - Text to detect language for
   * @returns {Promise<Object>} Detection result with language, score, etc.
   */
  async detectLanguage(text) {
    if (!this.isConfigured()) {
      throw new Error("Azure Translator is not configured");
    }

    if (!text || !text.trim()) {
      return {
        language: "en",
        score: 0,
      };
    }

    try {
      const apiPath = "/detect";
      const params = new URLSearchParams({
        "api-version": "3.0",
      });

      const url = `${this.baseUrl}${apiPath}?${params.toString()}`;

      const body = JSON.stringify([
        {
          text: text,
        },
      ]);

      const headers = {
        "Ocp-Apim-Subscription-Key": this.subscriptionKey,
        "Content-Type": "application/json",
      };

      if (this.region && !this.endpoint) {
        headers["Ocp-Apim-Subscription-Region"] = this.region;
      }

      const response = await fetch(url, {
        method: "POST",
        headers: headers,
        body: body,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Azure Translator API error: ${response.status} - ${errorText}`
        );
      }

      const result = await response.json();

      if (!result || !result[0]) {
        throw new Error("Invalid response from Azure Translator API");
      }

      return {
        language: result[0].language,
        score: result[0].score,
      };
    } catch (error) {
      console.error("❌ Azure Translator language detection error:", error);
      throw error;
    }
  }

  /**
   * Translate array of texts (batch translation)
   * @param {string[]} texts - Array of texts to translate
   * @param {string} targetLanguage - Target language code
   * @param {string} sourceLanguage - Source language code (optional)
   * @returns {Promise<Array>} Array of translation results
   */
  async translateBatch(texts, targetLanguage, sourceLanguage = null) {
    if (!this.isConfigured()) {
      throw new Error("Azure Translator is not configured");
    }

    if (!texts || texts.length === 0) {
      return [];
    }

    try {
      const apiPath = "/translate";
      const params = new URLSearchParams({
        "api-version": "3.0",
        to: targetLanguage,
      });

      if (sourceLanguage) {
        params.append("from", sourceLanguage);
      }

      const url = `${this.baseUrl}${apiPath}?${params.toString()}`;

      const body = JSON.stringify(texts.map((text) => ({ text })));

      const headers = {
        "Ocp-Apim-Subscription-Key": this.subscriptionKey,
        "Content-Type": "application/json",
      };

      if (this.region && !this.endpoint) {
        headers["Ocp-Apim-Subscription-Region"] = this.region;
      }

      console.log(
        `🔄 Azure Translator: Translating batch of ${texts.length} texts to ${targetLanguage}`
      );

      const response = await fetch(url, {
        method: "POST",
        headers: headers,
        body: body,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Azure Translator API error: ${response.status} - ${errorText}`
        );
      }

      const result = await response.json();

      console.log(`✅ Azure Translator: Translated batch successfully`);

      return result.map((item, index) => ({
        originalText: texts[index],
        translatedText: item.translations[0].text,
        detectedLanguage:
          item.detectedLanguage?.language || sourceLanguage || "en",
        targetLanguage: targetLanguage,
      }));
    } catch (error) {
      console.error("❌ Azure Translator batch translation error:", error);
      throw error;
    }
  }
}

// Export singleton instance
export const azureTranslator = new AzureTranslatorService();
