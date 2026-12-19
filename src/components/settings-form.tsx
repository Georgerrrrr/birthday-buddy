"use client";

import { startTransition, useActionState } from "react";
import { updateSettings } from "@/app/actions/people";

const DAY_OPTIONS = [
  [14, "2 weeks before"],
  [7, "1 week before"],
  [3, "3 days before"],
  [1, "The day before"],
  [0, "On the day"],
] as const;

export function SettingsForm({
  user,
  timezones,
}: {
  user: {
    phone: string | null;
    timezone: string;
    notifyEmail: boolean;
    notifySms: boolean;
    notifyCall: boolean;
    notifyPush: boolean;
    notifyTelegram: boolean;
    reminderDays: number[];
    email: string;
  };
  timezones: string[];
}) {
  const [state, action, pending] = useActionState(updateSettings, undefined);
  const err = (k: string) => state?.errors?.[k]?.[0];

  return (
    <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }} className="space-y-8">
      <section className="card space-y-4">
        <h2 className="font-display text-xl font-semibold">How should we remind you?</h2>
        <label className="flex items-start gap-3 rounded-2xl border border-line p-4 has-checked:border-rose has-checked:bg-rose/5">
          <input type="checkbox" name="notifyEmail" defaultChecked={user.notifyEmail} className="mt-1 accent-rose" />
          <span><b>📧 Email</b> <span className="rounded-full bg-mint px-2 py-0.5 text-xs">Free</span><br /><span className="text-sm text-muted">To {user.email}</span></span>
        </label>
        <label className="flex items-start gap-3 rounded-2xl border border-line p-4 has-checked:border-rose has-checked:bg-rose/5">
          <input type="checkbox" name="notifyPush" defaultChecked={user.notifyPush} className="mt-1 accent-rose" />
          <span><b>🔔 Browser notifications</b> <span className="rounded-full bg-mint px-2 py-0.5 text-xs">Free</span><br /><span className="text-sm text-muted">On devices you turned on above</span></span>
        </label>
        <label className="flex items-start gap-3 rounded-2xl border border-line p-4 has-checked:border-rose has-checked:bg-rose/5">
          <input type="checkbox" name="notifyTelegram" defaultChecked={user.notifyTelegram} className="mt-1 accent-rose" />
          <span><b>✈️ Telegram</b> <span className="rounded-full bg-mint px-2 py-0.5 text-xs">Free</span><br /><span className="text-sm text-muted">Once connected above</span></span>
        </label>
        <label className="flex items-start gap-3 rounded-2xl border border-line p-4 has-checked:border-rose has-checked:bg-rose/5">
          <input type="checkbox" name="notifySms" defaultChecked={user.notifySms} className="mt-1 accent-rose" />
          <span><b>💬 Text message</b><br /><span className="text-sm text-muted">An SMS to your phone</span></span>
        </label>
        <label className="flex items-start gap-3 rounded-2xl border border-line p-4 has-checked:border-rose has-checked:bg-rose/5">
          <input type="checkbox" name="notifyCall" defaultChecked={user.notifyCall} className="mt-1 accent-rose" />
          <span><b>📞 Phone call</b><br /><span className="text-sm text-muted">A short automated call on the birthday itself</span></span>
        </label>
        <div>
          <label className="label" htmlFor="phone">Phone number</label>
          <input id="phone" name="phone" type="tel" className="input" defaultValue={user.phone ?? ""} placeholder="+1 555 123 4567" />
          {err("phone") ? <p className="error">{err("phone")}</p> : <p className="mt-1 text-xs text-muted">Needed for texts and calls. Include your country code.</p>}
        </div>
      </section>

      <section className="card space-y-4">
        <h2 className="font-display text-xl font-semibold">When?</h2>
        <div className="flex flex-wrap gap-2">
          {DAY_OPTIONS.map(([d, label]) => (
            <label key={d} className="cursor-pointer rounded-full border border-line px-4 py-2 text-sm has-checked:border-rose has-checked:bg-rose has-checked:text-white">
              <input type="checkbox" name="reminderDays" value={d} defaultChecked={user.reminderDays.includes(d)} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
        <div>
          <label className="label" htmlFor="timezone">Your time zone</label>
          <select id="timezone" name="timezone" className="input" defaultValue={user.timezone}>
            {timezones.map((tz) => <option key={tz} value={tz}>{tz.replaceAll("_", " ")}</option>)}
          </select>
          {err("timezone") ? <p className="error">{err("timezone")}</p> : <p className="mt-1 text-xs text-muted">Reminders are sent from 9 AM your time.</p>}
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Save settings"}</button>
        {state?.message && <p className="text-sm text-emerald-700" role="status">{state.message}</p>}
      </div>
    </form>
  );
}
