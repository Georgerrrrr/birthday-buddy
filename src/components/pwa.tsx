"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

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

export function InstallButton({ className = "btn-ghost", label = "Install app" }: { className?: string; label?: string }) {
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
          <div role="dialog" aria-label="Install Birthday Buddy" className="card w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <p className="font-display text-xl font-semibold">Add Birthday Buddy to your home screen</p>
            {state === "ios" ? (
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted">
                <li>Tap the <b>Share</b> button <span aria-hidden>⬆️</span> at the bottom of Safari.</li>
                <li>Choose <b>Add to Home Screen</b>.</li>
                <li>Tap <b>Add</b>. Open it from your home screen to allow notifications.</li>
              </ol>
            ) : (
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted">
                <li>Open your browser menu <span aria-hidden>⋮</span>.</li>
                <li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li>
              </ol>
            )}
            <button type="button" className="btn-primary mt-5 w-full" onClick={() => setHelp(false)}>Got it</button>
          </div>
        </div>
      )}
    </>
  );
}

const TABS = [
  { href: "/dashboard", label: "Birthdays", icon: "🎂" },
  { href: "/dashboard#add", label: "Add", icon: "➕" },
  { href: "/settings", label: "Settings", icon: "⚙️" },
];

/** App-style bottom tab bar for signed-in users on phones. */
export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
      <ul className="grid grid-cols-3">
        {TABS.map((t) => {
          const active = t.href === path || (t.href === "/dashboard" && path.startsWith("/people"));
          return (
            <li key={t.label}>
              <Link href={t.href} className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium ${active ? "text-rose" : "text-muted"}`}>
                <span className="text-xl leading-none" aria-hidden>{t.icon}</span>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
