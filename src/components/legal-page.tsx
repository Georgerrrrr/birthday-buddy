import type { LegalDoc } from "@/lib/legal";

export function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <title>{`${doc.title} · Birthday Buddy`}</title>
      <h1 className="text-3xl font-semibold">{doc.title}</h1>
      <p className="mt-2 text-sm text-muted">{doc.updated}</p>
      {doc.sections.map((s) => (
        <section key={s.h} className="mt-8">
          <h2 className="text-lg font-semibold">{s.h}</h2>
          {s.p.map((p) => (
            <p key={p} className="mt-2 leading-relaxed text-muted">{p}</p>
          ))}
        </section>
      ))}
    </article>
  );
}
