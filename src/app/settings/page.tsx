import { SettingsForm } from "@/components/settings-form";
import { parseReminderDays } from "@/lib/birthdays";
import { requireUser } from "@/lib/dal";

export const metadata = { title: "Settings · Birthday Buddy" };

export default async function SettingsPage() {
  const user = await requireUser();
  const zones = Intl.supportedValuesOf("timeZone");
  const timezones = zones.includes(user.timezone) ? zones : [user.timezone, ...zones];
  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <h1 className="font-display text-4xl font-semibold">Reminder settings</h1>
      <p className="mt-1 text-muted">Choose how and when Birthday Buddy reaches you.</p>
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
            reminderDays: parseReminderDays(user.reminderDays),
          }}
        />
      </div>
    </div>
  );
}
