import type { Metadata } from "next";
import { AddEachOther, JoinForm } from "@/components/join-form";
import { getCurrentUser } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";
import { inviteDicts } from "@/lib/i18n/invite";
import { findInviter } from "@/lib/invite";

export async function generateMetadata({ params }: PageProps<"/join/[code]">): Promise<Metadata> {
  const { code } = await params;
  const locale = await getLocale();
  const t = inviteDicts[locale];
  const inviter = await findInviter(code);
  const first = inviter?.name.trim().split(" ")[0] ?? "";
  const title = t.joinTitle(first);
  const description = t.joinLead(first);
  const base = process.env.APP_URL ?? "https://birthdaybuddy.party";
  // The picture address carries the language, because link-preview robots send no cookie.
  const image = inviter ? `${base}/api/invite-image?c=${encodeURIComponent(inviter.inviteCode ?? "")}&l=${locale}` : undefined;
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title, description, type: "website", siteName: "Birthday Buddy", url: `${base}/${locale}/join/${code}`,
      locale: locale === "bg" ? "bg_BG" : "en_US",
      ...(image ? { images: [{ url: image, width: 1200, height: 630, alt: title }] } : {}),
    },
    twitter: { card: "summary_large_image", title, description, ...(image ? { images: [image] } : {}) },
  };
}

export default async function JoinPage({ params }: PageProps<"/join/[code]">) {
  const { code } = await params;
  const t = inviteDicts[await getLocale()];
  const inviter = await findInviter(code);
  const me = await getCurrentUser();
  if (!inviter) {
    return <div className="mx-auto max-w-md px-4 py-12 text-center"><p className="card">{t.notFound}</p></div>;
  }
  const first = inviter.name.trim().split(" ")[0];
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
