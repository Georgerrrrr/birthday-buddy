"use client";

import { BellRing, Check, ChevronRight, X } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { sendTestReminder } from "@/app/actions/channels";
import { subscribePush } from "@/components/channel-connect";
import { useT } from "@/lib/i18n/client";

type Platform = "ios" | "android" | "desktop";
type Phase = "ask" | "installios" | "denied" | "unsupported" | "test" | "heard" | "help";

function detect() {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const platform: Platform = ios ? "ios" : /Android/.test(ua) ? "android" : "desktop";
  const installed =
    window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return { platform, installed };
}

/**
 * A short guided pop-up: one tap for the permission a website can ask for, a real test
 * notification, and then only the phone settings that are still needed, one at a time.
 * (A website cannot switch on sound, "Do Not Disturb" access or importance itself.)
 */
export function LoudSetup({ vapidKey, onClose }: { vapidKey: string | null; onClose: () => void }) {
  const t = useT().ui.setup;
  // Only ever mounted after a tap, so reading the browser here is safe (never rendered on the server).
  const [{ platform, firstPhase }] = useState(() => {
    const d = detect();
    let firstPhase: Phase = "ask";
    if (d.platform === "ios" && !d.installed) firstPhase = "installios";
    else if (typeof Notification !== "undefined" && Notification.permission === "denied") firstPhase = "denied";
    else if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) firstPhase = "unsupported";
    return { platform: d.platform, firstPhase };
  });
  const [brave, setBrave] = useState(false);
  const [phase, setPhase] = useState<Phase>(firstPhase);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    (navigator as Navigator & { brave?: { isBrave: () => Promise<boolean> } }).brave?.isBrave().then(setBrave).catch(() => {});
  }, []);

  const steps: string[][] = [
    ...(platform === "android" ? [...t.android, ...(brave ? [t.brave] : [])] : platform === "ios" ? t.ios : t.desktop),
    ...(platform === "desktop" ? [] : [t.flash]),
  ];

  const allow = () =>
    start(async () => {
      if (!vapidKey) return setPhase("unsupported");
      try {
        const r = await subscribePush(vapidKey);
        setPhase(r === "on" ? "test" : r === "denied" ? "denied" : r === "unsupported" ? "unsupported" : "ask");
      } catch {
        setPhase("ask");
      }
    });

  const sendTest = () =>
    start(async () => {
      setFailed(false);
      try {
        const { results } = await sendTestReminder();
        const p = results.find((r) => r.channel === "push");
        if (p?.status === "sent") setPhase("heard");
        else setFailed(true);
      } catch {
        setFailed(true);
      }
    });

  const total = 3;
  const progress = phase === "ask" || phase === "installios" || phase === "denied" || phase === "unsupported" ? 1 : phase === "test" ? 2 : 3;

  const primary = "btn-primary mt-6 h-[54px] w-full text-base";
  const link = "mt-2 min-h-11 w-full text-sm font-bold text-muted";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
      <div role="dialog" aria-modal="true" aria-label={t.title} className="animate-sheet relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-surface p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[28px]">
        <button type="button" onClick={onClose} aria-label={t.close} className="absolute top-3 right-3 grid size-11 place-items-center rounded-full text-muted hover:text-ink">
          <X size={22} aria-hidden />
        </button>
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-accent text-on-accent">
          <BellRing size={30} className={pending ? "animate-pulse" : "animate-pop"} aria-hidden />
        </div>
        <p className="mt-3 text-center text-xs font-bold text-muted">{t.stepOf(progress, total)}</p>

        {phase === "ask" && (
          <>
            <h2 className="mt-2 text-center text-2xl leading-tight font-extrabold">{t.askTitle}</h2>
            <p className="mt-2 text-center text-muted">{t.askText}</p>
            <button type="button" className={primary} onClick={allow} disabled={pending}>{pending ? t.working : t.askButton}</button>
            <button type="button" className={link} onClick={onClose}>{t.skip}</button>
          </>
        )}

        {phase === "installios" && (
          <>
            <h2 className="mt-2 text-center text-2xl leading-tight font-extrabold">{t.installTitle}</h2>
            <p className="mt-2 text-center text-muted">{t.installText}</p>
            <button type="button" className={primary} onClick={onClose}>{t.done}</button>
          </>
        )}

        {phase === "denied" && (
          <>
            <h2 className="mt-2 text-center text-2xl leading-tight font-extrabold">{t.deniedTitle}</h2>
            <p className="mt-2 text-center text-muted">{t.deniedText}</p>
            <button type="button" className={primary} onClick={() => setPhase(typeof Notification !== "undefined" && Notification.permission === "granted" ? "test" : "ask")}>{t.deniedAgain}</button>
            <button type="button" className={link} onClick={onClose}>{t.skip}</button>
          </>
        )}

        {phase === "unsupported" && (
          <>
            <p className="mt-3 text-center text-muted">{t.unsupportedText}</p>
            <button type="button" className={primary} onClick={onClose}>{t.done}</button>
          </>
        )}

        {phase === "test" && (
          <>
            <h2 className="mt-2 text-center text-2xl leading-tight font-extrabold">{t.testTitle}</h2>
            <p className="mt-2 text-center text-muted">{t.testText}</p>
            {failed && <p className="mt-3 text-center text-sm font-bold text-red-500" role="alert">{t.testFailed}</p>}
            <button type="button" className={primary} onClick={sendTest} disabled={pending}>{pending ? t.working : t.testButton}</button>
            <button type="button" className={link} onClick={onClose}>{t.skip}</button>
          </>
        )}

        {phase === "heard" && (
          <>
            <h2 className="mt-2 text-center text-2xl leading-tight font-extrabold">{t.testSent}</h2>
            <button type="button" className={primary} onClick={onClose} data-testid="setup-yes">
              <Check size={20} className="mr-2" aria-hidden />{t.yes}
            </button>
            <button type="button" className="btn-ghost mt-2 h-[54px] w-full text-base" onClick={() => { setStep(0); setPhase("help"); }}>{t.no}</button>
          </>
        )}

        {phase === "help" && (
          <>
            <h2 className="mt-2 text-center text-xl leading-tight font-extrabold">{t.helpTitle}</h2>
            <p className="mt-1 text-center text-xs font-bold text-muted">{step + 1} / {steps.length}</p>
            <div className="mt-4 rounded-2xl bg-soft p-4 text-on-soft" data-testid="setup-step">
              <p className="font-extrabold">{steps[step][0]}</p>
              <p className="mt-1 text-sm">{steps[step][1]}</p>
            </div>
            {step < steps.length - 1 ? (
              <button type="button" className={primary} onClick={() => setStep(step + 1)}>
                {t.next}<ChevronRight size={20} className="ml-1" aria-hidden />
              </button>
            ) : (
              <button type="button" className={primary} onClick={() => { setPhase("test"); setFailed(false); }}>{t.again}</button>
            )}
            <button type="button" className={link} onClick={onClose}>{t.done}</button>
          </>
        )}
      </div>
    </div>
  );
}

/** The Settings entry: a button that opens the guided pop-up. */
export function LoudSetupButton({ vapidKey }: { vapidKey: string | null }) {
  const t = useT().ui.setup;
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn-primary mt-4 h-[52px] w-full text-base" onClick={() => setOpen(true)}>
        <BellRing size={20} className="mr-2" aria-hidden />{t.button}
      </button>
      {open && <LoudSetup vapidKey={vapidKey} onClose={() => setOpen(false)} />}
    </>
  );
}
