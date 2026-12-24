import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { unblockFriendAction } from "@/app/actions/friends";
import { Avatar } from "@/components/people-ui";
import { requireUser } from "@/lib/dal";
import { listBlocked, listFriends, unreadCounts } from "@/lib/friends";
import { friendsDicts } from "@/lib/i18n/friends";
import { getLocale } from "@/lib/i18n/server";

export default async function FriendsPage() {
  const user = await requireUser();
  const f = friendsDicts[await getLocale()];
  const [friends, unread, blocked] = await Promise.all([listFriends(user.id), unreadCounts(user.id), listBlocked(user.id)]);
  return (
    <div className="mx-auto max-w-2xl px-4 pt-6 pb-10">
      <title>{`${f.title} · Birthday Buddy`}</title>
      <h1 className="text-3xl font-extrabold tracking-tight">{f.title}</h1>
      <p className="mt-1 text-muted">{f.lead}</p>
      {friends.length === 0 ? (
        <div className="card mt-6 text-center">
          <p className="text-lg font-extrabold">{f.empty}</p>
          <p className="mt-1 text-sm text-muted">{f.emptyLead}</p>
          <Link href="/people/new" className="btn-primary mt-4">{f.invite}</Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {friends.map((p) => (
            <li key={p.id}>
              <Link href={`/friends/${p.id}`} className="card flex items-center gap-3 !p-4 transition hover:border-accent">
                <Avatar name={p.name} id={p.id} />
                <span className="min-w-0 flex-1 truncate text-lg font-extrabold">{p.name}</span>
                {unread.get(p.id) ? <span className="pill bg-accent text-on-accent">{f.unread(unread.get(p.id)!)}</span> : null}
                <MessageCircle size={22} className="text-muted" aria-hidden />
              </Link>
            </li>
          ))}
          <li><Link href="/people/new" className="btn-ghost w-full">{f.invite}</Link></li>
        </ul>
      )}
      {blocked.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-extrabold">{f.blocked}</h2>
          <p className="text-sm text-muted">{f.blockedLead}</p>
          <ul className="mt-3 space-y-2">
            {blocked.map((p) => (
              <li key={p.id} className="card flex items-center gap-3 !p-3">
                <Avatar name={p.name} id={p.id} size={36} />
                <span className="min-w-0 flex-1 truncate font-bold">{p.name}</span>
                <form action={unblockFriendAction.bind(null, p.id)}><button className="chip">{f.unblock}</button></form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
