import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { TestReminder } from "@/components/channel-connect";
import { SettingsForm } from "@/components/settings-form";
import { parseReminderDays } from "@/lib/birthdays";
import { requireUser } from "@/lib/dal";
import { getDict } from "@/lib/i18n/server";
import { providers } from "@/lib/notify";
import { logout } from "@/app/actions/auth";

export default async function SettingsPage() {
  const user = await requireUser();
  const { t } = await getDict();
  const zones = Intl.supportedValuesOf("timeZone");
  const timezones = zones.includes(user.timezone) ? zones : [user.timezone, ...zones];
  const devices = await db.$count(pushSubscriptions, eq(pushSubscriptions.userId, user.id));
  const available = providers();

  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <title>{`${t.settings.title} · Birthday Buddy`}</title>
      <h1 className="text-2xl font-semibold">{t.settings.title}</h1>
      <p className="mt-1 text-muted">{t.settings.lead}</p>

      <div className="mt-8">
        <SettingsForm
          timezones={timezones}
          push={{ vapidKey: available.push ? process.env.VAPID_PUBLIC_KEY! : null, devices }}
          telegram={{ available: available.telegram, connected: Boolean(user.telegramChatId) }}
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

      <div className="mt-10">
        <TestReminder />
      </div>

      <form action={logout} className="mt-10 border-t border-line pt-6 sm:hidden">
        <button className="text-sm text-muted underline">{t.nav.logout}</button>
      </form>
    </div>
  );
}
