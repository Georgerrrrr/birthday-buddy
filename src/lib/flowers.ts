import type { Locale } from "@/lib/i18n/dict";

/**
 * Ordering flowers is a draft: off unless FLOWERS_ENABLED is "1" (everyone) or lists emails (comma separated).
 * Test mode only: the order goes nowhere and nothing typed is stored.
 */
export const flowersEnabled = (email: string) => {
  const v = (process.env.FLOWERS_ENABLED ?? "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);
  return v.includes("1") || v.includes("*") || v.includes(email.toLowerCase());
};

const bg = {
  title: (n: string) => `Цветя за ${n}`,
  lead: "Избираш букет, пишеш картичка, адрес и час. Плащаш с един клик.",
  s1: "1. Букет",
  s2: "2. Картичка",
  s3: "3. Адрес и час",
  bouquets: [
    ["Нежен", "Малък букет в пастелни цветове"],
    ["Любим", "Среден букет"],
    ["Празник", "Голям букет за голям повод"],
  ] as [string, string][],
  cardPh: "Напиши няколко топли думи…",
  cardFrom: "От кого да е картичката?",
  street: "Адрес (улица, номер, вход, етаж)",
  city: "Град",
  cities: ["Варна", "София"],
  examplePrice: "примерна цена",
  deliverOn: (d: string) => `Рожденият ден е ${d}. Може да избереш друг ден.`,
  wishPick: "Или избери готово пожелание:",
  phone: "Телефон на получателя, за куриера",
  date: "Ден",
  hour: "Час на доставка",
  priceNote: "Цената ще я видиш преди да платиш.",
  privacy: "Адресът и телефонът се пазят само докато поръчката е изпълнена, после се изтриват.",
  pay: "Плати с Google Pay",
  notReady: "Поръчките с цветя още не са пуснати. Скоро.",
  testBanner: (p: string) => `ТЕСТ: плащането е пробно, никакви пари не се теглят. Примерна сума ${p} €.`,
  testPaid: "Пробното плащане мина успешно. Нищо не е изпратено и нито лев не е изтеглен.",
  gpayNone: "Google Pay не е наличен на това устройство.",
};
const en: typeof bg = {
  title: (n: string) => `Flowers for ${n}`,
  lead: "Pick a bouquet, write a card, an address and an hour. Pay in one tap.",
  s1: "1. Bouquet",
  s2: "2. Card",
  s3: "3. Address and hour",
  bouquets: [
    ["Gentle", "A small bouquet in soft colours"],
    ["Favourite", "A medium bouquet"],
    ["Festive", "A large bouquet for a big day"],
  ],
  cardPh: "Write a few warm words…",
  cardFrom: "Who is the card from?",
  street: "Address (street, number, entrance, floor)",
  city: "City",
  cities: ["Varna", "Sofia"],
  examplePrice: "example price",
  deliverOn: (d: string) => `The birthday is ${d}. You can pick another day.`,
  wishPick: "Or tap a ready wish:",
  phone: "Recipient's phone, for the courier",
  date: "Day",
  hour: "Delivery hour",
  priceNote: "You will see the price before you pay.",
  privacy: "The address and phone are kept only until the order is done, then deleted.",
  pay: "Pay with Google Pay",
  notReady: "Flower orders are not open yet. Coming soon.",
  testBanner: (p: string) => `TEST: this payment is a trial, no money is taken. Sample amount €${p}.`,
  testPaid: "The test payment succeeded. Nothing was sent and no money was taken.",
  gpayNone: "Google Pay is not available on this device.",
};
export const flowerTexts = (l: Locale) => (l === "bg" ? bg : en);
export type FlowerTexts = typeof bg;
