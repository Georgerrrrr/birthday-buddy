import "server-only";
import { and, desc, eq, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { friendBlocks, friendGames, friendMessages, lovedOnes, users } from "@/db/schema";
import { applyMove, EMPTY_BOARD, isFull, winnerMark } from "@/lib/tictactoe";

export const MAX_MESSAGE = 500;

export type Friend = { id: number; name: string };

/**
 * Friends are two accounts that connected through an invite link: each has the other linked in their list.
 * Blocking (by either side) removes the pair from chat and games.
 */
export async function listFriends(userId: number): Promise<Friend[]> {
  const mine = await db.query.lovedOnes.findMany({ where: and(eq(lovedOnes.userId, userId), sql`${lovedOnes.linkedUserId} is not null`) });
  const ids = [...new Set(mine.map((m) => m.linkedUserId!).filter((i) => i !== userId))];
  if (!ids.length) return [];
  const back = await db.query.lovedOnes.findMany({ where: and(inArray(lovedOnes.userId, ids), eq(lovedOnes.linkedUserId, userId)) });
  const mutual = new Set(back.map((b) => b.userId));
  const blocks = await db.query.friendBlocks.findMany({
    where: or(eq(friendBlocks.userId, userId), eq(friendBlocks.blockedId, userId)),
  });
  const hidden = new Set(blocks.map((b) => (b.userId === userId ? b.blockedId : b.userId)));
  const people = await db.query.users.findMany({ where: inArray(users.id, ids) });
  return people
    .filter((p) => mutual.has(p.id) && !hidden.has(p.id))
    .map((p) => ({ id: p.id, name: p.name || mine.find((m) => m.linkedUserId === p.id)?.name || "" }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getFriend(userId: number, friendId: number): Promise<Friend | undefined> {
  return (await listFriends(userId)).find((f) => f.id === friendId);
}

/** People I blocked, so I can unblock them. */
export async function listBlocked(userId: number): Promise<Friend[]> {
  const rows = await db.query.friendBlocks.findMany({ where: eq(friendBlocks.userId, userId) });
  if (!rows.length) return [];
  const people = await db.query.users.findMany({ where: inArray(users.id, rows.map((r) => r.blockedId)) });
  return people.map((p) => ({ id: p.id, name: p.name }));
}

export async function unreadCounts(userId: number): Promise<Map<number, number>> {
  const rows = await db
    .select({ fromId: friendMessages.fromId, n: sql<number>`count(*)` })
    .from(friendMessages)
    .where(and(eq(friendMessages.toId, userId), sql`${friendMessages.readAt} is null`))
    .groupBy(friendMessages.fromId);
  return new Map(rows.map((r) => [r.fromId, Number(r.n)]));
}

export async function totalUnread(userId: number) {
  const m = await unreadCounts(userId);
  const friends = new Set((await listFriends(userId)).map((f) => f.id));
  let n = 0;
  for (const [id, c] of m) if (friends.has(id)) n += c;
  return n;
}

const pair = (a: number, b: number) =>
  or(and(eq(friendMessages.fromId, a), eq(friendMessages.toId, b)), and(eq(friendMessages.fromId, b), eq(friendMessages.toId, a)));

export async function readChat(userId: number, friendId: number, markRead = true) {
  await (markRead &&
    db
      .update(friendMessages)
      .set({ readAt: new Date() })
      .where(and(eq(friendMessages.fromId, friendId), eq(friendMessages.toId, userId), sql`${friendMessages.readAt} is null`)));
  const rows = await db.query.friendMessages.findMany({ where: pair(userId, friendId), orderBy: [desc(friendMessages.id)], limit: 100 });
  return rows.reverse().map((m) => ({ id: m.id, mine: m.fromId === userId, body: m.body, at: m.createdAt.getTime() }));
}

const sent = new Map<number, number[]>();
/** 20 messages a minute per person. */
export function tooFast(userId: number) {
  const now = Date.now();
  const list = (sent.get(userId) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  sent.set(userId, list);
  if (sent.size > 5000) sent.clear();
  return list.length > 20;
}

export async function addMessage(userId: number, friendId: number, body: string) {
  await db.insert(friendMessages).values({ fromId: userId, toId: friendId, body });
}

// ---- game ----
const gamePair = (a: number, b: number) =>
  or(and(eq(friendGames.aId, a), eq(friendGames.bId, b)), and(eq(friendGames.aId, b), eq(friendGames.bId, a)));

export async function currentGame(userId: number, friendId: number) {
  return db.query.friendGames.findFirst({ where: gamePair(userId, friendId), orderBy: [desc(friendGames.id)] });
}

export async function score(userId: number, friendId: number) {
  const rows = await db.query.friendGames.findMany({ where: and(gamePair(userId, friendId), eq(friendGames.status, "won")) });
  return { me: rows.filter((g) => g.winnerId === userId).length, them: rows.filter((g) => g.winnerId === friendId).length };
}

/** Starts a game (the other friend begins after a finished one). Returns the open game if there already is one. */
export async function startGame(userId: number, friendId: number) {
  const last = await currentGame(userId, friendId);
  if (last && last.status === "playing") return last;
  const first = last ? (last.aId === userId ? friendId : userId) : userId;
  const second = first === userId ? friendId : userId;
  const [g] = await db.insert(friendGames).values({ aId: first, bId: second, board: EMPTY_BOARD, turnId: first }).returning();
  return g;
}

export async function playMove(userId: number, gameId: number, cell: number): Promise<boolean> {
  const g = await db.query.friendGames.findFirst({ where: eq(friendGames.id, gameId) });
  if (!g || g.status !== "playing" || g.turnId !== userId || (g.aId !== userId && g.bId !== userId)) return false;
  const mark = g.aId === userId ? "x" : "o";
  const board = applyMove(g.board, cell, mark);
  if (!board) return false;
  const w = winnerMark(board);
  const other = g.aId === userId ? g.bId : g.aId;
  // The turn check in the WHERE keeps a double tap from playing twice.
  const res = await db
    .update(friendGames)
    .set({
      board,
      status: w ? "won" : isFull(board) ? "draw" : "playing",
      winnerId: w ? userId : null,
      turnId: other,
      updatedAt: new Date(),
    })
    .where(and(eq(friendGames.id, g.id), eq(friendGames.turnId, userId), eq(friendGames.board, g.board)));
  return res.rowsAffected === 1;
}

export async function blockFriend(userId: number, friendId: number) {
  await db.insert(friendBlocks).values({ userId, blockedId: friendId }).onConflictDoNothing();
}
export async function unblockFriend(userId: number, friendId: number) {
  await db.delete(friendBlocks).where(and(eq(friendBlocks.userId, userId), eq(friendBlocks.blockedId, friendId)));
}
