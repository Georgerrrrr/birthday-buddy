"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n/client";

// Pages where a form is usually half filled in: never reload these by themselves.
const FORM_PATHS = /^\/(bg\/|en\/)?(people\/(new|import)|signup|login|settings)/;

/**
 * Notices a newer version of the site and moves the open page onto it.
 * It reloads by itself only when the person has just come back to the app and nothing is
 * half filled in; otherwise it shows a small bar and lets them choose.
 */
export function UpdateWatcher({ build }: { build: string }) {
  const t = useT();
  const path = usePathname();
  const [stale, setStale] = useState(false);
  const dirty = useRef(false);
  const pathRef = useRef(path);

  useEffect(() => {
    pathRef.current = path;
    dirty.current = false; // a new screen starts clean
  }, [path]);

  useEffect(() => {
    if (build === "dev") return;
    const markDirty = (e: Event) => {
      const el = e.target as HTMLElement | null;
      if (el && el.closest("form, [contenteditable]")) dirty.current = true;
    };
    const markSaved = () => {
      dirty.current = false;
    };
    document.addEventListener("input", markDirty, true);
    document.addEventListener("submit", markSaved, true);

    let busy = false;
    const check = async (cameBack: boolean) => {
      if (busy) return;
      busy = true;
      try {
        const res = await fetch("/api/version", { cache: "no-store" });
        if (!res.ok) return;
        const { build: now } = (await res.json()) as { build?: string };
        if (!now || now === build) return;
        const safe = cameBack && !dirty.current && !FORM_PATHS.test(pathRef.current);
        if (safe) window.location.reload();
        else setStale(true);
      } catch {
        // offline or the server is restarting: try again later
      } finally {
        busy = false;
      }
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") void check(true);
    };
    const onFocus = () => void check(true);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    // A page left open on screen: look now and then, but only offer, never interrupt.
    const timer = window.setInterval(() => void check(false), 10 * 60 * 1000);
    // A button that fails right after a new version went up usually means the page is old.
    const onError = () => void check(false);
    window.addEventListener("unhandledrejection", onError);

    return () => {
      document.removeEventListener("input", markDirty, true);
      document.removeEventListener("submit", markSaved, true);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("unhandledrejection", onError);
      window.clearInterval(timer);
    };
  }, [build]);

  if (!stale) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-3 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm shadow-lg"
      style={{ bottom: "calc(5.5rem + env(safe-area-inset-bottom))" }}
    >
      <span className="font-semibold">{t.ui.updateReady}</span>
      <button type="button" onClick={() => window.location.reload()} className="btn-primary px-4 py-2 text-sm">
        {t.ui.updateNow}
      </button>
    </div>
  );
}
