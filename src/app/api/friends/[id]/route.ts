import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/dal";
import { currentGame, getFriend, readChat, score } from "@/lib/friends";

export const dynamic = "force-dynamic";

/** Polled every few seconds by the chat page: new messages and the state of the game. */
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "auth" }, { status: 401 });
  const id = Number((await ctx.params).id);
  const friend = Number.isInteger(id) ? await getFriend(user.id, id) : undefined;
  if (!friend) return NextResponse.json({ error: "gone" }, { status: 404 });
  const [messages, game, sc] = await Promise.all([readChat(user.id, id), currentGame(user.id, id), score(user.id, id)]);
  return NextResponse.json(
    {
      messages,
      game: game && { id: game.id, board: game.board, status: game.status, myTurn: game.turnId === user.id, iAmX: game.aId === user.id, won: game.winnerId === user.id, lost: game.status === "won" && game.winnerId !== user.id },
      score: sc,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
