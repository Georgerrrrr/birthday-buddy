import { eq } from "drizzle-orm";
import { ChevronRight, Smartphone } from "lucide-react";
import { db } from "@/db";
import { passkeys, pushSubscriptions } from "@/db/schema";
import { logout } from "@/app/actions/auth";
import { TestReminder } from "@/components/channel-connect";
import { LanguageSegment } from "@/components/lang-switch";
import { MyName } from "@/components/my-name";
import { PasskeySettings } from "@/components/passkey";
import { LoudTips } from "@/components/loud-tips";
import { InstallButton } from "@/components/pwa";
import { SettingsForm } from "@/components/settings-form";
import { ThemePicker } from "@/components/theme-button";
import { parseReminderDays } from "@/lib/birthdays";
import { requireUser } from "@/lib/dal";
import { getDict } from "@/lib/i18n/server";
import { providers } from "@/lib/notify";
import { getTheme } from "@/lib/theme/server";
import { THEMES_ENABLED } from "@/lib/theme/themes";

export default async function SettingsPage() {
  const user = await requireUser();
  const { t } = await getDict();
  const theme = await getTheme(user.theme);
  const zones = Intl.supportedValuesOf("timeZone");
  const timezones = zones.includes(user.timezone) ? zones : [user.timezone, ...zones];
  const devices = await db.$count(pushSubscriptions, eq(pushSubscriptions.userId, user.id));
  const available = providers();
  const keys = (await db.select({ id: passkeys.id, name: passkeys.name }).from(passkeys).where(eq(passkeys.userId, user.id)));

  return (
    <div className="mx-auto max-w-xl px-4 pt-6 pb-10">
      <title>{`${t.ui.settings} · Birthday Buddy`}</title>
      <h1 className="text-3xl font-extrabold tracking-tight">{t.ui.settings}</h1>

      <MyName name={user.name} />

      {THEMES_ENABLED && (
        <section className="mt-6">
          <h2 className="text-lg font-extrabold">{t.ui.theme}</h2>
          <div className="mt-3"><ThemePicker initial={theme} /></div>
        </section>
      )}

      <div className="mt-8">
        <SettingsForm
          timezones={timezones}
          push={{ vapidKey: available.push ? process.env.VAPID_PUBLIC_KEY! : null, devices }}
          phoneChannels={available.sms}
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

      <PasskeySettings items={keys} />

      <div className="mt-8">
        <TestReminder />
      </div>

      <LoudTips t={t} vapidKey={available.push ? process.env.VAPID_PUBLIC_KEY! : null} />

      <section className="mt-8">
        <h2 className="text-lg font-extrabold">{t.ui.language}</h2>
        <div className="mt-3"><LanguageSegment /></div>
      </section>

      <InstallButton
        label={t.ui.installRow}
        className="card mt-8 flex w-full items-center gap-3 p-4 text-left font-extrabold sm:p-4"
        icon={<Smartphone size={22} className="text-accent" aria-hidden />}
        trailing={<ChevronRight size={20} className="ml-auto text-muted" aria-hidden />}
      />

      <form action={logout} className="mt-8 text-center">
        <button className="min-h-11 px-4 text-sm font-bold text-muted hover:text-ink">{t.nav.logout}</button>
      </form>
    </div>
  );
}
