import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";

// URLs can be overridden for tests; defaults are Google's real endpoints.
export const google = {
  clientId: () => process.env.GOOGLE_CLIENT_ID ?? "",
  clientSecret: () => process.env.GOOGLE_CLIENT_SECRET ?? "",
  authUrl: () => process.env.GOOGLE_AUTH_URL ?? "https://accounts.google.com/o/oauth2/v2/auth",
  tokenUrl: () => process.env.GOOGLE_TOKEN_URL ?? "https://oauth2.googleapis.com/token",
  jwksUrl: () => process.env.GOOGLE_JWKS_URL ?? "https://www.googleapis.com/oauth2/v3/certs",
  issuers: () => (process.env.GOOGLE_ISSUER ? [process.env.GOOGLE_ISSUER] : ["https://accounts.google.com", "accounts.google.com"]),
};

export const googleEnabled = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export function redirectUri() {
  return `${(process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "")}/api/auth/google/callback`;
}

export function pkce() {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge, state: randomBytes(16).toString("base64url") };
}

let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;

export type GoogleProfile = { sub: string; email: string; name: string };

/** Swaps the one-time code for Google's signed ID token and checks it. */
export async function exchangeCode(code: string, verifier: string): Promise<GoogleProfile> {
  const res = await fetch(google.tokenUrl(), {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      code_verifier: verifier,
      client_id: google.clientId(),
      client_secret: google.clientSecret(),
      redirect_uri: redirectUri(),
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) throw new Error(`Google token exchange failed (${res.status}): ${await res.text()}`);
  const { id_token } = (await res.json()) as { id_token?: string };
  if (!id_token) throw new Error("Google returned no ID token");
  jwks ??= createRemoteJWKSet(new URL(google.jwksUrl()));
  const { payload } = await jwtVerify(id_token, jwks, { issuer: google.issuers(), audience: google.clientId() });
  if (typeof payload.sub !== "string" || typeof payload.email !== "string" || payload.email_verified !== true) {
    throw new Error("Google account has no verified email");
  }
  const name = typeof payload.name === "string" && payload.name.trim() ? payload.name.trim() : payload.email.split("@")[0];
  return { sub: payload.sub, email: payload.email.toLowerCase(), name };
}
