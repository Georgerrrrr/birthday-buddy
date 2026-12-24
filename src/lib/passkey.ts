import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

const COOKIE = "bb_passkey_challenge";

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be set to at least 32 characters");
  return new TextEncoder().encode(secret);
}

/** Relying party: the public site address (APP_URL) or, in development, the request's own host. */
export function relyingParty(req: NextRequest) {
  const base = new URL(process.env.APP_URL ?? req.nextUrl.origin);
  return { rpID: base.hostname, origin: base.origin, rpName: "Birthday Buddy" };
}

/** Keeps the one-time challenge in a short-lived signed cookie, so no server state is needed. */
export async function saveChallenge(challenge: string, userId?: number) {
  const token = await new SignJWT({ challenge, userId })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("5m")
    .sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/passkey",
    maxAge: 300,
  });
}

export async function takeChallenge(): Promise<{ challenge: string; userId?: number } | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  jar.delete({ name: COOKIE, path: "/api/passkey" });
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return { challenge: String(payload.challenge), userId: typeof payload.userId === "number" ? payload.userId : undefined };
  } catch {
    return null;
  }
}
