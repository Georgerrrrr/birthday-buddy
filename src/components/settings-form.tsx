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
};

function Row({ name, checked, title, hint, free, children }: {
  name: string; checked: boolean; title: string; hint?: string; free?: string; children?: React.ReactNode;
}) {
  return (
    <div className="py-4">
      <label className="flex cursor-pointer items-center justify-between gap-4">
        <span>
          <span className="font-medium">{title}</span>
          {free && <span className="ml-2 text-xs text-emerald-700">{free}</span>}
          {hint && <span className="block text-sm text-muted">{hint}</span>}
        </span>
        <input type="checkbox" name={name} defaultChecked={checked} className="h-5 w-5 shrink-0 accent-black" />
      </label>
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}

export function SettingsForm({ user, timezones, push, telegram }: Props) {
  const t = useT();
  const s = t.settings;
  const [state, action, pending] = useActionState(updateSettings, undefined);
  const [phoneNeeded, setPhoneNeeded] = useState(user.notifySms || user.notifyCall);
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
        setPhoneNeeded((f.elements.namedItem("notifySms") as HTMLInputElement).checked || (f.elements.namedItem("notifyCall") as HTMLInputElement).checked);
      }}
      className="space-y-8"
    >
      <section>
        <h2 className="font-semibold">{s.how}</h2>
        <div className="mt-2 divide-y divide-line">
          <Row name="notifyEmail" checked={user.notifyEmail} title={s.email} hint={s.emailTo(user.email)} free={s.free} />
          <Row name="notifyPush" checked={user.notifyPush} title={s.push} hint={s.pushLead} free={s.free}>
            <PushConnect vapidKey={push.vapidKey} deviceCount={push.devices} />
          </Row>
          <Row name="notifyTelegram" checked={user.notifyTelegram} title={s.telegram} hint={telegram.connected ? undefined : s.telegramLead} free={s.free}>
            <TelegramConnect available={telegram.available} connected={telegram.connected} />
          </Row>
          <Row name="notifySms" checked={user.notifySms} title={s.sms} hint={s.smsHint} />
          <Row name="notifyCall" checked={user.notifyCall} title={s.call} hint={s.callHint} />
        </div>
        <div className={phoneNeeded || err("phone") ? "mt-2" : "mt-2 hidden"}>
          <label className="label" htmlFor="phone">{s.phone}</label>
          <input id="phone" name="phone" type="tel" className="input" defaultValue={user.phone ?? ""} placeholder="+359 888 123 456" />
          {err("phone") ? <p className="error">{err("phone")}</p> : <p className="mt-1 text-xs text-muted">{s.phoneHelp}</p>}
        </div>
      </section>

      <section>
        <h2 className="font-semibold">{s.when}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {DAYS.map((d) => (
            <label key={d} className="cursor-pointer rounded-full border border-line px-4 py-2 text-sm has-checked:border-ink has-checked:bg-ink has-checked:text-white">
              <input type="checkbox" name="reminderDays" value={d} defaultChecked={user.reminderDays.includes(d)} className="sr-only" />
              {s.dayOptions[d]}
            </label>
          ))}
        </div>
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-muted">{s.timezone}: {user.timezone.replaceAll("_", " ")}</summary>
          <select id="timezone" name="timezone" aria-label={s.timezone} className="input mt-2" defaultValue={user.timezone}>
            {timezones.map((tz) => <option key={tz} value={tz}>{tz.replaceAll("_", " ")}</option>)}
          </select>
          <p className="mt-1 text-xs text-muted">{err("timezone") ?? s.timezoneHelp}</p>
        </details>
      </section>

      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>{pending ? s.saving : s.save}</button>
        {state?.message && <p className="text-sm text-emerald-700" role="status">{s.saved}</p>}
      </div>
    </form>
  );
}
