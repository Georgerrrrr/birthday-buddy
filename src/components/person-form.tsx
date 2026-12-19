"use client";

import { startTransition, useActionState } from "react";
import type { FormState } from "@/lib/validation";
import { useLocale, useT } from "@/lib/i18n/client";
import { errorText, monthNames } from "@/lib/i18n/dict";

type Person = {
  name: string;
  relationship: string;
  birthMonth: number;
  birthDay: number;
  birthYear: number | null;
  interests: string;
  notes: string;
};

export function PersonForm({
  action,
  person,
  submitLabel,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  person?: Person;
  submitLabel: string;
}) {
  const t = useT();
  const months = monthNames(useLocale());
  const [state, formAction, pending] = useActionState(action, undefined);
  const err = (k: string) => errorText(t, state?.errors?.[k]?.[0]);
  const opt = <span className="font-normal text-muted">{t.person.optional}</span>;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
      className="space-y-5"
    >
      <div>
        <label className="label" htmlFor="name">{t.person.name}</label>
        <input id="name" name="name" className="input" placeholder={t.person.namePh} defaultValue={person?.name} required />
        {err("name") && <p className="error">{err("name")}</p>}
      </div>

      <div>
        <span className="label">{t.person.birthday} <span className="font-normal text-muted">{t.person.yearOptional}</span></span>
        <div className="grid grid-cols-[1fr_4.5rem_5.5rem] gap-2">
          <select name="birthMonth" aria-label={t.person.month} className="input" defaultValue={person?.birthMonth ?? ""} required>
            <option value="" disabled>{t.person.month}</option>
            {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <input name="birthDay" aria-label={t.person.day} type="number" inputMode="numeric" min={1} max={31} className="input" placeholder={t.person.day} defaultValue={person?.birthDay} required />
          <input name="birthYear" aria-label={t.person.year} type="number" inputMode="numeric" min={1900} max={2100} className="input" placeholder={t.person.year} defaultValue={person?.birthYear ?? ""} />
        </div>
        {(err("birthDay") || err("birthMonth") || err("birthYear")) && (
          <p className="error">{err("birthDay") ?? t.errors.checkDate}</p>
        )}
      </div>

      <div>
        <label className="label" htmlFor="relationship">{t.person.relationship} {opt}</label>
        <input id="relationship" name="relationship" className="input" placeholder={t.person.relationshipPh} defaultValue={person?.relationship} />
      </div>

      <div>
        <label className="label" htmlFor="interests">{t.person.interests} {opt}</label>
        <input id="interests" name="interests" className="input" placeholder={t.person.interestsPh} defaultValue={person?.interests} />
      </div>

      <div>
        <label className="label" htmlFor="notes">{t.person.description} {opt}</label>
        <textarea id="notes" name="notes" rows={3} className="input resize-y" placeholder={t.person.descriptionPh} defaultValue={person?.notes} />
      </div>

      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>{pending ? t.person.saving : submitLabel}</button>
        {state?.message && <p className="text-sm text-emerald-700" role="status">{state.message === "saved" ? t.person.saved : state.message}</p>}
      </div>
    </form>
  );
}
