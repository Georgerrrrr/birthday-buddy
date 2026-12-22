"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { addEachOther, joinViaInvite } from "@/app/actions/invite";
import { Confetti } from "@/components/confetti";
import { DatePicker } from "@/components/date-wheel";
import { useLocale, useT } from "@/lib/i18n/client";
import { errorText } from "@/lib/i18n/dict";
import { inviteDicts } from "@/lib/i18n/invite";

export function JoinForm({ code, inviterName }: { code: string; inviterName: string }) {
  const locale = useLocale();
  const t = inviteDicts[locale];
  const g = useT();
  const [state, action, pending] = useActionState(joinViaInvite.bind(null, code), undefined);
  const [nm, setNm] = useState("");
  const err = (k: string) => errorText(g, state?.errors?.[k]?.[0]);

  if (state?.ok) {
    return (
      <div className="card mt-6 text-center" role="status">
        <Confetti />
        <p className="text-lg font-extrabold">{t.thanks(inviterName)}</p>
        <p className="mt-3 text-sm text-muted">{t.signupPitch(inviterName)}</p>
        <Link href="/signup" className="btn-primary mt-5">{t.signupCta}</Link>
      </div>
    );
  }
  return (
    <form
      className="card mt-6 space-y-5"
      onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }}
    >
      <div>
        <label className="label" htmlFor="name">{t.yourName}</label>
        <input id="name" name="name" className="input" placeholder={t.yourNamePh} value={nm} onChange={(e) => setNm(e.target.value)} required />
        {err("name") && <p className="error">{err("name")}</p>}
      </div>
      <div>
        <DatePicker name={nm} />
        {(err("birthDay") || err("birthMonth")) && <p className="error">{err("birthDay") ?? g.errors.checkDate}</p>}
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      {state?.message === "tooMany" && <p className="error">{t.tooMany}</p>}
      {state?.message === "notFound" && <p className="error">{t.notFound}</p>}
      <button className="btn-primary h-[54px] w-full text-base" disabled={pending}>{pending ? t.sending : t.send}</button>
      <p className="text-center text-xs text-muted">{t.privacy}</p>
    </form>
  );
}

export function AddEachOther({ code, inviterName }: { code: string; inviterName: string }) {
  const t = inviteDicts[useLocale()];
  const [state, action, pending] = useActionState(() => addEachOther(code), undefined);
  if (state?.ok) {
    return (
      <div className="card mt-6 text-center" role="status">
        <p className="font-extrabold">{t.added(inviterName)}</p>
        <Link href="/dashboard" className="btn-primary mt-4">OK</Link>
      </div>
    );
  }
  return (
    <form className="card mt-6 text-center" onSubmit={(e) => { e.preventDefault(); startTransition(() => action()); }}>
      <p className="font-bold">{t.loggedIn(inviterName)}</p>
      <button className="btn-primary mt-4" disabled={pending}>{t.addEach}</button>
    </form>
  );
}
