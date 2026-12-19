import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Fraunces, Geist } from "next/font/google";
import { getCurrentUser } from "@/lib/dal";
import { logout } from "@/app/actions/auth";
import { BottomNav, InstallButton, ServiceWorker } from "@/components/pwa";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Birthday Buddy: never forget a loved one's birthday",
  description:
    "Add the birthdays of the people you love. We remind you by email, text or phone call, and help you make the day special.",
  applicationName: "Birthday Buddy",
  appleWebApp: { capable: true, title: "Birthdays", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#fffaf3",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  return (
    <html lang="en" className={`${geistSans.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="sticky top-0 z-20 border-b border-line/70 bg-cream/85 pt-[env(safe-area-inset-top)] backdrop-blur">
          <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-5 sm:py-3.5">
            <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-2">
              <span className="text-xl sm:text-2xl" aria-hidden>🎂</span>
              <span className="font-display text-lg font-semibold tracking-tight whitespace-nowrap sm:text-xl">Birthday Buddy</span>
            </Link>
            {user ? (
              <div className="flex items-center text-sm whitespace-nowrap sm:gap-2">
                <InstallButton className="btn-ghost mr-1 px-3 py-1.5 text-xs sm:text-sm" label="Install" />
                <Link href="/dashboard" className="hidden rounded-full px-3 py-2 hover:bg-white sm:block">Dashboard</Link>
                <Link href="/settings" className="hidden rounded-full px-3 py-2 hover:bg-white sm:block">Settings</Link>
                <form action={logout}>
                  <button className="rounded-full px-3 py-2 text-muted hover:bg-white hover:text-ink">Log out</button>
                </form>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-sm whitespace-nowrap sm:gap-2">
                <Link href="/login" className="rounded-full px-3 py-2 font-medium hover:bg-white">Log in</Link>
                <Link href="/signup" className="btn-primary px-4">Get started</Link>
              </div>
            )}
          </nav>
        </header>
        <main className={`flex-1 ${user ? "pb-20 sm:pb-0" : ""}`}>{children}</main>
        {user && <BottomNav />}
        <ServiceWorker />
        <footer className={`border-t border-line/70 py-8 text-center text-sm text-muted ${user ? "hidden sm:block" : ""}`}>
          Made with 💝 so nobody&apos;s birthday gets forgotten.
        </footer>
      </body>
    </html>
  );
}
