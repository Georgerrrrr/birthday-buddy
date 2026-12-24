"use client";

import { Check, Download } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { InstallButton, useInstallState } from "@/components/pwa";
import { useLocale } from "@/lib/i18n/client";
import { growthDicts } from "@/lib/i18n/growth";

/** First small goal: 3 people unlock a special card. */
export function GoalCard({ count }: { count: number }) {
  const t = growthDicts[useLocale()];
  const done = count >= 3;
  return (
    <section className="card mt-5" aria-label={done ? t.goalDone : t.goalTitle(3 - count)}>
      <div className="flex items-center gap-1.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className={`grid size-9 place-items-center rounded-full ${i < count ? "bg-accent text-on-accent" : "border-2 border-dashed border-line text-muted"}`}>
            {i < count ? <Check size={18} /> : i + 1}
          </span>
        ))}
        <span className="ml-2 text-sm font-bold text-muted">{t.goalLead(Math.min(count, 3))}</span>
      </div>
      <p className="mt-3 text-lg font-extrabold">{done ? t.goalDone : t.goalTitle(3 - count)}</p>
      {done && <p className="text-sm text-muted">{t.goalDoneLead}</p>}
      <Link href={done ? "/card/new?special=1" : "/people/new"} className="btn-primary mt-3 w-full">{done ? `✨ ${t.goalCta}` : t.goalAdd}</Link>
    </section>
  );
}

const KEY = "bb-install-nudge";

/** Offered once there is a first person to remind about, never on arrival. Gone once installed or dismissed. */
export function InstallNudge({ name }: { name: string }) {
  const t = growthDicts[useLocale()];
  const state = useInstallState();
  const [dismissed, setHidden] = useState(false);
  // "server" is the state during server rendering and hydration, so localStorage is only read in the browser.
  const hidden = dismissed || (state !== "server" && Boolean(localStorage.getItem(KEY)));
  if (hidden || state === "installed" || state === "server") return null;
  return (
    <section className="card mt-5 flex items-start gap-3" aria-label={t.installTitle(name)}>
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-soft text-on-soft"><Download size={22} aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="font-extrabold">{t.installTitle(name)}</p>
        <p className="mt-0.5 text-sm text-muted">{t.installLead}</p>
        <div className="mt-3 flex items-center gap-2">
          <InstallButton label={t.installBtn} className="btn-primary h-11 px-5" />
          <button type="button" className="min-h-11 px-3 text-sm font-bold whitespace-nowrap text-muted" onClick={() => { localStorage.setItem(KEY, "1"); setHidden(true); }}>{t.installLater}</button>
        </div>
      </div>
    </section>
  );
}
