import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/hooks/useLanguage";
import { SUPPORTED_LANGUAGES } from "@/i18n/config";

interface LanguageSwitcherProps {
  /** "dropdown" (default) for the app shell, "inline" for compact spots. */
  variant?: "dropdown" | "inline";
  className?: string;
}

export default function LanguageSwitcher({ variant = "dropdown", className = "" }: LanguageSwitcherProps) {
  const { language, changeLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const current = SUPPORTED_LANGUAGES.find((l) => l.code === language) ?? SUPPORTED_LANGUAGES[0];

  if (variant === "inline") {
    return (
      <div className={`flex items-center gap-1 rounded-full border border-background-200 bg-background-50 p-0.5 ${className}`}>
        {SUPPORTED_LANGUAGES.map((l) => (
          <button
            key={l.code}
            type="button"
            onClick={() => changeLanguage(l.code)}
            aria-pressed={language === l.code}
            className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
              language === l.code
                ? "bg-primary-500 text-background-50"
                : "text-foreground-500 hover:bg-background-100"
            }`}
          >
            {l.short}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={current.label}
        className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-foreground-600 transition-colors hover:bg-background-100"
      >
        <i className="ri-global-line text-base text-foreground-400" aria-hidden="true" />
        <span>{current.short}</span>
        <i className="ri-arrow-down-s-line text-sm text-foreground-400" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="listbox"
          className="absolute right-0 top-full z-30 mt-1 w-44 overflow-hidden rounded-md border border-background-200 bg-background-50 py-1 shadow-sm"
        >
          {SUPPORTED_LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              role="option"
              aria-selected={language === l.code}
              onClick={() => {
                changeLanguage(l.code);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-background-100 ${
                language === l.code ? "font-semibold text-primary-700" : "text-foreground-700"
              }`}
            >
              {l.label}
              {language === l.code && <i className="ri-check-line text-primary-600" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}