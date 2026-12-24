import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { Manrope, Nunito, Rubik } from "next/font/google";
import { Bell, Cake } from "lucide-react";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/dal";
import { LangSwitch } from "@/components/lang-switch";
import { BottomNav, TopNav } from "@/components/nav";
import { ServiceWorker } from "@/components/pwa";
import { MusicButton } from "@/components/music-button";
import { PushChime } from "@/components/push-chime";
import { UpdateWatcher } from "@/components/update-watcher";
import { buildId } from "@/lib/build-id";
import { ThemeButton } from "@/components/theme-button";
import { I18nProvider } from "@/lib/i18n/client";
import { getDict } from "@/lib/i18n/server";
import { getTheme } from "@/lib/theme/server";
import { THEME_META, THEMES_ENABLED } from "@/lib/theme/themes";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin", "cyrillic"], weight: ["400", "600", "700", "800"] });
const rubik = Rubik({ variable: "--font-rubik", subsets: ["latin", "cyrillic"], weight: ["400", "500", "600", "700", "800"], preload: false });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin", "cyrillic"], weight: ["400", "600", "700", "800"], preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getDict();
  const h = await headers();
  const path = h.get("x-site-path") ?? "/";
  const pub = ["/", "/namedays", "/privacy", "/terms"].includes(path) || /^\/(wishes|gift-ideas)(\/|$)/.test(path);
  const lp = (l: string) => (path === "/" ? `/${l}` : `/${l}${path}`);
  const forced = h.get("x-site-locale");
  return {
    ...(pub ? { alternates: { canonical: forced ? lp(locale) : path, languages: { bg: lp("bg"), en: lp("en"), "x-default": path } } } : {}),
    metadataBase: new URL(process.env.APP_URL ?? "https://birthdaybuddy.party"),
    title: { default: `Birthday Buddy - ${t.home.title}`, template: "%s | Birthday Buddy" },
    description: t.home.lead,
    applicationName: "Birthday Buddy",
    openGraph: { type: "website", siteName: "Birthday Buddy", title: `Birthday Buddy - ${t.home.title}`, description: t.home.lead, url: "/", locale: t.home.title.startsWith("Никога") ? "bg_BG" : "en_US" },
    twitter: { card: "summary", title: "Birthday Buddy", description: t.home.lead },
    appleWebApp: { capable: true, title: "Birthday Buddy", statusBarStyle: "default" },
    formatDetection: { telephone: false },
    other: { profitshareid: "1061c6419dd95ea337ed13b796f92468" },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const theme = await getTheme((await getCurrentUser())?.theme);
  return { themeColor: THEME_META[theme].bg, width: "device-width", initialScale: 1, viewportFit: "cover" };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  const { locale, t } = await getDict();
  const theme = await getTheme(user?.theme);
  // Reminders follow the language the person uses the site in; the theme follows them between devices.
  if (user && (user.locale !== locale || (THEMES_ENABLED && user.theme !== theme))) {
    await db.update(users).set(THEMES_ENABLED ? { locale, theme } : { locale }).where(eq(users.id, user.id));
  }
  return (
    <html lang={locale} data-theme={theme} className={`${nunito.variable} ${rubik.variable} ${manrope.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-bg font-sans text-ink">
        <I18nProvider locale={locale}>
          <header className="sticky top-0 z-20 border-b border-line bg-bg/95 pt-[env(safe-area-inset-top)] backdrop-blur">
            <nav className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
              <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-2.5 text-lg font-extrabold whitespace-nowrap">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-on-accent" aria-hidden><Cake size={22} strokeWidth={2.4} /></span>
                <span className="hidden sm:inline">Birthday Buddy</span>
              </Link>
              {user && <TopNav />}
              <div className="flex items-center gap-1.5 text-sm whitespace-nowrap">
                {!user && (
                  <Link href="/#how" className="hidden rounded-full px-3 py-2.5 font-bold text-muted hover:text-ink md:block">{t.ui.howItWorks}</Link>
                )}
                <LangSwitch />
                <MusicButton />
                {THEMES_ENABLED && <ThemeButton />}
                {user ? (
                  <Link href="/settings#notify" aria-label={t.ui.notifications} className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink transition hover:border-accent">
                    <Bell size={20} strokeWidth={2.2} aria-hidden />
                  </Link>
                ) : (
                  <>
                    <Link href="/login" className="btn-ghost hidden sm:inline-flex">{t.nav.login}</Link>
                    <Link href="/signup" className="btn-primary">{t.ui.startFree}</Link>
                  </>
                )}
              </div>
            </nav>
          </header>
          <main className="flex-1">{children}</main>
          <footer className={`border-t border-line ${user ? "pb-[100px] md:pb-0" : ""}`}>
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 py-6 text-sm text-muted">
              <span>© {new Date().getFullYear()} Birthday Buddy</span>
              {!user && <Link href="/login" className="hover:text-ink sm:hidden">{t.nav.login}</Link>}
              <Link href="/wishes" className="hover:text-ink">{locale === "bg" ? "Пожелания" : "Wishes"}</Link>
              <Link href="/namedays" className="hover:text-ink">{locale === "bg" ? "Именни дни" : "Name days"}</Link>
              <Link href="/gift-ideas" className="hover:text-ink">{locale === "bg" ? "Идеи за подарък" : "Gift ideas"}</Link>
              <Link href="/privacy" className="hover:text-ink">{t.nav.privacy}</Link>
              <Link href="/terms" className="hover:text-ink">{t.nav.terms}</Link>
            </div>
          </footer>
          {user && <BottomNav />}
          <ServiceWorker />
          <UpdateWatcher build={buildId()} />
        </I18nProvider>
        <PushChime />
      </body>
    </html>
  );
}
