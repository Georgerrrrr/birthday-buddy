import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FlowerOrder } from "@/components/flower-order";
import { getLovedOne, requireUser } from "@/lib/dal";
import { flowersEnabled, flowerTexts } from "@/lib/flowers";
import { getLocale } from "@/lib/i18n/server";

export default async function FlowersPage({ params }: PageProps<"/people/[id]/flowers">) {
  if (!flowersEnabled()) notFound();
  const user = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const person = await getLovedOne(user.id, id);
  if (!person) notFound();
  const locale = await getLocale();
  const t = flowerTexts(locale);
  const first = person.name.trim().split(" ")[0];
  return (
    <div className="mx-auto max-w-2xl px-4 pt-5 pb-10">
      <title>{`${t.title(first)} · Birthday Buddy`}</title>
      <Link href={`/people/${person.id}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-muted hover:text-ink">
        <ChevronLeft size={18} aria-hidden />{person.name}
      </Link>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight">💐 {t.title(first)}</h1>
      <p className="mt-1 text-muted">{t.lead}</p>
      <FlowerOrder locale={locale} />
    </div>
  );
}
