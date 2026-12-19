"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n/client";

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// Shared across components: the browser fires this event once per page load.
let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    notify();
  });
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

type InstallState = "installed" | "prompt" | "ios" | "manual" | "server";

function getState(): InstallState {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return "installed";
  if (deferred) return "prompt";
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) return "ios";
  return "manual";
}

export function useInstallState() {
  return useSyncExternalStore(subscribe, getState, () => "server" as InstallState);
}

/** Registers the service worker once, on every page. */
export function ServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}

export function InstallButton({ className = "btn-ghost", label }: { className?: string; label: string }) {
  const t = useT();
  const state = useInstallState();
  const [help, setHelp] = useState(false);
  if (state === "installed" || state === "server") return null;

  const onClick = async () => {
    if (state === "prompt" && deferred) {
      await deferred.prompt();
      await deferred.userChoice;
      deferred = null;
      notify();
    } else {
      setHelp(true);
    }
  };

  return (
    <>
      <button type="button" className={className} onClick={onClick}>
        <span aria-hidden>📲</span> {label}
      </button>
      {help && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center" onClick={() => setHelp(false)}>
          <div role="dialog" aria-label={t.install.title} className="card w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <p className="text-lg font-semibold">{t.install.title}</p>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted">
              {(state === "ios" ? t.install.ios : t.install.other).map((step) => <li key={step}>{step}</li>)}
            </ol>
            <button type="button" className="btn-primary mt-5 w-full" onClick={() => setHelp(false)}>{t.install.ok}</button>
          </div>
        </div>
      )}
    </>
  );
}

const TABS = [
  { href: "/dashboard", key: "birthdays", icon: "🎂" },
  { href: "/people/new", key: "add", icon: "＋" },
  { href: "/settings", key: "settings", icon: "⚙️" },
] as const;

/** App-style bottom tab bar for signed-in users on phones. */
export function BottomNav() {
  const path = usePathname();
  const t = useT();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
      <ul className="grid grid-cols-3">
        {TABS.map((tab) => {
          const active = tab.href === path || (tab.href === "/dashboard" && /^\/people\/\d/.test(path));
          return (
            <li key={tab.key}>
              <Link href={tab.href} className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium ${active ? "text-ink" : "text-muted"}`}>
                <span className="text-xl leading-none" aria-hidden>{tab.icon}</span>
                {t.nav[tab.key]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
