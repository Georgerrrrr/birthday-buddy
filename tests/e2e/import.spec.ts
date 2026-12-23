import path from "node:path";
import { expect, test } from "@playwright/test";

test("phone: import birthdays from vcf, ics and csv in Bulgarian", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "lang", value: "bg", url: baseURL! }]);
  await page.goto("/signup");
  await page.locator("#name").fill("Импорт");
  await page.locator("#email").fill(`imp-${Date.now()}@example.com`);
  await page.locator("#password").fill("supersecret1");
  await page.getByRole("button").filter({ hasText: /Създай|Create/ }).first().click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto("/people/new?mode=manual");
  await page.getByRole("link", { name: "Внеси от телефон или календар" }).click();
  await expect(page.getByRole("heading", { name: "Внеси рождени дни" })).toBeVisible();

  const file = (name: string) => path.join(__dirname, "..", "fixtures", "import", name);
  await page.locator('input[type=file]').setInputFiles(file("c.vcf"));
  await expect(page.getByText("Намерени са 2 рождени дни")).toBeVisible();
  await expect(page.getByText("Иван Петров")).toBeVisible();
  await expect(page.getByText("04.03", { exact: true })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  
  await page.getByRole("checkbox").nth(2).uncheck(); // Мария off (sorted: all, Иван, Мария)
  await page.getByRole("button", { name: "Добави избраните (1)" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText("Иван Петров").first()).toBeVisible();
  await expect(page.getByText("Мария")).toHaveCount(0);

  await page.goto("/people/import");
  await page.locator('input[type=file]').setInputFiles(file("c.ics"));
  await expect(page.getByText("Намерени са 2 рождени дни")).toBeVisible();
  await expect(page.getByText("Пешо")).toBeVisible();
  await expect(page.getByText("Anna Smith")).toBeVisible();

  await page.locator('input[type=file]').setInputFiles(file("c.vcf"));
  await expect(page.getByText("(вече е добавен)")).toBeVisible();

  await page.locator('input[type=file]').setInputFiles(file("c.csv"));
  await expect(page.getByText("Георги Иванов")).toBeVisible();
  await page.getByRole("button", { name: "Добави избраните (2)" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText("Георги Иванов").first()).toBeVisible();
  await expect(page.getByText("Боби").first()).toBeVisible();
});
