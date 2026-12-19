"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/lib/validation";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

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
  resetOnSuccess = false,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  person?: Person;
  submitLabel: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) formRef.current?.reset();
  }, [state, resetOnSuccess]);
  const err = (k: string) => state?.errors?.[k]?.[0];

  return (
    <form ref={formRef} onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => formAction(fd)); }} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="name">Name</label>
          <input id="name" name="name" className="input" placeholder="e.g. Mom" defaultValue={person?.name} required />
          {err("name") && <p className="error">{err("name")}</p>}
        </div>
        <div>
          <label className="label" htmlFor="relationship">Relationship <span className="font-normal text-muted">(optional)</span></label>
          <input id="relationship" name="relationship" className="input" placeholder="Mother, best friend, partner…" defaultValue={person?.relationship} />
        </div>
      </div>

      <div>
        <span className="label">Birthday</span>
        <div className="grid grid-cols-[1fr_5rem_6.5rem] gap-2">
          <select name="birthMonth" aria-label="Month" className="input" defaultValue={person?.birthMonth ?? ""} required>
            <option value="" disabled>Month</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <input name="birthDay" aria-label="Day" type="number" min={1} max={31} className="input" placeholder="Day" defaultValue={person?.birthDay} required />
          <input name="birthYear" aria-label="Year (optional)" type="number" min={1900} max={2100} className="input" placeholder="Year?" defaultValue={person?.birthYear ?? ""} />
        </div>
        {(err("birthDay") || err("birthMonth") || err("birthYear")) && (
          <p className="error">{err("birthDay") ?? err("birthMonth") ?? "Check the year."}</p>
        )}
        <p className="mt-1 text-xs text-muted">The year is optional. Add it and we&apos;ll tell you how old they&apos;re turning.</p>
      </div>

      <div>
        <label className="label" htmlFor="interests">Interests</label>
        <input id="interests" name="interests" className="input" placeholder="Gardening, jazz, coffee, hiking…" defaultValue={person?.interests} />
      </div>

      <div>
        <label className="label" htmlFor="notes">Description</label>
        <textarea
          id="notes"
          name="notes"
          rows={4}
          className="input resize-y"
          placeholder="What are they like? What have they mentioned wanting lately? Anything to avoid? The more you share, the better the gift ideas and wishes."
          defaultValue={person?.notes}
        />
      </div>

      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : submitLabel}</button>
        {state?.message && (
          <p className={`text-sm ${state.ok ? "text-emerald-700" : "text-red-600"}`} role="status">{state.message}</p>
        )}
      </div>
    </form>
  );
}
