import { eq } from "drizzle-orm";
import { db } from "@/db";
import { lovedOnes, users } from "@/db/schema";
import { seenDicts } from "@/lib/i18n/seen";
import { getLocale } from "@/lib/i18n/server";
import { isSeen, markSeen, parseSeenToken } from "@/lib/seen";

export const metadata = { robots: { index: false, follow: false } };

export default async function SeenPage({ params }: PageProps<"/seen/[token]">) {
  const { token } = await params;
  const parsed = parseSeenToken(decodeURIComponent(token));
  const row = parsed
    ? (await db.select({ name: lovedOnes.name, locale: users.locale }).from(lovedOnes).innerJoin(users, eq(users.id, lovedOnes.userId)).where(eq(lovedOnes.id, parsed.lovedOneId)).limit(1))[0]
    : undefined;
  const t = seenDicts[row?.locale ?? (await getLocale())];
  if (!parsed || !row) {
    return <div className="mx-auto max-w-md px-4 py-12 text-center"><p className="card">{t.invalid}</p></div>;
  }
  // The page only shows a button: opening a link (or an email scanner fetching it) never confirms by itself.
  async function confirm() {
    "use server";
    await markSeen(parsed!.lovedOneId, parsed!.birthdayDate, "link");
  }
  const done = await isSeen(parsed.lovedOneId, parsed.birthdayDate);
  const first = row.name.trim().split(" ")[0];
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      {done ? (
        <>
          <p className="text-5xl">✅</p>
          <p className="mt-4 text-lg font-semibold">{t.done(first)}</p>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-extrabold tracking-tight">{t.pageTitle(first)}</h1>
          <p className="mt-2 text-muted">{t.pageLead}</p>
          <form action={confirm} className="mt-8">
            <button type="submit" className="btn-primary h-[54px] w-full text-lg">{t.button}</button>
          </form>
        </>
      )}
    </div>
  );
}
