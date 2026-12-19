"use client";

import { Check, Copy, ExternalLink, MessageCircle, RefreshCw, Send, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { getIdeas, setPersonRemindDays, updatePersonAbout, type IdeasWithLinks } from "@/app/actions/people";
import { useT } from "@/lib/i18n/client";

const h2 = "text-xl font-extrabold";

function subscribePrep(cb: () => void) {
  window.addEventListener("bb-prep", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("bb-prep", cb);
    window.removeEventListener("storage", cb);
  };
}

/** Prep steps for this birthday; ticks are remembered on this device for this year. */
export function PrepChecklist({ personId, year, daysUntil }: { personId: number; year: number; daysUntil: number }) {
  const t = useT();
  const key = `bb-prep-${personId}-${year}`;
  const raw = useSyncExternalStore(subscribePrep, () => localStorage.getItem(key) ?? "[]", () => "[]");
  let done: number[] = [];
  try {
    done = JSON.parse(raw);
  } catch {}
  const toggle = (d: number) => {
    const next = done.includes(d) ? done.filter((x) => x !== d) : [...done, d];
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event("bb-prep"));
  };
  // The step that matters right now: the latest one whose time has come.
  const due = t.hub.tasks.filter(([d]) => daysUntil <= d);
  const nowStep = due.length ? due[due.length - 1][0] : t.hub.tasks[0][0];

  return (
    <section id="prep" className="card scroll-mt-24">
      <h2 className={h2}>{t.hub.prep}</h2>
      <p className="mt-1 text-sm text-muted">{t.hub.prepLead}</p>
      <ol className="mt-4 space-y-2">
        {t.hub.tasks.map(([d, title, text]) => {
          const checked = done.includes(d);
          const isNow = d === nowStep && !checked;
          return (
            <li key={d}>
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggle(d)}
                className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition ${isNow ? "border-accent bg-soft/60" : "border-line"} ${checked ? "opacity-60" : ""}`}
              >
                <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${checked ? "border-accent bg-accent text-on-accent" : "border-line"}`}>
                  {checked && <Check size={14} strokeWidth={3} aria-hidden />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={`font-extrabold ${checked ? "line-through" : ""}`}>{title}</span>
                    {isNow && <span className="pill bg-accent text-on-accent">{t.hub.now}</span>}
                  </span>
                  <span className="mt-0.5 block text-sm text-muted">{text}</span>
                </span>
                <span className="shrink-0 text-xs font-bold text-muted">{t.hub.by(d)}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function ShareRow({ text }: { text: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const enc = encodeURIComponent(text);
  const btn = "btn min-h-10 border border-line bg-surface px-3.5 py-2 text-xs text-ink hover:border-accent";
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button
        type="button"
        className={btn}
        onClick={() => {
          navigator.clipboard?.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
        {copied ? t.hub.copied : t.hub.copy}
      </button>
      <a className={`${btn} border-transparent bg-[#25D366] text-white hover:border-transparent`} href={`https://wa.me/?text=${enc}`} target="_blank" rel="noopener">
        <MessageCircle size={15} aria-hidden />WhatsApp
      </a>
      <a className={`${btn} border-transparent bg-[#7360F2] text-white hover:border-transparent`} href={`viber://forward?text=${enc}`}>
        <Send size={15} aria-hidden />Viber
      </a>
      <a className={btn} href={`sms:?&body=${enc}`}>
        <Smartphone size={15} aria-hidden />SMS
      </a>
    </div>
  );
}

/** Gifts, ideas for the day and wishes, all visible straight away. */
export function IdeasHub({ personId, name, initial }: { personId: number; name: string; initial: IdeasWithLinks }) {
  const t = useT();
  const [ideas, setIdeas] = useState(initial);
  const [extra, setExtra] = useState("");
  const [pending, start] = useTransition();
  const more = () =>
    start(async () => {
      const r = await getIdeas(personId, extra);
      if (r.ideas) setIdeas(r.ideas);
    });

  return (
    <>
      <section id="gifts" className="card scroll-mt-24">
        <h2 className={h2}>{t.hub.gifts}</h2>
        <p className="mt-1 text-sm text-muted">{t.hub.giftsLead(name)}</p>
        <ul className={`mt-4 space-y-3 ${pending ? "opacity-50" : ""}`}>
          {ideas.gifts.map((g) => (
            <li key={g.title} className="rounded-2xl border border-line p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-extrabold">{g.title}</p>
                <span className="pill shrink-0">{g.priceRange}</span>
              </div>
              <p className="mt-1 text-sm text-muted">{g.why}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {g.links.map((l, i) => (
                  <a
                    key={l.label}
                    href={l.url}
                    target="_blank"
                    rel="sponsored noopener"
                    className={i === 0 ? "btn-primary min-h-10 px-4 py-2 text-xs" : "btn-ghost min-h-10 px-4 py-2 text-xs"}
                  >
                    <ExternalLink size={14} aria-hidden />
                    {i === 0 ? `${t.hub.shop} · ${l.label}` : `${t.hub.search} · ${l.label}`}
                  </a>
                ))}
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input className="input" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder={t.hub.extraPh} maxLength={500} />
          <button type="button" className="btn-ghost shrink-0" onClick={more} disabled={pending}>
            <RefreshCw size={16} className={pending ? "animate-spin" : ""} aria-hidden />
            {t.hub.moreIdeas}
          </button>
        </div>
      </section>

      {ideas.plan.length > 0 && (
        <section className="card">
          <h2 className={h2}>{t.hub.plan}</h2>
          <ul className="mt-4 space-y-3">
            {ideas.plan.map((p) => (
              <li key={p.title} className="rounded-2xl bg-soft/50 p-4">
                <p className="font-extrabold">{p.title}</p>
                <p className="mt-1 text-sm text-muted">{p.details}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="wishes" className="card scroll-mt-24">
        <h2 className={h2}>{t.hub.wishes}</h2>
        <ul className="mt-4 space-y-3">
          {ideas.wishes.map((w) => (
            <li key={w.text} className="rounded-2xl border border-line p-4">
              <span className="text-xs font-extrabold tracking-wider text-accent uppercase">{w.tone}</span>
              <p className="mt-1.5 leading-relaxed whitespace-pre-line">{w.text}</p>
              <ShareRow text={w.text} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

/** Interests and description: shown openly, because they drive the ideas. */
export function AboutCard({ personId, name, interests, notes, labels }: {
  personId: number; name: string; interests: string; notes: string;
  labels: { title: string; interests: string; interestsPh: string; description: string; descriptionPh: string; save: string; saved: string };
}) {
  const router = useRouter();
  const [i, setI] = useState(interests);
  const [n, setN] = useState(notes);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const dirty = i !== interests || n !== notes;
  return (
    <section id="about" className="card scroll-mt-24">
      <h2 className={h2}>{labels.title.replace("{name}", name)}</h2>
      <div className="mt-4 space-y-4">
        <div>
          <label className="label" htmlFor="about-interests">{labels.interests}</label>
          <input id="about-interests" className="input" value={i} onChange={(e) => { setI(e.target.value); setSaved(false); }} placeholder={labels.interestsPh} maxLength={500} />
        </div>
        <div>
          <label className="label" htmlFor="about-notes">{labels.description}</label>
          <textarea id="about-notes" className="input resize-y" rows={3} value={n} onChange={(e) => { setN(e.target.value); setSaved(false); }} placeholder={labels.descriptionPh} maxLength={2000} />
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="btn-primary"
            disabled={pending || !dirty}
            onClick={() => start(async () => {
              await updatePersonAbout(personId, i, n);
              setSaved(true);
              router.refresh();
            })}
          >
            {labels.save}
          </button>
          {saved && <span className="text-sm font-bold text-green-600" role="status">{labels.saved}</span>}
        </div>
      </div>
    </section>
  );
}

/** When to remind about this person only. */
export function RemindCard({ personId, name, initial }: { personId: number; name: string; initial: number[] }) {
  const t = useT();
  const [days, setDays] = useState(initial);
  const [status, setStatus] = useState<"" | "saved" | "none">("");
  const [pending, start] = useTransition();
  const toggle = (d: number) => {
    setStatus("");
    setDays((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]));
  };
  return (
    <section id="remind" className="card scroll-mt-24">
      <h2 className={h2}>{t.hub.remind(name)}</h2>
      <p className="mt-1 text-sm text-muted">{t.hub.remindLead}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {t.hub.remindOptions.map(([d, label]) => (
          <button key={d} type="button" aria-pressed={days.includes(d)} onClick={() => toggle(d)} className={days.includes(d) ? "chip-on" : "chip"}>
            {label}
          </button>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          className="btn-primary"
          disabled={pending}
          onClick={() => {
            if (!days.length) return setStatus("none");
            start(async () => {
              const r = await setPersonRemindDays(personId, days);
              setStatus(r.ok ? "saved" : "none");
            });
          }}
        >
          {t.hub.save}
        </button>
        {status && (
          <span className={`text-sm font-bold ${status === "saved" ? "text-green-600" : "text-red-500"}`} role="status">
            {status === "saved" ? t.hub.remindSaved : t.hub.remindNone}
          </span>
        )}
      </div>
    </section>
  );
}
