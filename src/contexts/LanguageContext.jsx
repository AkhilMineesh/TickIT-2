"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import {
  loadTranslations,
  clearTranslationCache,
} from "@/lib/translationService";

const LanguageContext = createContext({
  language: "en",
  translations: {},
  setLanguage: () => {},
  isLoading: false,
  t: (key) => key,
});

export function LanguageProvider({ children, defaultLanguage = "en" }) {
  const [language, setLanguageState] = useState(defaultLanguage);
  const [translations, setTranslations] = useState({});
  const [isLoading, setIsLoading] = useState(true);

  // Load translations when language changes
  useEffect(() => {
    const loadLangTranslations = async () => {
      setIsLoading(true);
      try {
        // Check localStorage for persisted language preference
        const savedLanguage =
          localStorage.getItem("app_language") || defaultLanguage;
        setLanguageState(savedLanguage);

        const loadedTranslations = await loadTranslations(savedLanguage);
        setTranslations(loadedTranslations);
      } catch (error) {
        console.error("Error loading translations:", error);
        setTranslations({});
      } finally {
        setIsLoading(false);
      }
    };

    loadLangTranslations();
  }, []);

  // Reload translations when language changes
  useEffect(() => {
    const updateTranslations = async () => {
      if (language && language !== "en") {
        setIsLoading(true);
        try {
          const loadedTranslations = await loadTranslations(language);
          setTranslations(loadedTranslations);
        } catch (error) {
          console.error("Error loading translations:", error);
          setTranslations({});
        } finally {
          setIsLoading(false);
        }
      } else {
        // For English, we don't need translations (keys are English)
        setTranslations({});
        setIsLoading(false);
      }
    };

    if (language) {
      updateTranslations();
    }
  }, [language]);

  const setLanguage = useCallback((newLanguage) => {
    setLanguageState(newLanguage);
    localStorage.setItem("app_language", newLanguage);
    clearTranslationCache();
  }, []);

  // Translation function
  const t = useCallback(
    (key, fallback = null) => {
      if (language === "en") {
        // For English, return the key itself (which should be in English)
        return fallback || key;
      }

      // For other languages, look up translation
      if (translations[key]) {
        return translations[key];
      }

      // If translation not found, return fallback or key
      return fallback || key;
    },
    [language, translations]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        translations,
        setLanguage,
        isLoading,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}

// Hook for translations
export function useTranslation() {
  const { t, language, isLoading } = useLanguage();
  return { t, language, isLoading };
}
