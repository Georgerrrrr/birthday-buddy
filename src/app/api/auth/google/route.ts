import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { google, googleEnabled, pkce, redirectUri } from "@/lib/google";

const OAUTH_COOKIE = "bb_google";

export async function GET(req: NextRequest) {
  const base = process.env.APP_URL ?? req.nextUrl.origin;
  if (!googleEnabled()) return NextResponse.redirect(new URL("/login?error=google", base));
  const { verifier, challenge, state } = pkce();
  const tz = req.nextUrl.searchParams.get("tz") ?? "UTC";
  (await cookies()).set(OAUTH_COOKIE, JSON.stringify({ state, verifier, tz }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/google",
    maxAge: 600,
  });
  const url = new URL(google.authUrl());
  url.search = new URLSearchParams({
    client_id: google.clientId(),
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return NextResponse.redirect(url);
}
