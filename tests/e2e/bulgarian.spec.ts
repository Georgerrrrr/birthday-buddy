import { expect, test } from "@playwright/test";
import { daysFromNow } from "./helpers";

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
