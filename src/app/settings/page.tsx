import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { PushConnect, TelegramConnect, TestReminder } from "@/components/channel-connect";
import { SettingsForm } from "@/components/settings-form";
import { parseReminderDays } from "@/lib/birthdays";
import { requireUser } from "@/lib/dal";
import { providers } from "@/lib/notify";

export const metadata = { title: "Settings · Birthday Buddy" };

export default async function SettingsPage() {
  const user = await requireUser();
  const zones = Intl.supportedValuesOf("timeZone");
  const timezones = zones.includes(user.timezone) ? zones : [user.timezone, ...zones];
  const devices = await db.$count(pushSubscriptions, eq(pushSubscriptions.userId, user.id));
  const available = providers();

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <h1 className="font-display text-4xl font-semibold">Reminder settings</h1>
      <p className="mt-1 text-muted">Choose how and when Birthday Buddy reaches you.</p>

      <section className="card mt-8 space-y-3">
        <h2 className="font-display text-xl font-semibold">Connect your devices</h2>
        <PushConnect vapidKey={available.push ? process.env.VAPID_PUBLIC_KEY! : null} deviceCount={devices} />
        <TelegramConnect available={available.telegram} connected={Boolean(user.telegramChatId)} />
      </section>

      <div className="mt-8">
        <SettingsForm
          timezones={timezones}
          user={{
            email: user.email,
            phone: user.phone,
            timezone: user.timezone,
            notifyEmail: user.notifyEmail,
            notifySms: user.notifySms,
            notifyCall: user.notifyCall,
            notifyPush: user.notifyPush,
            notifyTelegram: user.notifyTelegram,
            reminderDays: parseReminderDays(user.reminderDays),
          }}
        />
      </div>

      <div className="mt-8">
        <TestReminder />
      </div>
    </div>
  );
}
