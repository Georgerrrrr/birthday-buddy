import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

/** Loads public/sw.js with a fake worker scope and returns the handlers it registers. */
function loadWorker() {
  const handlers: Record<string, (e: unknown) => void> = {};
  const scope = {
    addEventListener: (type: string, fn: (e: unknown) => void) => (handlers[type] = fn),
    location: { origin: "https://birthdaybuddy.party" },
    caches: { open: async () => ({ addAll: async () => {}, put: async () => {} }), keys: async () => [], match: async () => undefined },
    clients: { claim: async () => {}, matchAll: async () => [], openWindow: async () => {} },
    skipWaiting: async () => {},
    registration: { showNotification: async () => {} },
    Response,
    URL,
    fetch: async () => new Response("ok"),
  } as Record<string, unknown>;
  scope.self = scope;
  vm.createContext(scope);
  vm.runInContext(readFileSync("public/sw.js", "utf8"), scope);
  return { handlers, scope };
}

async function navigate(fetchImpl: () => Promise<Response>) {
  const { handlers, scope } = loadWorker();
  scope.fetch = fetchImpl;
  let answer: Promise<Response> | undefined;
  handlers.fetch({
    request: { method: "GET", url: "https://birthdaybuddy.party/dashboard", mode: "navigate" },
    respondWith: (p: Promise<Response>) => (answer = p),
  });
  assert.ok(answer, "the worker answers page loads");
  return answer;
}

test("a page the server answers normally is passed through untouched", async () => {
  const res = await navigate(async () => new Response("home", { status: 200 }));
  assert.equal(await res.text(), "home");
});

test("no connection: the built-in page is shown, in both languages, and retries by itself", async () => {
  const res = await navigate(async () => {
    throw new TypeError("Failed to fetch");
  });
  const html = await res.text();
  assert.equal(res.status, 200);
  assert.match(html, /data-offline/);
  assert.match(html, /Няма връзка/);
  assert.match(html, /No connection/);
  assert.match(html, /\/api\/version/);
});

for (const status of [502, 503, 504, 522, 530]) {
  test(`server being updated (HTTP ${status}): friendly page instead of the error`, async () => {
    const res = await navigate(async () => new Response("Bad gateway", { status }));
    const html = await res.text();
    assert.match(html, /data-offline/);
    assert.match(html, /Обновяваме, връщаме се след секунди/);
  });
}

test("a normal error page of ours (404) is not replaced", async () => {
  const res = await navigate(async () => new Response("nope", { status: 404 }));
  assert.equal(res.status, 404);
});
