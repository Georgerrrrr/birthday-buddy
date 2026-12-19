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
      className="rounded-full px-3 py-2 text-sm text-muted hover:text-ink"
      aria-label={next === "bg" ? "Български" : "English"}
    >
      {next === "bg" ? "БГ" : "EN"}
    </button>
  );
}
