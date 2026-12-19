import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Geist } from "next/font/google";
import { getCurrentUser } from "@/lib/dal";
import { logout } from "@/app/actions/auth";
import { BottomNav, InstallButton, ServiceWorker } from "@/components/pwa";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  title: "Birthday Buddy",
  description: "Never forget a loved one's birthday. Reminders by email, Telegram, notification, text or call.",
  applicationName: "Birthday Buddy",
  appleWebApp: { capable: true, title: "Birthdays", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="sticky top-0 z-20 border-b border-line bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur">
          <nav className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
            <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-2 font-semibold">
              <span aria-hidden>🎂</span> Birthday Buddy
            </Link>
            {user ? (
              <div className="flex items-center gap-1 text-sm">
                <InstallButton className="rounded-full px-3 py-2 text-muted hover:text-ink" label="Install" />
                <Link href="/dashboard" className="hidden rounded-full px-3 py-2 text-muted hover:text-ink sm:block">Birthdays</Link>
                <Link href="/settings" className="hidden rounded-full px-3 py-2 text-muted hover:text-ink sm:block">Settings</Link>
                <form action={logout} className="hidden sm:block">
                  <button className="rounded-full px-3 py-2 text-muted hover:text-ink">Log out</button>
                </form>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-sm">
                <Link href="/login" className="rounded-full px-3 py-2 text-muted hover:text-ink">Log in</Link>
                <Link href="/signup" className="btn-primary px-4 py-2">Sign up</Link>
              </div>
            )}
          </nav>
        </header>
        <main className={`flex-1 ${user ? "pb-24 sm:pb-0" : ""}`}>{children}</main>
        {user && <BottomNav />}
        <ServiceWorker />
      </body>
    </html>
  );
}
