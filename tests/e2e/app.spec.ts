import { expect, test } from "@playwright/test";
import { addPerson, daysFromNow, db, fakeSubscription, mockCalls, resetMock } from "./helpers";

test.describe.configure({ mode: "serial" });

const user = { name: "Radeff", email: `e2e-${Date.now()}@example.com`, password: "supersecret1" };

test("landing page, app manifest, icons and service worker are served", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Never forget a birthday/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start for free" }).first()).toBeVisible();
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBeTruthy();
  expect((await request.get("/sw.js")).ok()).toBeTruthy();
  expect((await request.get("/offline")).ok()).toBeTruthy();
});

test("signed-out visitors are sent to log in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test.describe("signed in", () => {
  test.beforeAll(async ({ browser }) => {
    const page = await (await browser.newContext({ storageState: { cookies: [], origins: [] } })).newPage();
    await page.goto("/signup");
    await page.locator("#name").fill(user.name);
    await page.locator("#email").fill(user.email);
    await page.locator("#phone").fill("+359 888 123 456");
    await page.locator("#password").fill(user.password);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await page.context().storageState({ path: "/tmp/bb-e2e-auth.json" });
    await page.close();
  });
  test.use({ storageState: "/tmp/bb-e2e-auth.json" });

  test("rejects a duplicate sign-up", async ({ browser }) => {
    const page = await (await browser.newContext({ storageState: { cookies: [], origins: [] } })).newPage();
    await page.goto("/signup");
    await page.locator("#name").fill("Someone");
    await page.locator("#email").fill(user.email);
    await page.locator("#password").fill("anotherpass1");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("An account with this email already exists.")).toBeVisible();
  });

  test("add loved ones; dashboard sorts by next birthday", async ({ page }) => {
    const tomorrow = daysFromNow(1);
    const week = daysFromNow(7);
    const later = daysFromNow(100);
    await addPerson(page, { name: "Grandpa", relationship: "Family", ...later, interests: "chess, history" });
    await addPerson(page, { name: "Mom", relationship: "Family", ...tomorrow, year: 1966, interests: "gardening, cooking", notes: "Loves her roses." });
    await addPerson(page, { name: "Alex", relationship: "Friend", ...week, interests: "board games, coffee" });

    await page.goto("/dashboard");
    const names = await page.locator("main ul li a p.font-extrabold").allTextContents();
    expect(names).toEqual(["Mom", "Alex", "Grandpa"]);
    await expect(page.getByLabel("Next birthday")).toContainText("turns 60");
    await expect(page.locator("main ul")).toContainText("turns 60");
    await expect(page.locator("main ul").getByText("1 day", { exact: true })).toBeVisible();
    await expect(page.locator("main ul").getByText("7 days", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "See all" }).click();
    await expect(page.getByRole("heading", { name: "Calendar" })).toBeVisible();
    await expect(page.locator("main").getByText("Grandpa")).toBeVisible();
  });

  test("date wheels: only real days, a date is required, live preview", async ({ page }) => {
    await page.goto("/people/new?mode=manual");
    const form = page.locator("main");
    await form.locator("#name").fill("Nobody");
    await form.getByRole("button", { name: "Save" }).click();
    const sheet = page.getByRole("dialog", { name: "When is the birthday?" });
    await expect(sheet).toBeVisible();
    const [days, months] = [sheet.getByRole("listbox", { name: "Day" }), sheet.getByRole("listbox", { name: "Month" })];
    await months.getByRole("option", { name: "February" }).click();
    await expect(days.getByRole("option")).toHaveCount(29);
    await sheet.getByRole("listbox", { name: "Year" }).getByRole("option", { name: "2023" }).click();
    await expect(days.getByRole("option")).toHaveCount(28);
    await expect(sheet.getByText(/^In \d+ days · turns \d+$/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);
    await expect(page).toHaveURL(/\/people\/new\?mode=manual$/);
  });

  test("gifts from screenshots: pick pictures, get a clear message when AI is off", async ({ page }) => {
    await page.goto("/dashboard");
    await page.getByRole("link", { name: "Gift", exact: true }).click();
    const box = page.getByTestId("profile-gifts");
    await expect(box.getByRole("heading", { name: "Gifts from their profile" })).toBeVisible();
    await expect(box.getByRole("button", { name: "Find gifts" })).toBeDisabled();
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
    await page.getByTestId("shots-input").setInputFiles([{ name: "a.png", mimeType: "image/png", buffer: png }]);
    await box.getByRole("button", { name: "Find gifts" }).click();
    await expect(box.getByRole("alert")).toHaveText("This feature is not switched on yet.");
  });

  test("person hub: countdown, prep, gifts with shops, wishes to share", async ({ page }) => {
    await page.goto("/dashboard");
    // Home "Gift" button goes straight to the gifts.
    await page.getByRole("link", { name: "Gift", exact: true }).click();
    await expect(page).toHaveURL(/\/people\/\d+#gifts$/);
    await expect(page.getByRole("heading", { name: "Mom", exact: true })).toBeVisible();
    await expect(page.getByTestId("days-left")).toHaveText("1");
    await expect(page.getByText("until Mom's birthday")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Gift ideas" })).toBeVisible();
    await expect(page.locator("text=/garden|seed|botanical|cook|apron|cookbook/i").first()).toBeVisible();
    const shop = page.locator("#gifts a[href*='amazon.'], #gifts a[href*='google.']").first();
    await expect(shop).toHaveAttribute("target", "_blank");
    await page.getByRole("button", { name: "More ideas" }).click();
    await expect(page.getByRole("heading", { name: "Gift ideas" })).toBeVisible();
    await page.getByRole("tab", { name: "Wishes" }).click();
    await expect(page.getByText(/Happy birthday, Mom!/).first()).toBeVisible();
    await page.locator("#wishes").getByRole("button", { name: "Send" }).first().click();
    await expect(page.locator("#wishes a[href^='https://wa.me/']").first()).toBeVisible();

    // Prep ticks stay after reload.
    await page.getByRole("tab", { name: "Get ready" }).click();
    await expect(page).toHaveURL(/#prep$/);
    const step = page.locator("#prep").getByRole("checkbox").first();
    await step.click();
    await expect(step).toBeChecked();
    await page.reload();
    await expect(page.locator("#prep").getByRole("checkbox").first()).toBeChecked();

    // "Wish" button on Home goes to the wishes.
    await page.goto("/dashboard");
    await page.getByRole("link", { name: "Wish", exact: true }).click();
    await expect(page).toHaveURL(/#wishes$/);
    await expect(page.getByRole("tab", { name: "Wishes" })).toHaveAttribute("aria-selected", "true");
    await page.locator("#wishes").getByRole("button", { name: "Send" }).first().click();
    await expect(page.locator("#wishes a[href^='https://wa.me/']").first()).toBeVisible();
    // The whole "next birthday" card opens the person.
    await page.goto("/dashboard");
    await page.getByRole("region", { name: "Next birthday" }).click({ position: { x: 30, y: 30 } });
    await expect(page).toHaveURL(/\/people\/\d+$/);
  });

  test("per-person reminders, about, and edit only name and date", async ({ page }) => {
    await page.goto("/dashboard");
    await page.getByRole("link", { name: /Grandpa/ }).click();
    await page.waitForLoadState("networkidle");
    await page.getByRole("tab", { name: "Settings" }).click();
    const remind = page.locator("#remind");
    for (const label of ["1 week before", "1 day before", "On the day"]) {
      const chip = remind.getByRole("button", { name: label });
      if ((await chip.getAttribute("aria-pressed")) === "true") await chip.click();
    }
    await remind.getByRole("button", { name: "Save" }).click();
    await expect(remind.getByText("Choose at least one.")).toBeVisible();
    await remind.getByRole("button", { name: "1 month before" }).click();
    await remind.getByRole("button", { name: "Save" }).click();
    await expect(remind.getByRole("button", { name: "Saved" })).toBeDisabled();

    const about = page.locator("#about");
    await about.locator("#about-notes").fill("Plays chess every Sunday.");
    await about.getByRole("button", { name: "Save" }).click();
    await expect(about.getByText("Saved.")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("tab", { name: "Settings" })).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#about-notes")).toHaveValue("Plays chess every Sunday.");
    await expect(page.locator("#remind").getByRole("button", { name: "1 month before" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#remind").getByRole("button", { name: "1 week before" })).toHaveAttribute("aria-pressed", "false");

    await page.getByText("Edit details").click();
    await expect(page.locator("details #notes")).toHaveCount(0);
    await page.locator("details #name").fill("Grandpa Joe");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("heading", { name: "Grandpa Joe", exact: true })).toBeVisible();
    await expect(page.locator("#about-notes")).toHaveValue("Plays chess every Sunday.");
    await page.locator("details").evaluate((d: HTMLDetailsElement) => (d.open = true));
    await page.getByRole("button", { name: "Remove Grandpa Joe" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("link", { name: /Grandpa/ })).toHaveCount(0);
  });

  test("settings explains how to make reminders loud, and what a website can't do", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByRole("heading", { name: "Make reminders impossible to miss" })).toBeVisible();
    await expect(page.getByText("A long, strong vibration")).toBeVisible();
    await expect(page.getByRole("button", { name: /Set up loud reminders/ })).toBeVisible();
    // The long list is still there for people who want it, folded away.
    await page.getByText("Turn it up on your phone").click();
    await expect(page.getByText(/Brave on Android/)).toBeVisible();
    await expect(page.getByText(/Flash on every notification/)).toBeVisible();
  });

  test("the service worker asks for strong vibration, sound and stays on screen", async ({ request }) => {
    const sw = await (await request.get("/sw.js")).text();
    expect(sw).toContain("requireInteraction: true");
    expect(sw).toContain("silent: false");
    expect(sw).toMatch(/vibrate: \[500, 150/);
    expect(sw).toContain("bb-chime");
  });

  test("settings: SMS and calls are marked coming soon and switched off while Twilio is not set up", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.locator("input[name=notifySms]")).toBeDisabled();
    await expect(page.locator("input[name=notifyCall]")).toBeDisabled();
    await expect(page.getByText("Soon", { exact: true })).toHaveCount(2);
    await expect(page.locator("#phone")).toBeHidden();
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved.")).toBeVisible();
  });

  test("connect Telegram through the bot link", async ({ page, request }) => {
    // Don't actually open Telegram: answer the t.me link locally.
    await page.context().route("https://t.me/**", (r) => r.fulfill({ body: "telegram" }));
    await page.goto("/settings");
    const popup = page.waitForEvent("popup");
    await page.getByRole("button", { name: "Connect Telegram" }).click();
    const tg = await popup;
    const code = new URL(tg.url()).searchParams.get("start");
    expect(tg.url()).toContain("t.me/bb_e2e_bot?start=");
    await tg.close();

    // Bad secret is refused.
    expect((await request.post("/api/telegram/webhook", { data: {} })).status()).toBe(401);
    // Telegram delivers "/start <code>" from the user's chat.
    const res = await request.post("/api/telegram/webhook", {
      headers: { "x-telegram-bot-api-secret-token": "e2e-webhook" },
      data: { message: { chat: { id: 777 }, text: `/start ${code}` } },
    });
    expect(res.ok()).toBeTruthy();
    await expect(page.getByText("Connected. Reminders arrive as Telegram messages.")).toBeVisible({ timeout: 10_000 });
    const calls = await mockCalls();
    expect(calls.some((c) => c.url.includes("/sendMessage") && c.body.includes("Connected"))).toBeTruthy();
  });

  test("test reminder reaches email (Gmail SMTP), Telegram and push", async ({ page }) => {
    const client = db();
    const { rows } = await client.execute({ sql: "select id from users where email = ?", args: [user.email] });
    const sub = fakeSubscription("device1");
    await client.execute({
      sql: "insert into push_subscriptions (user_id, endpoint, p256dh, auth) values (?, ?, ?, ?)",
      args: [rows[0].id, sub.endpoint, sub.p256dh, sub.auth],
    });
    await resetMock();

    await page.goto("/settings");
    await expect(page.getByText("On for 1 device.")).toBeVisible();
    await page.getByRole("button", { name: "Send me a test reminder" }).click();
    const results = page.getByTestId("test-results");
    await expect(results).toContainText("Telegram: sent ✓");
    await expect(results).toContainText("Browser: sent ✓");
    await expect(results).toContainText("Email: sent ✓");

    const calls = await mockCalls();
    expect(calls.some((c) => c.url === "/push/device1")).toBeTruthy();
    const mail = calls.find((c) => c.url === "/smtp");
    expect(mail?.headers.to).toBe(user.email);
    expect(mail?.headers.from).toBe("birthdaybuddy.test@gmail.com");
    expect(mail?.body).toContain("Everything works");
    expect(mail?.body).toContain("Gift ideas");
    expect(mail?.body).toContain("turned on email reminders");
    expect(mail?.body).toContain("List-Unsubscribe");
    expect(mail?.body).toContain("text/html");
    expect(calls.some((c) => c.url.includes("/sendMessage") && c.body.includes("Test reminder"))).toBeTruthy();
  });

  test("reminder job: needs the secret, sends once, then never repeats", async ({ request }) => {
    await resetMock();
    expect((await request.get("/api/cron/reminders")).status()).toBe(401);
    const auth = { headers: { authorization: "Bearer e2e-cron" } };
    const first = await (await request.get("/api/cron/reminders", auth)).json();
    // Mom (tomorrow) and Alex (in 7 days) × email, push, telegram
    expect(first).toMatchObject({ sent: 6, failed: 0 });
    const second = await (await request.get("/api/cron/reminders", auth)).json();
    // Right after the first reminders nothing repeats: repeats wait at least 3 h.
    expect(second).toMatchObject({ sent: 0, skipped: 6, failed: 0 });

    const all = await mockCalls();
    expect(all.filter((c) => c.url === "/smtp").length).toBe(2);
    const tgTexts = all.filter((c) => c.url.includes("/sendMessage")).map((c) => JSON.parse(c.body).text);
    expect(tgTexts.some((t: string) => t.includes("Mom's birthday is tomorrow") && t.includes("turning"))).toBeTruthy();
    expect(tgTexts.some((t: string) => t.includes("Alex's birthday is in 7 days"))).toBeTruthy();
  });

  test("a device that unsubscribed is forgotten", async ({ page }) => {
    const client = db();
    const { rows } = await client.execute({ sql: "select id from users where email = ?", args: [user.email] });
    const gone = fakeSubscription("gone");
    await client.execute({
      sql: "insert into push_subscriptions (user_id, endpoint, p256dh, auth) values (?, ?, ?, ?)",
      args: [rows[0].id, gone.endpoint, gone.p256dh, gone.auth],
    });
    await page.goto("/settings");
    await page.getByRole("button", { name: "Send me a test reminder" }).click();
    await expect(page.getByTestId("test-results")).toContainText("Browser: sent ✓");
    const left = await client.execute({ sql: "select endpoint from push_subscriptions where endpoint like '%gone%'", args: [] });
    expect(left.rows.length).toBe(0);
  });

  test("log out, wrong password, log back in", async ({ browser }) => {
    const page = await (await browser.newContext({ storageState: { cookies: [], origins: [] } })).newPage();
    await page.goto("/login");
    await page.locator("#email").fill(user.email);
    await page.locator("#password").fill("wrong-password");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page.getByText("Wrong email or password.")).toBeVisible();
    await page.locator("#password").fill(user.password);
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await page.goto("/settings");
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL("http://localhost:3100/");
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });
});
