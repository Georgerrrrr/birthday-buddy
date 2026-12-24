import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FriendRoom } from "@/components/friend-room";
import { Avatar } from "@/components/people-ui";
import { requireUser } from "@/lib/dal";
import { getFriend } from "@/lib/friends";
import { friendsDicts } from "@/lib/i18n/friends";
import { getLocale } from "@/lib/i18n/server";

export default async function FriendPage({ params }: PageProps<"/friends/[id]">) {
  const user = await requireUser();
  const f = friendsDicts[await getLocale()];
  const id = Number((await params).id);
  const friend = Number.isInteger(id) ? await getFriend(user.id, id) : undefined;
  if (!friend) notFound();
  return (
    <div className="mx-auto max-w-2xl px-4 pt-4 pb-10">
      <title>{`${friend.name} · Birthday Buddy`}</title>
      <Link href="/friends" className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-muted hover:text-ink">
        <ChevronLeft size={18} aria-hidden /> {f.back}
      </Link>
      <div className="mt-1 mb-4 flex items-center gap-3">
        <Avatar name={friend.name} id={friend.id} />
        <h1 className="min-w-0 flex-1 truncate text-2xl font-extrabold">{friend.name}</h1>
      </div>
      <FriendRoom friendId={friend.id} friendName={friend.name} />
    </div>
  );
}
