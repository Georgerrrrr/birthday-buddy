"use client";

import { BellRing, Check, Mail, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { sendTestReminder } from "@/app/actions/channels";
import { subscribePush } from "@/components/channel-connect";
import { LoudSetup } from "@/components/loud-setup";
import { useT } from "@/lib/i18n/client";

const KEY = "bb-first-test";

/** After the first birthday is added: offer a real sample reminder right away, once. */
export function FirstReminderPrompt({ name, email, vapidKey, demo = false }: { name: string; email: string; vapidKey: string | null; demo?: boolean }) {
  const t = useT().ui.first;
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"ask" | "sending" | "done">("ask");
  const [phone, setPhone] = useState<"sent" | "no" | "denied" | "failed" | null>(null);
  const [mail, setMail] = useState<"sent" | "failed" | null>(null);
  const [setup, setSetup] = useState(false);
  const ts = useT().ui.setup;

  useEffect(() => {
    if (demo || localStorage.getItem(KEY)) return;
    const id = window.setTimeout(() => setOpen(true), 1400); // after the confetti
    return () => window.clearTimeout(id);
  }, [demo]);

  if (!open)
    return demo ? (
      <section className="mt-5 rounded-card bg-hero p-5 text-on-hero shadow-lg">
        <div className="flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white/20"><BellRing size={24} aria-hidden /></span>
          <div>
            <p className="text-lg font-extrabold">{t.demoTitle}</p>
            <p className="text-sm opacity-90">{t.demoLead}</p>
          </div>
        </div>
        <button
          type="button"
          className="btn mt-4 h-[52px] w-full bg-hero-b1 text-base text-on-hero-b1 hover:brightness-105"
          onClick={() => {
            setStep("ask");
            setOpen(true);
          }}
        >
          {t.demoButton}
        </button>
      </section>
    ) : null;
  const close = () => {
    if (!demo) localStorage.setItem(KEY, "1");
    setOpen(false);
  };

  const go = async () => {
    setStep("sending");
    let push: "on" | "denied" | "off" | "unsupported" = "unsupported";
    try {
      if (vapidKey) push = await subscribePush(vapidKey);
    } catch {
      push = "off";
    }
    try {
      const { results } = await sendTestReminder();
      const p = results.find((r) => r.channel === "push");
      const e = results.find((r) => r.channel === "email");
      setPhone(push === "denied" ? "denied" : push !== "on" ? "no" : p?.status === "sent" ? "sent" : "failed");
      setMail(e && e.status !== "failed" ? "sent" : "failed");
    } catch {
      setPhone((x) => x ?? "failed");
      setMail("failed");
    }
    if (!demo) localStorage.setItem(KEY, "1");
    setStep("done");
  };

  const line = (ok: boolean, icon: React.ReactNode, text: string) => (
    <li className={`flex items-start gap-3 rounded-2xl p-3 ${ok ? "bg-soft text-on-soft" : "bg-bg text-muted"}`}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span className="text-sm font-bold">{text}</span>
      {ok && <Check size={18} className="ml-auto shrink-0" aria-hidden />}
    </li>
  );

  if (setup) return <LoudSetup vapidKey={vapidKey} onClose={() => { setSetup(false); close(); }} />;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
      <div role="dialog" aria-modal="true" aria-label={t.title(name)} className="animate-sheet w-full max-w-md rounded-t-[28px] bg-surface p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[28px]">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-accent text-on-accent">
          <BellRing size={30} className={step === "sending" ? "animate-pulse" : "animate-pop"} aria-hidden />
        </div>
        <h2 className="mt-4 text-center text-2xl leading-tight font-extrabold">{t.title(name)}</h2>
        {step !== "done" ? (
          <>
            <p className="mt-2 text-center text-muted">{step === "sending" ? t.askAllow : t.lead(email)}</p>
            <button type="button" className="btn-primary mt-6 h-[54px] w-full text-base" onClick={go} disabled={step === "sending"}>
              {step === "sending" ? t.sending : t.yes}
            </button>
            {step === "ask" && (
              <>
                <button type="button" className="mt-2 min-h-11 w-full text-sm font-bold text-muted" onClick={close}>{t.later}</button>
                <p className="text-center text-xs text-muted">{t.laterNote}</p>
              </>
            )}
          </>
        ) : (
          <>
            <ul className="mt-5 space-y-2" data-testid="first-results">
              {line(phone === "sent", <Smartphone size={18} aria-hidden />, phone === "sent" ? t.phoneSent : phone === "denied" ? t.phoneDenied : phone === "no" ? t.phoneNo : t.failed)}
              {line(mail === "sent", <Mail size={18} aria-hidden />, mail === "sent" ? t.emailSent(email) : t.failed)}
            </ul>
            <button type="button" className="btn-primary mt-6 h-[54px] w-full text-base" onClick={close}>{t.done}</button>
            {phone === "sent" && (
              <button type="button" className="mt-2 min-h-11 w-full text-sm font-bold text-accent" onClick={() => setSetup(true)}>{ts.button}</button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
