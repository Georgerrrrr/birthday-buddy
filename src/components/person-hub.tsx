"use client";

import { Check, Copy, ExternalLink, RefreshCw, Send } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { getIdeas, giftsFromScreenshots, type ShotsResult, setPersonRemindDays, updatePersonAbout, type IdeasWithLinks } from "@/app/actions/people";
import { useLocale, useT } from "@/lib/i18n/client";
import { growthDicts } from "@/lib/i18n/growth";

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
      <ol className="mt-3 space-y-1">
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
                className={`flex w-full items-start gap-3 rounded-2xl p-3 text-left transition ${isNow ? "bg-soft" : ""} ${checked ? "opacity-55" : ""}`}
              >
                <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${checked ? "border-accent bg-accent text-on-accent" : "border-line"}`}>
                  {checked && <Check size={14} strokeWidth={3} aria-hidden />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={`font-extrabold ${checked ? "line-through" : ""}`}>{title}</span>
                    {isNow && <span className="pill bg-accent text-on-accent">{t.hub.now}</span>}
                  </span>
                  {isNow && <span className="mt-0.5 block text-sm text-muted">{text}</span>}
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
  const [open, setOpen] = useState(false);
  const enc = encodeURIComponent(text);
  const copy = () => {
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  // On a phone the system share sheet lists every installed app (Messenger, Viber, WhatsApp, SMS...).
  const send = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ text });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    setOpen((o) => !o);
  };
  const item = "flex min-h-11 items-center rounded-xl px-4 text-sm font-bold hover:bg-soft";
  return (
    <div className="mt-3">
      <div className="flex items-center gap-2">
        <button type="button" className="btn-primary min-h-11 flex-1 px-4 text-sm" onClick={send} aria-expanded={open}>
          <Send size={17} aria-hidden />{t.hub.send}
        </button>
        <button
          type="button"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink transition hover:border-accent"
          aria-label={copied ? t.hub.copied : t.hub.copy}
          title={t.hub.copy}
          onClick={copy}
        >
          {copied ? <Check size={17} aria-hidden /> : <Copy size={17} aria-hidden />}
        </button>
      </div>
      {open && (
        <div className="mt-2 flex flex-col rounded-2xl border border-line bg-surface p-1">
          <a className={item} href={`https://wa.me/?text=${enc}`} target="_blank" rel="noopener">WhatsApp</a>
          <a className={item} href={`viber://forward?text=${enc}`}>Viber</a>
          <a className={item} href={`sms:?&body=${enc}`}>SMS</a>
          <a className={item} href="https://www.messenger.com/" target="_blank" rel="noopener" onClick={copy}>Messenger</a>
        </div>
      )}
      {copied && open && <p className="mt-2 text-xs text-muted">{t.hub.pasteHint}</p>}
    </div>
  );
}

