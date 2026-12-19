import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";

// Mirrors src/lib/push-image.ts with the e2e SESSION_SECRET.
function sign(params: Record<string, string>) {
  const q = new URLSearchParams(params);
  q.sort();
  q.set("s", createHmac("sha256", "e2e-secret-e2e-secret-e2e-secret-123").update(q.toString()).digest("base64url").slice(0, 22));
  return q.toString();
}

test("push notification picture renders in Bulgarian, and only when signed", async ({ request, page }) => {
  const q = sign({ d: "7", big: "7", u: "дни", t: "до рождения ден на Мария", m: "Събота, 26 декември · навършва 30" });
  const ok = await request.get(`/api/push-image?${q}`);
  expect(ok.status()).toBe(200);
  expect(ok.headers()["content-type"]).toContain("image/png");
  expect((await ok.body()).length).toBeGreaterThan(20_000);
  const bad = await request.get(`/api/push-image?${q.replace("s=", "s=x")}`);
  expect(bad.status()).toBe(404);
  await page.goto(`/api/push-image?${q}`);
  await page.screenshot({ path: "/tmp/push-image-preview.png" });
});
