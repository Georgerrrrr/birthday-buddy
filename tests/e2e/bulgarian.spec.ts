import { expect, test } from "@playwright/test";
import { daysFromNow, db, mockCalls, resetMock } from "./helpers";

test("whole site in Bulgarian: switch, sign up, add, ideas", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Never forget/ })).toBeVisible();
  await page.getByRole("button", { name: "Български" }).click();
  await expect(page.getByRole("heading", { name: "Никога повече не забравяй рожден ден." })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "bg");

  await page.getByRole("link", { name: "Регистрация" }).click();
  await page.getByLabel("Твоето име").fill("Георги");
  await page.getByLabel("Имейл").fill(`bg-${Date.now()}@example.com`);
  await page.getByLabel("Парола").fill("dalgaparola1");
  await page.getByRole("button", { name: "Създай профил" }).click();
  await expect(page.getByText("Все още няма рождени дни")).toBeVisible();

  await page.getByRole("link", { name: "Добави рожден ден" }).click();
  const soon = daysFromNow(3);
  await page.getByLabel("Име", { exact: true }).fill("Мама");
  await page.getByLabel("Месец").selectOption(String(soon.month));
  await page.getByLabel("Ден").fill(String(soon.day));
  await page.getByLabel("Година?").fill("1970");
  await page.getByLabel(/Интереси/).fill("градина, готвене");
  await page.getByRole("button", { name: "Добави" }).click();
  await expect(page.getByText("Мама е добавен/а. Ще ти напомним.")).toBeVisible();
  await expect(page.getByText("След 3 дни")).toBeVisible();

  await page.getByRole("link", { name: /Мама/ }).click();
  await page.getByRole("button", { name: "Дай ми идеи" }).click();
  await expect(page.getByRole("heading", { name: "Идеи за подарък" })).toBeVisible();
  await expect(page.getByText(/Честит рожден ден, Мама!/).first()).toBeVisible();

  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Настройки за напомняния" })).toBeVisible();
  await expect(page.getByText("Безплатно").first()).toBeVisible();
});

test("reminders follow the site language: switch to Bulgarian, test email is all Bulgarian", async ({ page }) => {
  await resetMock();
  const email = `lang-${Date.now()}@example.com`;
  await page.goto("/signup");
  await page.getByLabel("Your name").fill("Radeff");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("supersecret1");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/dashboard/);
  await page.getByRole("button", { name: "Български" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "bg");

  await page.goto("/settings");
  await page.getByRole("button", { name: /пробно напомняне/i }).click();
  await expect(page.getByTestId("test-results")).toContainText("✓");

  const { rows } = await db().execute({ sql: "select locale from users where email = ?", args: [email] });
  expect(rows[0].locale).toBe("bg");
  const mail = (await mockCalls()).find((c) => c.url === "/smtp" && c.headers.to === email);
  const body = decodeMime(mail?.body ?? "");
  expect(body).toContain("Всичко работи");
  expect(body).toContain("Идеи за подарък");
  expect(body).not.toContain("Gift ideas");
  expect(body).not.toContain("Everything works");
});

/** Decodes quoted-printable and base64 parts well enough to search the text. */
function decodeMime(raw: string) {
  const qp = raw.replace(/=\r?\n/g, "").replace(/(=[0-9A-F]{2})+/g, (m) =>
    Buffer.from(m.split("=").slice(1).map((h) => parseInt(h, 16))).toString("utf8"));
  const b64 = [...raw.matchAll(/\r?\n\r?\n([A-Za-z0-9+/=\r\n]{80,})/g)].map((m) => Buffer.from(m[1].replace(/\s/g, ""), "base64").toString("utf8"));
  return [qp, ...b64].join("\n");
}
