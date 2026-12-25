"use client";

import { useEffect, useState, useTransition } from "react";
import {
  disconnectTelegram,
  removePushSubscription,
  savePushSubscription,
  sendTestReminder,
  startTelegramLink,
  telegramStatus,
  type TestResult,
} from "@/app/actions/channels";
import { useT } from "@/lib/i18n/client";
import { errorText } from "@/lib/i18n/dict";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Ask for permission and register this device for push. */
export async function subscribePush(vapidKey: string): Promise<"on" | "denied" | "off" | "unsupported"> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";
  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidKey) }));
  const res = await savePushSubscription(sub.toJSON());
  if (res.error) throw new Error(res.error);
  return "on";
}

const small = "rounded-full border border-line px-3 py-1.5 text-sm hover:border-ink disabled:opacity-60";

export function PushConnect({ vapidKey, deviceCount }: { vapidKey: string | null; deviceCount: number }) {
  const t = useT().settings;
  const [state, setState] = useState<"checking" | "unsupported" | "off" | "on" | "denied">("checking");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) return setState("unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.register("/sw.js");
      const sub = await reg.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  if (!vapidKey) return <p className="text-xs text-muted">{t.notSetUp}</p>;

  const enable = () =>
    start(async () => {
      setError(null);
      try {
        setState(await subscribePush(vapidKey));
      } catch (e) {
        setError(e instanceof Error ? e.message : "error");
      }
    });

  const disable = () =>
    start(async () => {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    });

  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      {deviceCount > 0 && <span className="text-muted">{t.pushOn(deviceCount)}</span>}
      {state === "unsupported" ? (
        <span className="text-xs text-muted">{t.pushUnsupported}</span>
      ) : state === "denied" ? (
        <span className="text-xs text-muted">{t.pushDenied}</span>
      ) : state === "on" ? (
        <button type="button" className={small} onClick={disable} disabled={pending}>{t.pushDisable}</button>
      ) : (
        <button type="button" className={small} onClick={enable} disabled={pending || state === "checking"}>
          {pending ? t.pushEnabling : t.pushEnable}
        </button>
      )}
      {error && <span className="error">{error}</span>}
    </div>
  );
}

export function TelegramConnect({ available, connected: initial }: { available: boolean; connected: boolean }) {
  const tt = useT();
  const t = tt.settings;
  const [connected, setConnected] = useState(initial);
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!link || connected) return;
    const id = setInterval(async () => {
      if ((await telegramStatus()).connected) {
        setConnected(true);
        setLink(null);
      }
    }, 3000);
    return () => clearInterval(id);
  }, [link, connected]);

  if (!available) return <p className="text-xs text-muted">{t.notSetUp}</p>;

  return (
    <div className="text-sm">
      {connected ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-green-600">{t.telegramConnected}</span>
          <button type="button" className={small} disabled={pending} onClick={() => start(async () => { await disconnectTelegram(); setConnected(false); })}>
            {t.telegramDisconnect}
          </button>
        </div>
      ) : (
        <button
          type="button"
          className={small}
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const res = await startTelegramLink();
              if (res.error || !res.url) return setError(errorText(tt, res.error ?? "generic") ?? null);
              setLink(res.url);
              window.open(res.url, "_blank", "noopener");
            })
          }
        >
          {t.telegramConnect}
        </button>
      )}
      {link && !connected && (
        <p className="mt-2 rounded-xl bg-cream px-3 py-2">
          {t.telegramOpen} <a href={link} target="_blank" rel="noopener" className="font-medium underline">{t.telegramOpenLink}</a>. {t.telegramWait}
        </p>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export function TestReminder() {
  const t = useT().settings;
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3 border-t border-line pt-6">
      <button type="button" className="btn-ghost" disabled={pending} onClick={() => start(async () => setResults((await sendTestReminder()).results))}>
        {pending ? t.trySending : t.trySend}
      </button>
      <p className="text-xs text-muted">{t.tryLead}</p>
      {results && (
        <ul className="space-y-1 text-sm" data-testid="test-results">
          {results.length === 0 && <li className="text-muted">{t.tryNone}</li>}
          {results.map((r) => (
            <li key={r.channel}>
              {t.channel[r.channel]}:{" "}
              {r.status === "sent" ? (
                <span className="text-green-600">{t.trySent}</span>
              ) : r.status === "logged" ? (
                <span className="text-muted">{t.tryLogged}</span>
              ) : (
                <span className="text-red-600">{t.tryFailed} {r.error}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
