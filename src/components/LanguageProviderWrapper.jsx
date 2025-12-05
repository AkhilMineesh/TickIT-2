"use client";

import { LanguageProvider } from "@/contexts/LanguageContext";
import { useEffect, useState } from "react";

export function LanguageProviderWrapper({ children }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Set HTML lang attribute based on stored language
    if (typeof window !== "undefined") {
      const savedLanguage = localStorage.getItem("app_language") || "en";
      document.documentElement.lang = savedLanguage;
    }
  }, []);

  // Get initial language from localStorage (server-side will default to "en")
  const getInitialLanguage = () => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("app_language") || "en";
    }
    return "en";
  };

  return (
    <LanguageProvider defaultLanguage={mounted ? getInitialLanguage() : "en"}>
      {children}
    </LanguageProvider>
  );
}

