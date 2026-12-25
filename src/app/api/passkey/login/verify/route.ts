import { eq } from "drizzle-orm";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { passkeys } from "@/db/schema";
import { relyingParty, takeChallenge } from "@/lib/passkey";
import { createSession } from "@/lib/session";

export async function POST(req: NextRequest) {
  const saved = await takeChallenge();
  const body = await req.json();
  const fail = () => NextResponse.json({ ok: false }, { status: 400 });
  if (!saved) return fail();
  const row = await db.query.passkeys.findFirst({ where: eq(passkeys.id, String(body.response?.id ?? "")) });
  if (!row) return fail();
  const { rpID, origin } = relyingParty(req);
  try {
    const v = await verifyAuthenticationResponse({
      response: body.response,
      expectedChallenge: saved.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
      credential: {
        id: row.id,
        publicKey: isoBase64URL.toBuffer(row.publicKey),
        counter: row.counter,
        transports: row.transports ? (row.transports.split(",") as never) : undefined,
      },
    });
    if (!v.verified) return fail();
    await db.update(passkeys).set({ counter: v.authenticationInfo.newCounter }).where(eq(passkeys.id, row.id));
    await createSession(row.userId);
    return NextResponse.json({ ok: true });
  } catch {
    return fail();
  }
}
