"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { login, signup } from "@/app/actions/auth";

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, undefined);
  const [tz] = useState(() =>
    typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC",
  );
  const err = (k: string) => state?.errors?.[k]?.[0];
  return (
    <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }} className="space-y-4">
      <input type="hidden" name="timezone" value={tz} />
      <div>
        <label className="label" htmlFor="name">Your name</label>
        <input id="name" name="name" className="input" autoComplete="name" required />
        {err("name") && <p className="error">{err("name")}</p>}
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required />
        {err("email") && <p className="error">{err("email")}</p>}
      </div>
      <div>
        <label className="label" htmlFor="phone">Phone <span className="font-normal text-muted">(for texts and calls)</span></label>
        <input id="phone" name="phone" type="tel" className="input" autoComplete="tel" placeholder="+1 555 123 4567" />
        {err("phone") ? <p className="error">{err("phone")}</p> : <p className="mt-1 text-xs text-muted">Include your country code. You can add it later.</p>}
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" className="input" autoComplete="new-password" required minLength={8} />
        {err("password") && <p className="error">{err("password")}</p>}
      </div>
      {state?.message && <p className="error">{state.message}</p>}
      <button className="btn-primary w-full py-3" disabled={pending}>{pending ? "Creating your account…" : "Create account"}</button>
      <p className="text-center text-sm text-muted">
        Already have an account? <Link href="/login" className="font-medium text-rose hover:underline">Log in</Link>
      </p>
    </form>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const err = (k: string) => state?.errors?.[k]?.[0];
  return (
    <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required />
        {err("email") && <p className="error">{err("email")}</p>}
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
        {err("password") && <p className="error">{err("password")}</p>}
      </div>
      {state?.message && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.message}</p>}
      <button className="btn-primary w-full py-3" disabled={pending}>{pending ? "Logging in…" : "Log in"}</button>
      <p className="text-center text-sm text-muted">
        New here? <Link href="/signup" className="font-medium text-rose hover:underline">Create an account</Link>
      </p>
    </form>
  );
}
