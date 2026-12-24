import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { lovedOnes, users, type User } from "@/db/schema";
import { readTry, TRY_COOKIE } from "@/lib/try";

export const INVITE_COOKIE = "bb_invite";

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
/** 8 lowercase letters and digits (about 40 bits): readable, no look-alike characters, no dashes. */
export function newInviteCode() {
  return Array.from(randomBytes(8), (b) => ALPHABET[b % ALPHABET.length]).join("");
}

const BG: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sht", ъ: "a", ь: "y", ю: "yu", я: "ya" };
/** First name as a short latin word for the link, e.g. "Георги" becomes "georgi". Empty when there is none. */
export function inviteSlug(name: string) {
  const first = name.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  return [...first].map((c) => BG[c] ?? c).join("").normalize("NFD").replace(/[^a-z0-9]/g, "").slice(0, 20);
}
/** The part of the link after /join/: "georgi-k7m2x9qa". Old links (just the code) keep working. */
export const invitePath = (name: string, code: string) => (inviteSlug(name) ? `${inviteSlug(name)}-${code}` : code);

export async function ensureInviteCode(user: User): Promise<string> {
  if (user.inviteCode) return user.inviteCode;
  for (let i = 0; i < 5; i++) {
    const code = newInviteCode();
    try {
      await db.update(users).set({ inviteCode: code }).where(eq(users.id, user.id));
      return code;
    } catch {
      /* unique clash: try again */
    }
  }
  throw new Error("could not create invite code");
}

/** Accepts the bare code (old links) or "name-code" (new links). */
export async function findInviter(param: string) {
  if (!param) return undefined;
  const exact = await db.query.users.findFirst({ where: eq(users.inviteCode, param) });
  if (exact) return exact;
  const i = param.indexOf("-");
  return i > 0 ? db.query.users.findFirst({ where: eq(users.inviteCode, param.slice(i + 1)) }) : undefined;
}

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
export async function acceptPendingInvite(userId: number, friendLabel: string): Promise<string | undefined> {
  const jar = await cookies();
  // The person tried the site before signing up: that first birthday is added to the new account.
  const tried = readTry(jar.get(TRY_COOKIE)?.value);
  if (tried) {
    jar.delete(TRY_COOKIE);
    try {
      await db.insert(lovedOnes).values({ userId, name: tried.n, relationship: "", birthMonth: tried.m, birthDay: tried.d, birthYear: tried.y });
    } catch (e) {
      console.error("[try]", e);
    }
  }
  await acceptInviteCookie(userId, friendLabel, jar);
  return tried?.n;
}

async function acceptInviteCookie(userId: number, friendLabel: string, jar: Awaited<ReturnType<typeof cookies>>) {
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
