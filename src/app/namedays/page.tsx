import type { Metadata } from "next";
import Link from "next/link";
import { monthNames } from "@/lib/i18n/dict";
import { getDict } from "@/lib/i18n/server";
import { listNameDays } from "@/lib/namedays";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getDict();
  return locale === "bg"
    ? { title: "Именни дни в България: календар по дати", description: "Кой има имен ден днес? Календар на именните дни в България: Гергьовден, Димитровден, Никулден, Васильовден и още, с имената по дати." }
    : { title: "Bulgarian name days: calendar by date", description: "Who has a name day today? Calendar of Bulgarian name days with the names for each date: St George's, St Demetrius', St Nicholas' and more." };
}

export default async function NameDays() {
  const { locale, t } = await getDict();
  const bg = locale === "bg";
  const { fixed, movable } = listNameDays();
  const months = monthNames(locale);
  const byMonth = new Map<number, typeof fixed>();
  for (const e of fixed) byMonth.set(e.month, [...(byMonth.get(e.month) ?? []), e]);
  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-semibold">{bg ? "Именни дни в България" : "Bulgarian name days"}</h1>
      <p className="mt-3 leading-relaxed text-muted">
        {bg
          ? "Кой има имен ден? Ето календар по дати с имената, които празнуват. Не пропускай нито един: Birthday Buddy ти напомня и за именния ден на близките ти."
          : "Who has a name day? Here is a calendar by date with the names that celebrate. Birthday Buddy also reminds you of your loved ones' name days."}
      </p>
      {[...byMonth.entries()].map(([m, list]) => (
        <section key={m} className="mt-8">
          <h2 className="text-lg font-semibold">{months[m - 1]}</h2>
          <ul className="mt-3 space-y-3">
            {list.map((e) => (
              <li key={`${e.month}-${e.day}-${e.title}`} className="rounded-2xl border border-line bg-surface p-4 leading-relaxed">
                <strong>{e.day} {months[m - 1]}</strong> · {e.title}
                <br />
                <span className="text-muted">{e.names.join(", ")}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="mt-8">
        <h2 className="text-lg font-semibold">{bg ? "Празници с подвижна дата (според Великден)" : "Movable days (counted from Easter)"}</h2>
        <ul className="mt-3 space-y-3">
          {movable.map((e) => (
            <li key={e.title} className="rounded-2xl border border-line bg-surface p-4 leading-relaxed">
              <strong>{e.title}</strong>
              <br />
              <span className="text-muted">{e.names.join(", ")}</span>
            </li>
          ))}
        </ul>
      </section>
      <aside className="mt-10 rounded-2xl bg-accent p-5 text-on-accent">
        <p className="font-semibold">{bg ? "Добави близките си и ще ти напомняме за рождения и именния им ден. Безплатно." : "Add your loved ones and we remind you of their birthday and name day. Free."}</p>
        <Link href="/signup" className="btn-ghost mt-3 inline-flex">{t.ui.startFree}</Link>
      </aside>
    </article>
  );
}
