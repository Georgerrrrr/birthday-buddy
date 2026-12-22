import type { Metadata } from "next";
import { AddEachOther, JoinForm } from "@/components/join-form";
import { getCurrentUser } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";
import { inviteDicts } from "@/lib/i18n/invite";
import { findInviter } from "@/lib/invite";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function JoinPage({ params }: PageProps<"/join/[code]">) {
  const { code } = await params;
  const t = inviteDicts[await getLocale()];
  const inviter = await findInviter(code);
  const me = await getCurrentUser();
  if (!inviter) {
    return <div className="mx-auto max-w-md px-4 py-12 text-center"><p className="card">{t.notFound}</p></div>;
  }
  const first = inviter.name.split(" ")[0];
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <title>{`${t.joinTitle(first)} · Birthday Buddy`}</title>
      <h1 className="text-center text-3xl font-extrabold tracking-tight">{t.joinTitle(first)}</h1>
      <p className="mt-2 text-center text-muted">{t.joinLead(first)}</p>
      {me && me.id === inviter.id ? null : me ? (
        me.birthMonth ? <AddEachOther code={code} inviterName={first} /> : <p className="card mt-6 text-center">{t.needOwn}</p>
      ) : (
        <JoinForm code={code} inviterName={first} />
      )}
    </div>
  );
}
