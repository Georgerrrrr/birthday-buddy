"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { login, signup } from "@/app/actions/auth";
import { useT } from "@/lib/i18n/client";
import { errorText } from "@/lib/i18n/dict";

const submit = (action: (fd: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  startTransition(() => action(fd));
};

export function SignupForm() {
  const t = useT();
  const [state, action, pending] = useActionState(signup, undefined);
  const [tz] = useState(() => (typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC"));
  const err = (k: string) => errorText(t, state?.errors?.[k]?.[0]);
  return (
    <form onSubmit={submit(action)} className="space-y-4">
      <input type="hidden" name="timezone" value={tz} />
      <div>
        <label className="label" htmlFor="name">{t.auth.name}</label>
        <input id="name" name="name" className="input" autoComplete="name" required />
        {err("name") && <p className="error">{err("name")}</p>}
      </div>
      <div>
        <label className="label" htmlFor="email">{t.auth.email}</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required />
        {err("email") && <p className="error">{err("email")}</p>}
      </div>
      <div>
        <label className="label" htmlFor="phone">{t.auth.phone} <span className="font-normal text-muted">({t.auth.phoneHint})</span></label>
        <input id="phone" name="phone" type="tel" className="input" autoComplete="tel" placeholder="+359 888 123 456" />
        {err("phone") ? <p className="error">{err("phone")}</p> : <p className="mt-1 text-xs text-muted">{t.auth.phoneHelp}</p>}
      </div>
      <div>
        <label className="label" htmlFor="password">{t.auth.password}</label>
        <input id="password" name="password" type="password" className="input" autoComplete="new-password" required minLength={8} />
        {err("password") && <p className="error">{err("password")}</p>}
      </div>
      <button className="btn-primary w-full py-3" disabled={pending}>{pending ? t.auth.creating : t.auth.create}</button>
      <p className="text-center text-sm text-muted">
        {t.auth.haveAccount} <Link href="/login" className="font-medium text-ink underline">{t.nav.login}</Link>
      </p>
    </form>
  );
}

export function LoginForm() {
  const t = useT();
  const [state, action, pending] = useActionState(login, undefined);
  const err = (k: string) => errorText(t, state?.errors?.[k]?.[0]);
  return (
    <form onSubmit={submit(action)} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">{t.auth.email}</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required />
        {err("email") && <p className="error">{err("email")}</p>}
      </div>
      <div>
        <label className="label" htmlFor="password">{t.auth.password}</label>
        <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
        {err("password") && <p className="error">{err("password")}</p>}
      </div>
      {state?.message && <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-500">{errorText(t, state.message)}</p>}
      <button className="btn-primary w-full py-3" disabled={pending}>{pending ? t.auth.loggingIn : t.auth.login}</button>
      <p className="text-center text-sm text-muted">
        {t.auth.newHere} <Link href="/signup" className="font-medium text-ink underline">{t.auth.createLink}</Link>
      </p>
    </form>
  );
}
