import { createHmac, timingSafeEqual } from "node:crypto";

// Push notification pictures are rendered by /api/push-image. The URL is signed
// so the route only draws reminders this server created.
const key = () => process.env.SESSION_SECRET ?? "";

export function signPushImage(params: Record<string, string>) {
  const q = new URLSearchParams(params);
  q.sort();
  const sig = createHmac("sha256", key()).update(q.toString()).digest("base64url").slice(0, 22);
  q.set("s", sig);
  return q.toString();
}

export function verifyPushImage(search: URLSearchParams) {
  const q = new URLSearchParams(search);
  const sig = q.get("s") ?? "";
  q.delete("s");
  q.sort();
  const want = createHmac("sha256", key()).update(q.toString()).digest("base64url").slice(0, 22);
  return sig.length === want.length && timingSafeEqual(Buffer.from(sig), Buffer.from(want));
}
