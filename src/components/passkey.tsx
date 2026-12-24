"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { startAuthentication, startRegistration, browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { Fingerprint } from "lucide-react";
import { removePasskey } from "@/app/actions/passkey";
import { useT } from "@/lib/i18n/client";

const noop = () => () => {};
function useSupported() {
  return useSyncExternalStore(noop, () => browserSupportsWebAuthn(), () => false);
}

async function post(url: string, body?: unknown) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
  return r.ok ? r.json() : null;
}

function deviceName() {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android";
  if (/Windows/.test(ua)) return "Windows";
  if (/Mac/.test(ua)) return "Mac";
  return "";
}

async function registerThisDevice() {
  const options = await post("/api/passkey/register/options");
  if (!options) return false;
  const response = await startRegistration({ optionsJSON: options });
  const res = await post("/api/passkey/register/verify", { response, name: deviceName() });
  return Boolean(res?.ok);
}

export function PasskeyLogin() {
  const t = useT();
  const router = useRouter();
  const ok = useSupported();
  const [error, setError] = useState(false);
  if (!ok) return null;
  const go = async () => {
    setError(false);
    try {
      const options = await post("/api/passkey/login/options");
      const response = await startAuthentication({ optionsJSON: options });
      const res = await post("/api/passkey/login/verify", { response });
      if (!res?.ok) throw new Error();
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError(true);
    }
  };
  return (
    <div className="mb-4">
      <button type="button" onClick={go} className="flex w-full items-center justify-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-base font-medium text-ink transition hover:bg-soft">
        <Fingerprint size={20} aria-hidden="true" />
        {t.passkey.login}
      </button>
      {error && <p className="mt-2 text-center text-sm text-red-500" role="alert">{t.passkey.failed}</p>}
    </div>
  );
}

/** One-time offer on the home page after a normal login. */
export function PasskeyPrompt() {
  const t = useT();
  const [show, setShow] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!browserSupportsWebAuthn() || localStorage.getItem("bb_passkey_dismissed")) return;
    PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable?.().then(setShow).catch(() => {});
  }, []);
  if (!show) return null;
  const dismiss = () => {
    localStorage.setItem("bb_passkey_dismissed", "1");
    setShow(false);
  };
  const enable = async () => {
    setError(false);
    try {
      if (!(await registerThisDevice())) throw new Error();
      dismiss();
    } catch {
      setError(true);
    }
  };
  return (
    <div className="mb-5 rounded-card bg-soft px-5 py-4 text-on-soft" role="status">
      <p className="flex items-center gap-2 font-bold"><Fingerprint size={20} aria-hidden="true" />{t.passkey.promptTitle}</p>
      <p className="mt-1 text-sm">{t.passkey.promptText}</p>
      {error && <p className="mt-2 text-sm text-red-500" role="alert">{t.passkey.failed}</p>}
      <div className="mt-3 flex gap-3">
        <button type="button" onClick={enable} className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-surface">{t.passkey.enable}</button>
        <button type="button" onClick={dismiss} className="px-2 py-2 text-sm text-muted">{t.passkey.later}</button>
      </div>
    </div>
  );
}

export function PasskeySettings({ items }: { items: { id: string; name: string }[] }) {
  const t = useT();
  const router = useRouter();
  const supported = useSupported();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<"added" | "failed" | null>(null);
  const add = async () => {
    setBusy(true);
    setMsg(null);
    try {
      setMsg((await registerThisDevice()) ? "added" : "failed");
      router.refresh();
    } catch {
      setMsg("failed");
    }
    setBusy(false);
  };
  return (
    <section className="mt-8">
      <h2 className="text-lg font-extrabold">{t.passkey.title}</h2>
      <p className="mt-1 text-sm text-muted">{t.passkey.lead}</p>
      <ul className="mt-3 space-y-2">
        {items.map((p) => (
          <li key={p.id} className="flex items-center justify-between rounded-xl border border-line bg-surface px-4 py-3">
            <span className="flex items-center gap-2"><Fingerprint size={18} aria-hidden="true" />{p.name || t.passkey.device}</span>
            <button type="button" onClick={async () => { await removePasskey(p.id); router.refresh(); }} className="text-sm text-muted underline">{t.passkey.remove}</button>
          </li>
        ))}
      </ul>
      {supported ? (
        <button type="button" onClick={add} disabled={busy} className="mt-3 rounded-xl border border-line bg-surface px-4 py-3 font-medium disabled:opacity-60">
          {busy ? t.passkey.adding : t.passkey.add}
        </button>
      ) : (
        <p className="mt-3 text-sm text-muted">{t.passkey.unsupported}</p>
      )}
      {msg === "added" && <p className="mt-2 text-sm" role="status">{t.passkey.added}</p>}
      {msg === "failed" && <p className="mt-2 text-sm text-red-500" role="alert">{t.passkey.failed}</p>}
    </section>
  );
}
