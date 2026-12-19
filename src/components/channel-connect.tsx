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

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export function PushConnect({ vapidKey, deviceCount }: { vapidKey: string | null; deviceCount: number }) {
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

  const enable = () =>
    start(async () => {
      setError(null);
      try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") return setState(permission === "denied" ? "denied" : "off");
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey!),
        });
        const res = await savePushSubscription(sub.toJSON());
        if (res.error) throw new Error(res.error);
        setState("on");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't turn on notifications.");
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
    <div className="rounded-2xl border border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold">🔔 Browser notifications <span className="ml-1 rounded-full bg-mint px-2 py-0.5 text-xs">Free</span></p>
          <p className="text-sm text-muted">
            {deviceCount > 0 ? `On for ${deviceCount} ${deviceCount === 1 ? "device" : "devices"}.` : "Pop-up reminders on this phone or computer."}
          </p>
        </div>
        {!vapidKey ? (
          <span className="text-sm text-muted">Not set up on this server yet</span>
        ) : state === "unsupported" ? (
          <span className="text-sm text-muted">Not supported in this browser (on iPhone, add the site to your Home Screen first)</span>
        ) : state === "denied" ? (
          <span className="text-sm text-muted">Blocked in your browser settings</span>
        ) : state === "on" ? (
          <button type="button" className="btn-ghost" onClick={disable} disabled={pending}>Turn off on this device</button>
        ) : (
          <button type="button" className="btn-primary" onClick={enable} disabled={pending || state === "checking"}>
            {pending ? "Turning on…" : "Turn on for this device"}
          </button>
        )}
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export function TelegramConnect({ available, connected: initial }: { available: boolean; connected: boolean }) {
  const [connected, setConnected] = useState(initial);
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // After opening the bot link, check back until the bot has linked the chat.
  useEffect(() => {
    if (!link || connected) return;
    const t = setInterval(async () => {
      if ((await telegramStatus()).connected) {
        setConnected(true);
        setLink(null);
      }
    }, 3000);
    return () => clearInterval(t);
  }, [link, connected]);

  return (
    <div className="rounded-2xl border border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold">✈️ Telegram <span className="ml-1 rounded-full bg-mint px-2 py-0.5 text-xs">Free</span></p>
          <p className="text-sm text-muted">{connected ? "Connected. Reminders arrive as Telegram messages." : "Get reminders from our Telegram bot."}</p>
        </div>
        {!available ? (
          <span className="text-sm text-muted">Not set up on this server yet</span>
        ) : connected ? (
          <button
            type="button"
            className="btn-ghost"
            disabled={pending}
            onClick={() => start(async () => { await disconnectTelegram(); setConnected(false); })}
          >
            Disconnect
          </button>
        ) : (
          <button
            type="button"
            className="btn-primary"
            disabled={pending}
            onClick={() =>
              start(async () => {
                setError(null);
                const res = await startTelegramLink();
                if (res.error || !res.url) return setError(res.error ?? "Something went wrong.");
                setLink(res.url);
                window.open(res.url, "_blank", "noopener");
              })
            }
          >
            Connect Telegram
          </button>
        )}
      </div>
      {link && !connected && (
        <p className="mt-3 rounded-xl bg-cream px-3 py-2 text-sm">
          Telegram should open now. Press <b>Start</b> in the chat with the bot. If it didn&apos;t open,{" "}
          <a href={link} target="_blank" rel="noopener" className="font-medium text-rose underline">open this link</a>.
          This page updates by itself once you&apos;re connected.
        </p>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}

const LABELS: Record<string, string> = {
  email: "📧 Email",
  push: "🔔 Browser",
  telegram: "✈️ Telegram",
  sms: "💬 SMS",
  call: "📞 Call",
};

export function TestReminder() {
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold">Try it</h2>
          <p className="text-sm text-muted">Send a test reminder to every channel you&apos;ve turned on.</p>
        </div>
        <button
          type="button"
          className="btn-ghost"
          disabled={pending}
          onClick={() => start(async () => setResults((await sendTestReminder()).results))}
        >
          {pending ? "Sending…" : "Send me a test reminder"}
        </button>
      </div>
      {results && (
        <ul className="space-y-1 text-sm" data-testid="test-results">
          {results.length === 0 && <li className="text-muted">No channels are on yet. Turn one on above and save.</li>}
          {results.map((r) => (
            <li key={r.channel}>
              {LABELS[r.channel]}:{" "}
              {r.status === "sent" ? (
                <span className="text-emerald-700">sent ✓</span>
              ) : r.status === "logged" ? (
                <span className="text-muted">provider not configured on this server (logged only)</span>
              ) : (
                <span className="text-red-600">failed: {r.error}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
