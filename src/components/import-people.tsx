"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { importLovedOnes } from "@/app/actions/people";
import { useT } from "@/lib/i18n/client";
import { parseAny, type Candidate } from "@/lib/import-birthdays";

const key = (c: Candidate) => `${c.name.toLowerCase()}|${c.month}|${c.day}`;

export function ImportPeople({ have }: { have: string[] }) {
  const t = useT().importer;
  const router = useRouter();
  const [list, setList] = useState<Candidate[] | null>(null);
  const [sel, setSel] = useState<Set<number>>(new Set());
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const exists = new Set(have);

  async function onFile(f: File | undefined) {
    if (!f) return;
    setMsg("");
    const found = parseAny(await f.text(), f.name).sort((a, b) => a.name.localeCompare(b.name));
    setList(found);
    setSel(new Set(found.flatMap((c, i) => (exists.has(key(c)) ? [] : [i]))));
  }

  const toggle = (i: number) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  function submit() {
    if (!list) return;
    start(async () => {
      const { added } = await importLovedOnes(list.filter((_, i) => sel.has(i)));
      setMsg(t.done(added));
      router.push("/dashboard");
    });
  }

  return (
    <div className="mt-6 space-y-5">
      <label className="btn-primary cursor-pointer">
        {t.pick}
        <input type="file" accept=".vcf,.ics,.csv,text/vcard,text/calendar,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
      </label>
      <p className="text-sm opacity-70">{t.privacy}</p>

      {list && (
        list.length === 0 ? (
          <p>{t.none}</p>
        ) : (
          <div>
            <p className="font-semibold">{t.found(list.length)}</p>
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={sel.size === list.filter((c) => !exists.has(key(c))).length}
                onChange={(e) => setSel(new Set(e.target.checked ? list.flatMap((c, i) => (exists.has(key(c)) ? [] : [i])) : []))}
              />
              {t.all}
            </label>
            <ul className="mt-2 divide-y divide-black/10 rounded-2xl border border-black/10">
              {list.map((c, i) => {
                const dup = exists.has(key(c));
                return (
                  <li key={i}>
                    <label className={`flex items-center gap-3 px-3 py-2 ${dup ? "opacity-50" : ""}`}>
                      <input type="checkbox" disabled={dup} checked={sel.has(i)} onChange={() => toggle(i)} />
                      <span className="flex-1">{c.name}{dup && <em className="ml-2 text-xs">({t.already})</em>}</span>
                      <span className="text-sm tabular-nums opacity-70">{String(c.day).padStart(2, "0")}.{String(c.month).padStart(2, "0")}{c.year ? `.${c.year}` : ""}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <button className="btn-primary mt-4" disabled={pending || sel.size === 0} onClick={submit}>
              {t.addSel(sel.size)}
            </button>
          </div>
        )
      )}
      {msg && <p role="status">{msg}</p>}

      <details className="text-sm">
        <summary className="cursor-pointer font-semibold">{t.howTitle}</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">{t.how.map((h) => <li key={h}>{h}</li>)}</ul>
      </details>
    </div>
  );
}
