import { verifyRegistrationResponse } from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { passkeys } from "@/db/schema";
import { getCurrentUser } from "@/lib/dal";
import { relyingParty, takeChallenge } from "@/lib/passkey";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  const saved = await takeChallenge();
  if (!user || !saved || saved.userId !== user.id) return NextResponse.json({ ok: false }, { status: 400 });
  const { rpID, origin } = relyingParty(req);
  const body = await req.json();
  try {
    const v = await verifyRegistrationResponse({
      response: body.response,
      expectedChallenge: saved.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    });
    if (!v.verified) return NextResponse.json({ ok: false }, { status: 400 });
    const c = v.registrationInfo.credential;
    await db.insert(passkeys).values({
      id: c.id,
      userId: user.id,
      publicKey: isoBase64URL.fromBuffer(c.publicKey),
      counter: c.counter,
      transports: (c.transports ?? []).join(","),
      name: String(body.name ?? "").slice(0, 60),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