/** Gifts, ideas for the day and wishes, all visible straight away. */
export function IdeasHub({ personId, name, initial, show, shots = "off", cards = false }: { cards?: boolean; personId: number; name: string; initial: IdeasWithLinks; show: "gifts" | "wishes"; shots?: "off" | "demo" | "paid" }) {
  const t = useT();
  const locale = useLocale();
  const [ideas, setIdeas] = useState(initial);
  const [extra, setExtra] = useState("");
  const [pending, start] = useTransition();
  const more = () =>
    start(async () => {
      const r = await getIdeas(personId, extra);
      if (r.ideas) setIdeas(r.ideas);
    });

  if (show === "wishes")
    return (
      <section id="wishes" className="card scroll-mt-24">
        <h2 className={h2}>{t.hub.wishes}</h2>
        <ul className={`mt-4 space-y-3 ${pending ? "opacity-50" : ""}`}>
          {ideas.wishes.map((w) => (
            <li key={w.text} className="rounded-2xl bg-soft/50 p-4">
              <p className="leading-relaxed whitespace-pre-line">{w.text}</p>
              <ShareRow text={w.text} />
            </li>
          ))}
        </ul>
        <button type="button" className="btn-ghost mt-4 w-full" onClick={more} disabled={pending}>
          {pending ? t.ideas.thinking : t.hub.moreWishes}
        </button>
        {cards && <Link href={`/card/new?to=${encodeURIComponent(name.trim().split(" ")[0])}`} className="btn-primary mt-3 w-full">
          🎂 {growthDicts[locale].landingCard}
        </Link>}
      </section>
    );

  return (
    <>
      {shots !== "off" && <ProfileGifts personId={personId} name={name} demo={shots === "demo"} />}
      <section id="gifts" className="card scroll-mt-24 mt-4">
        <h2 className={h2}>{t.hub.gifts}</h2>
        <p className="mt-1 text-sm text-muted">{t.hub.giftsLead(name)}</p>
        <ul className={`mt-4 space-y-3 ${pending ? "opacity-50" : ""}`}>
          {ideas.gifts.map((g) => (
            <li key={g.title} className="rounded-2xl bg-soft/50 p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-extrabold">{g.title}</p>
                <span className="pill shrink-0">{g.priceRange}</span>
              </div>
              <p className="mt-1 text-sm text-muted">{g.why}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                {g.links.map((l, i) =>
                  i === 0 ? (
                    <a key={l.label} href={l.url} target="_blank" rel="sponsored noopener" className="btn-primary min-h-10 px-4 py-2 text-sm">
                      <ExternalLink size={15} aria-hidden />
                      {`${l.label === "Google" ? t.hub.search : t.hub.shop} · ${l.label}`}
                    </a>
                  ) : (
                    <a key={l.label} href={l.url} target="_blank" rel="sponsored noopener" className="text-sm font-bold text-muted underline-offset-2 hover:underline">
                      {`${t.hub.search} · ${l.label}`}
                    </a>
                  ),
                )}
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">{t.hub.affiliateNote}</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input className="input" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder={t.hub.extraPh} maxLength={500} />
          <button type="button" className="btn-ghost shrink-0" onClick={more} disabled={pending}>
            <RefreshCw size={16} className={pending ? "animate-spin" : ""} aria-hidden />
            {t.hub.moreIdeas}
          </button>
        </div>
      </section>

    </>
  );
}

/** Downscale a picture in the browser: cheaper to send and to analyse, and drops hidden camera data. */
async function shrink(file: File): Promise<File> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.8));
  if (!blob) throw new Error("resize failed");
  return new File([blob], "shot.jpg", { type: "image/jpeg" });
}

