import { BellRing, Check, X } from "lucide-react";
import { LoudSetupButton } from "@/components/loud-setup";
import type { Dict } from "@/lib/i18n/dict";

/** Plain-spoken help to make reminders impossible to miss, including what a website can't do. */
export function LoudTips({ t, vapidKey }: { t: Dict; vapidKey: string | null }) {
  const l = t.ui.loud;
  return (
    <section className="card mt-8">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-on-accent"><BellRing size={22} aria-hidden /></span>
        <h2 className="text-xl leading-tight font-extrabold">{l.title}</h2>
      </div>
      <p className="mt-3 text-sm text-muted">{l.lead}</p>
      <ul className="mt-4 space-y-2 text-sm">
        {l.does.map((x) => (
          <li key={x} className="flex gap-2.5"><Check size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden />{x}</li>
        ))}
      </ul>
      <LoudSetupButton vapidKey={vapidKey} />
      <details className="mt-5">
        <summary className="min-h-11 cursor-pointer text-sm font-extrabold">{l.stepsTitle}</summary>
        <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-muted">
          {l.steps.map((x) => (<li key={x}>{x}</li>))}
        </ol>
        <p className="mt-5 text-sm font-extrabold">{l.cantTitle}</p>
        <ul className="mt-2 space-y-2 text-sm text-muted">
          {l.cant.map((x) => (
            <li key={x} className="flex gap-2.5"><X size={18} className="mt-0.5 shrink-0" aria-hidden />{x}</li>
          ))}
        </ul>
      </details>
    </section>
  );
}
