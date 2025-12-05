/**
 * Translation Service
 * Handles loading and caching translations from the database
 */

import { supabase } from "./supabaseClient";

// Cache for translations
let translationCache = {};
let cacheTimestamp = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Load all translations for a specific language
 * @param {string} language - Language code (e.g., 'en', 'hi')
 * @returns {Promise<Object>} Object mapping translation keys to translated text
 */
export async function loadTranslations(language = "en") {
  // Check cache first
  const now = Date.now();
  if (
    translationCache[language] &&
    cacheTimestamp &&
    now - cacheTimestamp < CACHE_DURATION
  ) {
    return translationCache[language];
  }

  try {
    const { data, error } = await supabase
      .from("translations")
      .select("key, translation")
      .eq("language", language);

    if (error) {
      console.error("Error loading translations:", error);
      // Return empty object if error, will fallback to keys
      return {};
    }

    // Convert array to object for easier access
    const translations = {};
    if (data) {
      data.forEach((item) => {
        translations[item.key] = item.translation;
      });
    }

    // Update cache
    translationCache[language] = translations;
    cacheTimestamp = now;

    return translations;
  } catch (error) {
    console.error("Error loading translations:", error);
    return {};
  }
}

/**
 * Load translations for multiple languages at once
 * @param {string[]} languages - Array of language codes
 * @returns {Promise<Object>} Object with language codes as keys and translations as values
 */
export async function loadMultipleLanguages(languages = ["en", "hi"]) {
  try {
    const { data, error } = await supabase
      .from("translations")
      .select("key, translation, language")
      .in("language", languages);

    if (error) {
      console.error("Error loading translations:", error);
      return {};
    }

    // Group by language
    const translationsByLanguage = {};
    languages.forEach((lang) => {
      translationsByLanguage[lang] = {};
    });

    if (data) {
      data.forEach((item) => {
        if (!translationsByLanguage[item.language]) {
          translationsByLanguage[item.language] = {};
        }
        translationsByLanguage[item.language][item.key] = item.translation;
      });
    }

    // Update cache
    Object.keys(translationsByLanguage).forEach((lang) => {
      translationCache[lang] = translationsByLanguage[lang];
    });
    cacheTimestamp = Date.now();

    return translationsByLanguage;
  } catch (error) {
    console.error("Error loading translations:", error);
    return {};
  }
}

/**
 * Clear translation cache (useful after updating translations)
 */
export function clearTranslationCache() {
  translationCache = {};
  cacheTimestamp = null;
}

/**
 * Get translation for a specific key
 * @param {string} language - Language code
 * @param {string} key - Translation key
 * @returns {Promise<string>} Translated text or key if not found
 */
export async function getTranslation(language, key) {
  const translations = await loadTranslations(language);
  return translations[key] || key;
}

/**
 * Batch insert translations
 * Useful for seeding initial translations
 * @param {Array} translations - Array of {key, language, translation, context} objects
 */
export async function insertTranslations(translations) {
  try {
    const { data, error } = await supabase
      .from("translations")
      .upsert(translations, {
        onConflict: "key,language",
      })
      .select();

    if (error) {
      console.error("Error inserting translations:", error);
      throw error;
    }

    // Clear cache after insertion
    clearTranslationCache();

    return data;
  } catch (error) {
    console.error("Error inserting translations:", error);
    throw error;
  }
}




