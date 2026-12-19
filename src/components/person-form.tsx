"use client";

import { ChevronDown } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import type { FormState } from "@/lib/validation";
import { useT } from "@/lib/i18n/client";
import { errorText } from "@/lib/i18n/dict";

type Person = {
  name: string;
  relationship: string;
  birthMonth: number;
  birthDay: number;
  birthYear: number | null;
  interests: string;
  notes: string;
  remindDays?: string | null;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** "26.12", "26/12", "26 12" → day and month. */
function parseDayMonth(v: string) {
  const m = v.trim().match(/^(\d{1,2})\s*[./\-\s]\s*(\d{1,2})\.?$/);
  return m ? { day: Number(m[1]), month: Number(m[2]) } : null;
}

export function PersonForm({
  action,
  person,
  submitLabel,
  defaultRemindDays = "7,1,0",
  basicsOnly = false,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  person?: Person;
  submitLabel?: string;
  defaultRemindDays?: string;
  /** Edit mode: just name, birthday and who they are. */
  basicsOnly?: boolean;
}) {
  const t = useT();
  const [state, formAction, pending] = useActionState(action, undefined);
  const err = (k: string) => errorText(t, state?.errors?.[k]?.[0]);
  const [dm, setDm] = useState(person ? `${pad(person.birthDay)}.${pad(person.birthMonth)}` : "");
  const parsed = parseDayMonth(dm);
  const [rel, setRel] = useState(person?.relationship ?? "");
  const [days, setDays] = useState<number[]>(
    (person?.remindDays ?? defaultRemindDays).split(",").map(Number).filter((n) => Number.isInteger(n)),
  );
  const toggleDay = (d: number) => setDays((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]));
  const dateError = err("birthDay") ?? (err("birthMonth") || err("birthYear") ? t.errors.checkDate : undefined);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
      className="space-y-6"
    >
      <div>
        <label className="label" htmlFor="name">{t.person.name}</label>
        <input id="name" name="name" className="input" placeholder={t.person.namePh} defaultValue={person?.name} required />
        {err("name") && <p className="error">{err("name")}</p>}
      </div>

      <div className="grid grid-cols-[1fr_1fr] gap-3">
        <div>
          <label className="label" htmlFor="dm">{t.ui.birthdayDm}</label>
          <input
            id="dm"
            className="input"
            inputMode="decimal"
            placeholder={t.ui.dayMonthPh}
            value={dm}
            onChange={(e) => setDm(e.target.value)}
            required
            pattern="\s*\d{1,2}\s*[./\-\s]\s*\d{1,2}\.?\s*"
            autoComplete="off"
          />
          <input type="hidden" name="birthDay" value={parsed?.day ?? ""} />
          <input type="hidden" name="birthMonth" value={parsed?.month ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="birthYear">{t.ui.yearIfYouWant}</label>
          <input id="birthYear" name="birthYear" type="number" inputMode="numeric" min={1900} max={2100} className="input" placeholder="1990" defaultValue={person?.birthYear ?? ""} />
        </div>
        {dateError && <p className="error col-span-2 -mt-1">{dateError}</p>}
      </div>

      <fieldset>
        <legend className="label">{t.ui.who}</legend>
        <div className="flex flex-wrap gap-2">
          {t.ui.whoOptions.map((o) => (
            <button key={o} type="button" aria-pressed={rel === o} onClick={() => setRel(rel === o ? "" : o)} className={rel === o ? "chip-on" : "chip"}>
              {o}
            </button>
          ))}
        </div>
        <input type="hidden" name="relationship" value={rel} />
      </fieldset>

      {!basicsOnly && (<>
      <fieldset>
        <legend className="label">{t.ui.whenRemind}</legend>
        <div className="flex flex-wrap gap-2">
          {t.ui.whenOptions.map(([d, label]) => (
            <button key={d} type="button" aria-pressed={days.includes(d)} onClick={() => toggleDay(d)} className={days.includes(d) ? "chip-on" : "chip"}>
              {label}
            </button>
          ))}
        </div>
        <input type="hidden" name="remindDays" value={days.join(",")} />
      </fieldset>

      <details className="group rounded-card border border-line bg-surface" open={Boolean(person?.interests || person?.notes)}>
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-bold">
          {t.ui.moreForGifts}
          <ChevronDown size={18} className="shrink-0 transition group-open:rotate-180" aria-hidden />
        </summary>
        <div className="space-y-4 px-4 pb-4">
          <div>
            <label className="label" htmlFor="interests">{t.person.interests}</label>
            <input id="interests" name="interests" className="input" placeholder={t.person.interestsPh} defaultValue={person?.interests} />
          </div>
          <div>
            <label className="label" htmlFor="notes">{t.person.description}</label>
            <textarea id="notes" name="notes" rows={3} className="input resize-y" placeholder={t.person.descriptionPh} defaultValue={person?.notes} />
          </div>
        </div>
      </details>
      </>)}

      <div>
        <button className="btn-primary h-[54px] w-full text-base" disabled={pending}>{pending ? t.person.saving : submitLabel ?? t.ui.save}</button>
        {state?.message && <p className="mt-2 text-center text-sm font-bold text-green-600" role="status">{state.message === "saved" ? t.person.saved : state.message}</p>}
      </div>
    </form>
  );
}
