"use client";

import { startTransition, useActionState } from "react";
import { saveMyName } from "@/app/actions/invite";
import { useLocale } from "@/lib/i18n/client";
import { inviteDicts } from "@/lib/i18n/invite";

export function MyName({ name }: { name: string }) {
  const t = inviteDicts[useLocale()];
  const [state, action, pending] = useActionState(saveMyName, undefined);
  return (
    <form
      className="mt-6"
      onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }}
    >
      <label className="text-lg font-extrabold" htmlFor="myName">{t.myName}</label>
      <div className="mt-3 flex gap-2">
        <input id="myName" name="myName" className="input flex-1" defaultValue={name} autoComplete="name" />
        <button className="btn-primary px-5" disabled={pending}>{state?.ok ? t.saved : t.save}</button>
      </div>
      <p className="mt-1 text-xs text-muted">{t.myNameHint}</p>
    </form>
  );
}
