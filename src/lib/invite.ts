import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { lovedOnes, users, type User } from "@/db/schema";

export const INVITE_COOKIE = "bb_invite";

export async function ensureInviteCode(user: User): Promise<string> {
  if (user.inviteCode) return user.inviteCode;
  for (let i = 0; i < 5; i++) {
    const code = randomBytes(6).toString("base64url");
    try {
      await db.update(users).set({ inviteCode: code }).where(eq(users.id, user.id));
      return code;
    } catch {
      /* unique clash: try again */
    }
  }
  throw new Error("could not create invite code");
}

export const findInviter = (code: string) =>
  code ? db.query.users.findFirst({ where: eq(users.inviteCode, code) }) : Promise.resolve(undefined);

/**
 * Makes two accounts friends: each ends up in the other's list, once, linked to the account.
 * `rowId` is the entry the inviter already got from the no-account form (it is linked, not duplicated).
 */
export async function connectFriends(user: User, inviter: User, rowId?: number, friendLabel = "Friend") {
  if (user.id === inviter.id) return;
  const rows = await db.query.lovedOnes.findMany({ where: eq(lovedOnes.userId, inviter.id) });
  if (!rows.some((r) => r.linkedUserId === user.id)) {
    const pending = rowId ? rows.find((r) => r.id === rowId && !r.linkedUserId) : undefined;
    if (pending) {
      await db.update(lovedOnes).set({ linkedUserId: user.id }).where(eq(lovedOnes.id, pending.id));
      if (!user.birthMonth || !user.birthDay) {
        await db
          .update(users)
          .set({ birthMonth: pending.birthMonth, birthDay: pending.birthDay, birthYear: pending.birthYear })
          .where(eq(users.id, user.id));
        user = { ...user, birthMonth: pending.birthMonth, birthDay: pending.birthDay, birthYear: pending.birthYear };
      }
    } else if (user.birthMonth && user.birthDay) {
      await db.insert(lovedOnes).values({
        userId: inviter.id, linkedUserId: user.id, name: user.name || friendLabel, relationship: friendLabel,
        birthMonth: user.birthMonth, birthDay: user.birthDay, birthYear: user.birthYear,
      });
    }
  }
  const mine = await db.query.lovedOnes.findFirst({
    where: and(eq(lovedOnes.userId, user.id), eq(lovedOnes.linkedUserId, inviter.id)),
  });
  if (!mine && inviter.birthMonth && inviter.birthDay) {
    await db.insert(lovedOnes).values({
      userId: user.id, linkedUserId: inviter.id, name: inviter.name || friendLabel, relationship: friendLabel,
      birthMonth: inviter.birthMonth, birthDay: inviter.birthDay, birthYear: inviter.birthYear,
    });
  }
}

/** Called right after a new account is created: finishes an invite the person started on /join. */
export async function acceptPendingInvite(userId: number, friendLabel: string) {
  const jar = await cookies();
  const raw = jar.get(INVITE_COOKIE)?.value;
  if (!raw) return;
  jar.delete(INVITE_COOKIE);
  try {
    const { code, rowId } = JSON.parse(raw) as { code: string; rowId?: number };
    const [inviter, user] = await Promise.all([
      findInviter(code),
      db.query.users.findFirst({ where: eq(users.id, userId) }),
    ]);
    if (inviter && user) await connectFriends(user, inviter, rowId, friendLabel);
  } catch (e) {
    console.error("[invite]", e);
  }
}
