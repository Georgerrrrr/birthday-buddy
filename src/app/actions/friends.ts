"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/dal";
import { addMessage, blockFriend, getFriend, MAX_MESSAGE, playMove, startGame, tooFast, unblockFriend } from "@/lib/friends";

export async function sendFriendMessage(friendId: number, text: string): Promise<boolean> {
  const user = await requireUser();
  const body = String(text ?? "").trim().slice(0, MAX_MESSAGE);
  if (!body || !(await getFriend(user.id, friendId)) || tooFast(user.id)) return false;
  await addMessage(user.id, friendId, body);
  return true;
}

export async function startFriendGame(friendId: number): Promise<void> {
  const user = await requireUser();
  if (await getFriend(user.id, friendId)) await startGame(user.id, friendId);
}

export async function playFriendMove(friendId: number, gameId: number, cell: number): Promise<boolean> {
  const user = await requireUser();
  if (!(await getFriend(user.id, friendId))) return false;
  return playMove(user.id, gameId, cell);
}

export async function blockFriendAction(friendId: number): Promise<void> {
  const user = await requireUser();
  if (friendId !== user.id) await blockFriend(user.id, friendId);
  revalidatePath("/friends");
}

export async function unblockFriendAction(friendId: number): Promise<void> {
  const user = await requireUser();
  await unblockFriend(user.id, friendId);
  revalidatePath("/friends");
}