/** The customer adds screenshots of a loved one's profile; we suggest gifts and keep nothing. */
export function ProfileGifts({ personId, name, demo }: { personId: number; name: string; demo: boolean }) {
  const t = useT();
  const [files, setFiles] = useState<File[]>([]);
  const [res, setRes] = useState<ShotsResult | null>(null);
  const [pending, start] = useTransition();
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);
  const go = () =>
    start(async () => {
      try {
        const fd = new FormData();
        for (const f of await Promise.all(files.map(shrink))) fd.append("shots", f);
        const r = await giftsFromScreenshots(personId, "", fd);
        setRes(r);
        if (r.gifts) setFiles([]);
      } catch (e) {
        console.error("shots failed", e);
        setRes({ error: "generic" });
      }
    });
  const err = res?.error === "badFiles" ? t.hub.shotsBad : res?.error === "noKey" ? t.hub.shotsNoKey : res?.error === "limit" ? t.hub.shotsLimit : res?.error === "busy" ? t.hub.shotsBusy : res?.error ? t.hub.shotsFail : null;
  return (
    <section id="shots" className="card scroll-mt-24" data-testid="profile-gifts">
      <h2 className={h2}>{t.hub.shotsTitle}</h2>
      <p className="mt-1 text-sm text-muted">{t.hub.shotsLead(name)}</p>
      <p className="mt-2 rounded-2xl bg-soft/50 p-3 text-xs text-muted">{demo ? t.hub.shotsDemo : t.hub.shotsPrivacy}</p>
      <label className="btn-ghost mt-3 w-full cursor-pointer">
        {t.hub.shotsAdd}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          data-testid="shots-input"
          onChange={(e) => {
            const added = Array.from(e.target.files ?? []);
            setFiles((f) => [...f, ...added].slice(0, 10));
            e.target.value = "";
            setRes(null);
          }}
        />
      </label>
      <p className="mt-1 text-xs text-muted">{files.length ? `${files.length} / 10` : t.hub.shotsMax}</p>
      {files.length > 0 && (
        <ul className="mt-3 grid grid-cols-5 gap-2" data-testid="shots-previews">
          {previews.map((src, i) => (
            <li key={src} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="aspect-[3/4] w-full rounded-xl border border-soft object-cover" />
              <button
                type="button"
                aria-label={t.hub.shotsRemove}
                className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full bg-ink text-sm font-bold text-white"
                onClick={() => setFiles((f) => f.filter((_, j) => j !== i))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="btn-primary mt-3 w-full" onClick={go} disabled={pending || files.length === 0}>
        {pending ? t.hub.shotsWait : t.hub.shotsGo}
      </button>
      {err && <p className="mt-2 text-sm font-semibold text-red-700" role="alert">{err}</p>}
      {res?.gifts && (
        <ul className="mt-4 space-y-3">
          {res.gifts.map((g) => (
            <li key={g.title} className="rounded-2xl bg-soft/50 p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-extrabold">{g.title}</p>
                <span className="pill shrink-0">{g.priceRange}</span>
              </div>
              <p className="mt-1 text-sm text-muted">{g.why}</p>
              {g.links[0] && (
                <a href={g.links[0].url} target="_blank" rel="sponsored noopener" className="btn-primary mt-3 min-h-10 px-4 py-2 text-sm">
                  <ExternalLink size={15} aria-hidden />
                  {`${g.links[0].label === "Google" ? t.hub.search : t.hub.shop} · ${g.links[0].label}`}
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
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
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  const same = (a: number[], b: number[]) => a.length === b.length && a.every((d) => b.includes(d));
  const changed = !same(days, saved);
  const toggle = (d: number) => {
    setError(false);
    setDays((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]));
  };
  return (
    <section id="remind" className="card scroll-mt-24">
      <h2 className={h2}>{t.hub.remind(name)}</h2>
      <p className="mt-1 text-sm text-muted">{t.hub.remindLead}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {t.hub.remindOptions.map(([d, label]) => {
          const on = days.includes(d);
          return (
            <button
              key={d}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(d)}
              className={`chip gap-1.5 ${on ? "!border-accent !bg-soft !text-on-soft" : "text-muted"}`}
            >
              <span aria-hidden className={`flex h-4 w-4 items-center justify-center rounded-full border text-[10px] leading-none ${on ? "border-accent bg-accent text-on-accent" : "border-line"}`}>
                {on ? "✓" : ""}
              </span>
              {label}
            </button>
          );
        })}
      </div>
      <div className="mt-5 border-t border-line pt-4">
        <button
          type="button"
          disabled={pending || (!changed && !error)}
          className={`flex min-h-12 w-full items-center justify-center rounded-2xl px-5 text-base font-extrabold transition ${
            changed || error ? "bg-ink text-surface hover:opacity-90" : "bg-green-100 text-green-800"
          } disabled:cursor-default`}
          onClick={() => {
            if (!days.length) return setError(true);
            start(async () => {
              const r = await setPersonRemindDays(personId, days);
              if (r.ok) {
                setSaved(days);
                setError(false);
              } else setError(true);
            });
          }}
        >
          {pending ? "…" : changed || error ? t.hub.saveChanges : `✓ ${t.hub.savedShort}`}
        </button>
        {error && (
          <p className="mt-2 text-center text-sm font-bold text-red-500" role="alert">
            {t.hub.remindNone}
          </p>
        )}
      </div>
    </section>
  );
}

/** Calm tabs: one thing at a time. Opens the tab named in the link (#gifts, #wishes…). */
export function PersonTabs({ panels }: { panels: { id: string; label: string; content: React.ReactNode }[] }) {
  const ids = panels.map((p) => p.id);
  const hash = useSyncExternalStore(
    (cb) => {
      window.addEventListener("hashchange", cb);
      return () => window.removeEventListener("hashchange", cb);
    },
    () => window.location.hash.slice(1),
    () => "",
  );
  const [picked, setPicked] = useState<string | null>(null);
  const active = picked ?? (ids.includes(hash) ? hash : ids[0]);
  return (
    <div>
      <div role="tablist" className="grid grid-cols-4 gap-1 rounded-full bg-surface p-1 shadow-sm">
        {panels.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            id={`tab-${p.id}`}
            aria-selected={active === p.id}
            aria-controls={`panel-${p.id}`}
            onClick={() => {
              setPicked(p.id);
              history.replaceState(null, "", `#${p.id}`);
            }}
            className={`min-h-11 truncate rounded-full px-1 text-[13px] font-extrabold transition sm:text-sm ${active === p.id ? "bg-ink text-bg" : "text-muted hover:text-ink"}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      {panels.map((p) => (
        <div key={p.id} role="tabpanel" id={`panel-${p.id}`} aria-labelledby={`tab-${p.id}`} hidden={active !== p.id} className="mt-3 space-y-5">
          {p.content}
        </div>
      ))}
    </div>
  );
}

export function PlanCard({ plan, title }: { plan: { title: string; details: string }[]; title: string }) {
  if (!plan.length) return null;
  return (
    <section className="card">
      <h2 className={h2}>{title}</h2>
      <ul className="mt-3 space-y-2">
        {plan.map((p) => (
          <li key={p.title} className="rounded-2xl bg-soft/50 p-4">
            <p className="font-extrabold">{p.title}</p>
            <p className="mt-1 text-sm text-muted">{p.details}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
