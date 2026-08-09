"use client";

import { createContext, useContext, useCallback } from "react";

const LanguageContext = createContext({
  language: "en",
  translations: {},
  setLanguage: () => {},
  isLoading: false,
  t: (key, fallback = null) => fallback || key,
});

export function LanguageProvider({ children }) {
  const setLanguage = useCallback(() => {}, []);
  const t = useCallback((key, fallback = null) => fallback || key, []);

  return (
    <LanguageContext.Provider
      value={{
        language: "en",
        translations: {},
        setLanguage,
        isLoading: false,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function useTranslation() {
  const { t, language, isLoading } = useLanguage();
  return { t, language, isLoading };
}
