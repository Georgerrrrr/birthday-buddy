"use client";

import { useTransition } from "react";
import { setLocale } from "@/app/actions/people";
import { useLocale } from "@/lib/i18n/client";

export function LangSwitch() {
  const locale = useLocale();
  const [pending, start] = useTransition();
  const next = locale === "bg" ? "en" : "bg";
  return (
    <button
      type="button"
      onClick={() => start(() => setLocale(next))}
      disabled={pending}
      className="flex h-11 min-w-11 items-center justify-center rounded-full px-3 text-sm font-bold text-muted hover:text-ink"
      aria-label={next === "bg" ? "Български" : "English"}
    >
      {next === "bg" ? "БГ" : "EN"}
    </button>
  );
}

/** Settings: Български | English as one segmented control. */
export function LanguageSegment() {
  const locale = useLocale();
  const [pending, start] = useTransition();
  return (
    <div className="grid grid-cols-2 gap-1 rounded-full border border-line bg-surface p-1" role="radiogroup" aria-label="Език / Language">
      {(["bg", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={locale === l}
          disabled={pending}
          onClick={() => locale !== l && start(() => setLocale(l))}
          className={`min-h-11 rounded-full text-sm font-bold transition ${locale === l ? "bg-accent text-on-accent" : "text-muted hover:text-ink"}`}
        >
          {l === "bg" ? "Български" : "English"}
        </button>
      ))}
    </div>
  );
}
