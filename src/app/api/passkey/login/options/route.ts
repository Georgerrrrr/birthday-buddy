import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { NextResponse, type NextRequest } from "next/server";
import { relyingParty, saveChallenge } from "@/lib/passkey";

// Discoverable credentials: the phone shows which account to use, so no email is typed.
export async function POST(req: NextRequest) {
  const { rpID } = relyingParty(req);
  const options = await generateAuthenticationOptions({ rpID, userVerification: "required" });
  await saveChallenge(options.challenge);
  return NextResponse.json(options);
}
