"use client";

import { useLanguage, Language } from "@/lib/LanguageContext";
import { Globe } from "lucide-react";

export function LanguageSwitcher({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  const { language, setLanguage } = useLanguage();

  const languages: { code: Language; label: string; short: string }[] = [
    { code: "en", label: "English", short: "EN" },
    { code: "hi", label: "हिन्दी", short: "HI" },
    { code: "mr", label: "मराठी", short: "MR" },
  ];

  if (compact) {
    return (
      <div className={`flex items-center gap-1 bg-[#FAF9F5] border border-[#E7E5DE] rounded p-0.5 depth-subtle ${className}`}>
        <Globe className="w-3 h-3 text-[#63655D] ml-1 mr-0.5 flex-shrink-0" />
        {languages.map((lang) => (
          <button
            key={lang.code}
            type="button"
            onClick={() => setLanguage(lang.code)}
            className={`px-1.5 py-0.5 text-[10px] rounded transition-all font-medium cursor-pointer ${
              language === lang.code
                ? "bg-[#405B48] text-white shadow-xs"
                : "text-[#4B4D46] hover:text-[#111210] hover:bg-white"
            }`}
            title={lang.label}
          >
            {lang.short}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-1 bg-[#FAF9F5] border border-[#E7E5DE] rounded p-1 depth-subtle ${className}`}>
      <Globe className="w-3.5 h-3.5 text-[#63655D] ml-1.5 mr-1 flex-shrink-0" />
      {languages.map((lang) => (
        <button
          key={lang.code}
          type="button"
          onClick={() => setLanguage(lang.code)}
          className={`px-2 py-1 text-xs rounded transition-all font-medium cursor-pointer ${
            language === lang.code
              ? "bg-[#405B48] text-white shadow-xs"
              : "text-[#4B4D46] hover:text-[#111210] hover:bg-white"
          }`}
        >
          {lang.label}
        </button>
      ))}
    </div>
  );
}
