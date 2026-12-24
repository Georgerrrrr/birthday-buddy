import { markSeen, parseSeenToken } from "@/lib/seen";

// The "Seen" button on a push notification posts here.
export async function POST(request: Request) {
  const t = new URL(request.url).searchParams.get("t") ?? "";
  const parsed = parseSeenToken(t);
  if (!parsed) return Response.json({ error: "Invalid" }, { status: 400 });
  await markSeen(parsed.lovedOneId, parsed.birthdayDate, "push");
  return Response.json({ ok: true });
}
