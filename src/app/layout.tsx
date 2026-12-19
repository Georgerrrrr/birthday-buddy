import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Geist } from "next/font/google";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/dal";
import { logout } from "@/app/actions/auth";
import { BottomNav, InstallButton, ServiceWorker } from "@/components/pwa";
import { LangSwitch } from "@/components/lang-switch";
import { I18nProvider } from "@/lib/i18n/client";
import { getDict } from "@/lib/i18n/server";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "cyrillic"] });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return {
    title: "Birthday Buddy",
    description: t.home.lead,
    applicationName: "Birthday Buddy",
    appleWebApp: { capable: true, title: "Birthday Buddy", statusBarStyle: "default" },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  const { locale, t } = await getDict();
  // Reminders follow the language the person uses the site in.
  if (user && user.locale !== locale) {
    await db.update(users).set({ locale }).where(eq(users.id, user.id));
  }
  return (
    <html lang={locale} className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <I18nProvider locale={locale}>
          <header className="sticky top-0 z-20 border-b border-line bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur">
            <nav className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
              <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-2 font-semibold whitespace-nowrap">
                <span aria-hidden>🎂</span> Birthday Buddy
              </Link>
              <div className="flex items-center gap-0.5 text-sm whitespace-nowrap">
                <LangSwitch />
                {user ? (
                  <>
                    <InstallButton className="rounded-full px-3 py-2 text-muted hover:text-ink" label={t.nav.install} />
                    <Link href="/dashboard" className="hidden rounded-full px-3 py-2 text-muted hover:text-ink sm:block">{t.nav.birthdays}</Link>
                    <Link href="/settings" className="hidden rounded-full px-3 py-2 text-muted hover:text-ink sm:block">{t.nav.settings}</Link>
                    <form action={logout} className="hidden sm:block">
                      <button className="rounded-full px-3 py-2 text-muted hover:text-ink">{t.nav.logout}</button>
                    </form>
                  </>
                ) : (
                  <>
                    <Link href="/login" className="rounded-full px-3 py-2 text-muted hover:text-ink">{t.nav.login}</Link>
                    <Link href="/signup" className="btn-primary px-4 py-2">{t.nav.signup}</Link>
                  </>
                )}
              </div>
            </nav>
          </header>
          <main className="flex-1">{children}</main>
          <footer className={`border-t border-line ${user ? "pb-24 sm:pb-0" : ""}`}>
            <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 py-6 text-sm text-muted">
              <span>© {new Date().getFullYear()} Birthday Buddy</span>
              <Link href="/privacy" className="hover:text-ink">{t.nav.privacy}</Link>
              <Link href="/terms" className="hover:text-ink">{t.nav.terms}</Link>
            </div>
          </footer>
          {user && <BottomNav />}
          <ServiceWorker />
        </I18nProvider>
      </body>
    </html>
  );
}
