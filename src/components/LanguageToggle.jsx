"use client";

import { useLanguage } from "@/contexts/LanguageContext";
import { useState } from "react";
import { Languages } from "lucide-react";

const languages = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "hi", name: "Hindi", nativeName: "हिंदी" },
];

export function LanguageToggle({ variant = "default" }) {
  const { language, setLanguage, isLoading } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  const handleLanguageChange = (langCode) => {
    setLanguage(langCode);
    setIsOpen(false);
    // Reload page to apply language changes across all components
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  const currentLanguage = languages.find((lang) => lang.code === language) || languages[0];

  if (variant === "dropdown") {
    return (
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
          disabled={isLoading}
        >
          <Languages className="w-4 h-4" />
          <span className="text-sm font-medium">{currentLanguage.nativeName}</span>
        </button>

        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={() => setIsOpen(false)}
            />
            <div className="absolute right-0 mt-2 w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-20">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => handleLanguageChange(lang.code)}
                  className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 transition-colors ${
                    language === lang.code ? "bg-blue-50 text-blue-600" : ""
                  } ${lang.code === languages[0].code ? "rounded-t-lg" : ""} ${
                    lang.code === languages[languages.length - 1].code ? "rounded-b-lg" : ""
                  }`}
                >
                  <div className="font-medium">{lang.nativeName}</div>
                  <div className="text-xs text-gray-500">{lang.name}</div>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  // Default variant: simple button group
  return (
    <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
      {languages.map((lang) => (
        <button
          key={lang.code}
          onClick={() => handleLanguageChange(lang.code)}
          disabled={isLoading}
          className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
            language === lang.code
              ? "bg-white text-gray-900 shadow-sm"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          {lang.nativeName}
        </button>
      ))}
    </div>
  );
}




