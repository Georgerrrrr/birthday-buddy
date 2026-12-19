"use client";

import { useState, useTransition } from "react";
import { getIdeas, type IdeasResult } from "@/app/actions/people";

export function IdeasPanel({ personId, name }: { personId: number; name: string }) {
  const [extra, setExtra] = useState("");
  const [result, setResult] = useState<IdeasResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [copied, setCopied] = useState<number | null>(null);

  const run = () =>
    startTransition(async () => {
      setResult(await getIdeas(personId, extra));
    });

  const ideas = result?.ideas;

  return (
    <div className="card h-fit">
      <h2 className="text-lg font-semibold">Make it special</h2>
      <p className="mt-1 text-sm text-muted">
        Gift ideas, plans for the day and birthday wishes for {name}, based on their interests and description.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          className="input"
          value={extra}
          onChange={(e) => setExtra(e.target.value)}
          placeholder="Optional: budget or anything new this year"
          maxLength={500}
        />
        <button className="btn-primary shrink-0" onClick={run} disabled={pending}>
          {pending ? "Thinking…" : ideas ? "New ideas" : "Get ideas"}
        </button>
      </div>

      {pending && (
        <div className="mt-6 space-y-3" aria-hidden>
          {[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-2xl bg-cream" />)}
        </div>
      )}

      {result?.error && !pending && (
        <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{result.error}</p>
      )}

      {ideas && !pending && (
        <div className="mt-6 space-y-8">
          <p className="text-xs text-muted">
            {ideas.source === "ai" ? "✨ Personalised with AI" : "Suggestions picked from their interests and description. Press “New ideas” for more."}
          </p>
          <section>
            <h3 className="mb-3 font-semibold">Gift ideas</h3>
            <ul className="space-y-2">
              {ideas.gifts.map((g, i) => (
                <li key={i} className="rounded-xl border border-line p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium">{g.title}</p>
                    <span className="shrink-0 text-xs text-muted">{g.priceRange}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted">{g.why}</p>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h3 className="mb-3 font-semibold">Ways to celebrate</h3>
            <ul className="space-y-2">
              {ideas.plan.map((p, i) => (
                <li key={i} className="rounded-xl border border-line p-4">
                  <p className="font-medium">{p.title}</p>
                  <p className="mt-1 text-sm text-muted">{p.details}</p>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h3 className="mb-3 font-semibold">Birthday wishes</h3>
            <ul className="space-y-2">
              {ideas.wishes.map((w, i) => (
                <li key={i} className="rounded-xl bg-cream p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold tracking-wide text-muted uppercase">{w.tone}</span>
                    <button
                      className="text-xs font-medium text-ink underline-offset-4 hover:underline"
                      onClick={() => {
                        navigator.clipboard?.writeText(w.text);
                        setCopied(i);
                      }}
                    >
                      {copied === i ? "Copied!" : "Copy"}
                    </button>
                  </div>
                  <p className="mt-1 whitespace-pre-line">{w.text}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
