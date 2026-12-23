"use client";

import { startTransition, useActionState, useState } from "react";
import { updateSettings } from "@/app/actions/people";
import { useT } from "@/lib/i18n/client";
import { errorText } from "@/lib/i18n/dict";
import { PushConnect, TelegramConnect } from "./channel-connect";

const DAYS = [14, 7, 3, 1, 0];

type Props = {
  user: {
    email: string;
    phone: string | null;
    timezone: string;
    notifyEmail: boolean;
    notifySms: boolean;
    notifyCall: boolean;
    notifyPush: boolean;
    notifyTelegram: boolean;
    reminderDays: number[];
  };
  timezones: string[];
  push: { vapidKey: string | null; devices: number };
  telegram: { available: boolean; connected: boolean };
  /** Twilio is set up on this server, so SMS and calls really go out. */
  phoneChannels: boolean;
};

function Row({ name, checked, title, hint, free, disabled, children }: {
  name: string; checked: boolean; title: string; hint?: string; free?: string; disabled?: boolean; children?: React.ReactNode;
}) {
  return (
    <div className="px-4 py-3.5">
      <label className={`flex min-h-11 items-center justify-between gap-4 ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
        <span className="min-w-0">
          <span className="font-extrabold">{title}</span>
          {free && <span className="pill ml-2 align-middle">{free}</span>}
          {hint && <span className="mt-0.5 block text-sm text-muted">{hint}</span>}
        </span>
        <input
          type="checkbox"
          name={name}
          defaultChecked={disabled ? false : checked}
          disabled={disabled}
          aria-label={title}
          className="relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-line transition before:absolute before:top-1 before:left-1 before:h-5 before:w-5 before:rounded-full before:bg-surface before:shadow before:transition checked:bg-accent checked:before:translate-x-5 focus-visible:outline-2 focus-visible:outline-accent"
        />
      </label>
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}

export function SettingsForm({ user, timezones, push, telegram, phoneChannels }: Props) {
  const t = useT();
  const s = t.settings;
  const [state, action, pending] = useActionState(updateSettings, undefined);
  const [phoneNeeded, setPhoneNeeded] = useState(phoneChannels && (user.notifySms || user.notifyCall));
  const err = (k: string) => errorText(t, state?.errors?.[k]?.[0]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      onChange={(e) => {
        const f = e.currentTarget;
        if (phoneChannels) setPhoneNeeded((f.elements.namedItem("notifySms") as HTMLInputElement).checked || (f.elements.namedItem("notifyCall") as HTMLInputElement).checked);
      }}
      className="space-y-8"
    >
      <section id="notify" className="scroll-mt-24">
        <h2 className="text-lg font-extrabold">{t.ui.howToRemind}</h2>
        <div className="card mt-3 divide-y divide-line overflow-hidden p-0 sm:p-0">
          <Row name="notifyEmail" checked={user.notifyEmail} title={s.email} hint={s.emailTo(user.email)} free={t.ui.free} />
          <Row name="notifyPush" checked={user.notifyPush} title={s.push} hint={s.pushLead} free={t.ui.free}>
            <PushConnect vapidKey={push.vapidKey} deviceCount={push.devices} />
          </Row>
          {(telegram.available || telegram.connected) && (
            <Row name="notifyTelegram" checked={user.notifyTelegram} title={s.telegram} hint={telegram.connected ? undefined : s.telegramLead} free={t.ui.free}>
              <TelegramConnect available={telegram.available} connected={telegram.connected} />
            </Row>
          )}
          <Row name="notifySms" checked={user.notifySms} title={s.sms} hint={s.smsHint} free={phoneChannels ? t.ui.withPlus : t.ui.soon} disabled={!phoneChannels} />
          <Row name="notifyCall" checked={user.notifyCall} title={s.call} hint={s.callHint} free={phoneChannels ? t.ui.withPlus : t.ui.soon} disabled={!phoneChannels} />
        </div>
        <div className={phoneNeeded || err("phone") ? "mt-3" : "mt-3 hidden"}>
          <label className="label" htmlFor="phone">{s.phone}</label>
          <input id="phone" name="phone" type="tel" className="input" defaultValue={user.phone ?? ""} placeholder="+359 888 123 456" />
          {err("phone") ? <p className="error">{err("phone")}</p> : <p className="mt-1 text-xs text-muted">{s.phoneHelp}</p>}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-extrabold">{s.when}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {DAYS.map((d) => (
            <label key={d} className="chip cursor-pointer has-checked:border-accent has-checked:bg-accent has-checked:text-on-accent">
              <input type="checkbox" name="reminderDays" value={d} defaultChecked={user.reminderDays.includes(d)} className="sr-only" />
              {s.dayOptions[d]}
            </label>
          ))}
        </div>
        <details className="mt-4 text-sm">
          <summary className="min-h-11 cursor-pointer py-2 text-muted">{s.timezone}: {user.timezone.replaceAll("_", " ")}</summary>
          <select id="timezone" name="timezone" aria-label={s.timezone} className="input mt-2" defaultValue={user.timezone}>
            {timezones.map((tz) => <option key={tz} value={tz}>{tz.replaceAll("_", " ")}</option>)}
          </select>
          <p className="mt-1 text-xs text-muted">{err("timezone") ?? s.timezoneHelp}</p>
        </details>
      </section>

      <div className="flex items-center gap-3">
        <button className="btn-primary h-[54px] flex-1 text-base sm:flex-none sm:px-10" disabled={pending}>{pending ? s.saving : s.save}</button>
        {state?.message && <p className="text-sm text-green-600" role="status">{s.saved}</p>}
      </div>
    </form>
  );
}
