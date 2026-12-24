// Gift ideas, plans and wishes that work with no AI and no network.
// Matches the person's interests and description against a small catalog.
import { BG } from "./ideas-bg";
import { GIFT_SEARCH } from "./gift-search";

export type Gift = { title: string; why: string; priceRange: string; search?: string; kind?: "product" | "service"; shop?: string };
export type Plan = { title: string; details: string };
export type Wish = { tone: string; text: string };
export type Ideas = { gifts: Gift[]; plan: Plan[]; wishes: Wish[] };

export type PersonInput = {
  name: string;
  relationship: string;
  interests: string;
  notes: string;
  turning: number | null;
};

type Topic = { keys: string[]; gifts: [string, string, string][]; plans?: [string, string][] };

// [title, why, price]
const TOPICS: Topic[] = [
  { keys: ["garden", "plant", "flower", "rose", "градин", "цвет", "растен", "рози"], gifts: [
    ["Personalised garden tool set", "Quality tools with their name engraved, for the hours they spend outside.", "€30-60"],
    ["Rare seeds or bulbs collection", "Something new to grow and watch come up this season.", "€15-30"],
    ["Visit to a botanical garden or flower show", "A day out among plants, with you.", "€20-50"],
  ], plans: [["Garden morning together", "Help with a garden project, then have breakfast among the flowers."]] },
  { keys: ["cook", "kitchen", "recipe", "готв", "кухн", "рецепт", "italian", "baking", "bak", "печ", "сладк"], gifts: [
    ["Cooking class for two", "Learn a new cuisine together and eat the results.", "€50-120"],
    ["Beautiful apron and quality knife", "Everyday tools they'll think of you when using.", "€30-80"],
    ["Cookbook from a chef they love", "New recipes to try, with a note inside from you.", "€20-40"],
  ], plans: [["Cook their favourite meal", "Recreate a dish they love, or one from a special trip."]] },
  { keys: ["coffee", "кафе", "espresso"], gifts: [
    ["Specialty coffee subscription", "A new bag of great beans every month.", "€25-45/month"],
    ["Hand grinder and pour-over set", "Turns the morning coffee into a small ritual.", "€40-90"],
  ] },
  { keys: ["tea", "чай"], gifts: [["Loose-leaf tea tasting box", "A tour of teas from around the world.", "€20-40"]] },
  { keys: ["wine", "вин", "whisk", "уиск", "beer", "бир"], gifts: [
    ["Tasting at a local winery", "A relaxed afternoon learning and tasting.", "€30-80"],
    ["A bottle from their birth year", "Rare and personal, for a special milestone.", "€50-200"],
  ] },
  { keys: ["book", "read", "книг", "чет", "novel", "роман", "history", "истори"], gifts: [
    ["A signed or first edition of a favourite book", "Something to keep forever on the shelf.", "€30-150"],
    ["E-reader with a few books loaded", "A whole library in their bag.", "€100-180"],
    ["Bookshop gift card and a handwritten list", "Your picks plus the fun of choosing.", "€25-50"],
  ], plans: [["Bookshop and café afternoon", "Browse a big bookshop together and treat them to whatever they pick."]] },
  { keys: ["music", "музик", "concert", "концерт", "jazz", "джаз", "guitar", "китар", "piano", "пиано", "sing"], gifts: [
    ["Concert tickets for an artist they love", "A night they'll talk about for years.", "€40-150"],
    ["Vinyl record of a favourite album", "Classic, personal and great to unwrap.", "€25-40"],
    ["Good wireless headphones", "For music on the go.", "€60-250"],
  ], plans: [["Live music night", "Dinner and a small live gig or jazz bar."]] },
  { keys: ["sport", "спорт", "fitness", "фитнес", "gym", "фитнес", "run", "бяг", "football", "футбол", "tennis", "тенис", "bike", "колел", "cycling"], gifts: [
    ["Tickets to a match", "Cheer for their team in person.", "€30-120"],
    ["Fitness tracker or smart watch", "Helps them keep track of progress.", "€60-250"],
    ["New gear for their sport", "Quality kit they wouldn't buy themselves.", "€30-120"],
  ], plans: [["Active morning", "Do their favourite sport together, then brunch."]] },
  { keys: ["hike", "hiking", "планин", "outdoor", "природ", "camp", "къмп", "nature", "fish", "риб"], gifts: [
    ["Lightweight hiking backpack", "Ready for the next trail.", "€50-120"],
    ["Weekend in a mountain cabin", "Fresh air and quiet, together.", "€120-300"],
    ["Insulated flask and trail snacks hamper", "Small luxuries for long walks.", "€25-45"],
  ], plans: [["Day trip to the mountains", "Pick a scenic trail and a cosy place to eat afterwards."]] },
  { keys: ["travel", "пътув", "trip", "екскурз"], gifts: [
    ["Weekend getaway", "A short trip somewhere they've wanted to see.", "€150-400"],
    ["Scratch-off world map", "To track everywhere they've been.", "€20-35"],
    ["Quality carry-on suitcase", "For the trips ahead.", "€80-200"],
  ] },
  { keys: ["game", "игр", "board", "настолн", "chess", "шах", "puzzle", "пъзел"], gifts: [
    ["A new board game for game nights", "Something fresh to play together.", "€25-60"],
    ["Beautiful wooden chess set", "A classic that looks great on the table.", "€40-120"],
    ["1000-piece puzzle of a place they love", "Hours of calm fun.", "€15-30"],
  ], plans: [["Game night with friends", "Snacks, their favourite games and the people they like most."]] },
  { keys: ["video game", "gaming", "playstation", "xbox", "nintendo", "геймър", "компютърни игри"], gifts: [
    ["A game they've been waiting for", "Check their wishlist first.", "€30-70"],
    ["Gaming headset or controller", "An upgrade they'll use every day.", "€50-150"],
  ] },
  { keys: ["tech", "техн", "gadget", "computer", "компют", "phone", "телефон"], gifts: [
    ["Smart speaker or smart home starter kit", "Fun and useful every day.", "€40-120"],
    ["Fast wireless charger stand", "Small upgrade, used daily.", "€25-50"],
  ] },
  { keys: ["photo", "сним", "фото", "camera", "камер"], gifts: [
    ["Photo book of your best moments together", "Personal and impossible to buy anywhere else.", "€30-60"],
    ["Instant camera with film", "Fun, retro and great at parties.", "€70-120"],
  ] },
  { keys: ["art", "изкуств", "draw", "рису", "paint", "крафт", "craft", "knit", "плет", "museum", "музей"], gifts: [
    ["Premium art supplies set", "Quality paints, pencils or paper to create with.", "€30-80"],
    ["Workshop: pottery, painting or crafts", "A new hands-on skill to try.", "€40-90"],
    ["Museum or gallery membership", "A year of exhibitions.", "€40-80"],
  ], plans: [["Gallery and dinner", "Visit an exhibition, then talk about it over dinner."]] },
  { keys: ["fashion", "мода", "cloth", "дрех", "beauty", "козмет", "makeup", "грим", "perfume", "парфюм", "spa", "спа"], gifts: [
    ["Spa day or massage voucher", "Proper time to relax.", "€50-150"],
    ["Their favourite perfume", "A classic that always feels special.", "€50-120"],
    ["Quality scarf or leather accessory", "Stylish and long-lasting.", "€40-120"],
  ] },
  { keys: ["dog", "куче", "cat", "кот", "кот", "pet", "домашн любим"], gifts: [
    ["Custom portrait of their pet", "A painting or illustration of their furry friend.", "€40-100"],
    ["Treat box for them and their pet", "Something for both of them.", "€25-50"],
  ] },
  { keys: ["movie", "film", "филм", "кино", "series", "сериал", "netflix"], gifts: [
    ["Streaming subscription for a year", "Endless movie nights.", "€60-150"],
    ["Mini projector for movie nights", "Turns any wall into a cinema.", "€80-200"],
  ], plans: [["Cinema night", "Their pick of film, popcorn and a late dinner."]] },
  { keys: ["yoga", "йога", "meditat", "медитац", "wellness"], gifts: [
    ["Quality yoga mat and blocks", "Comfortable for daily practice.", "€40-90"],
    ["Retreat or class pass", "A few weeks of classes at a studio.", "€50-150"],
  ] },
  { keys: ["car", "кола", "автомоб", "drive", "шофир"], gifts: [
    ["Track day or driving experience", "Pure adrenaline for a car lover.", "€100-300"],
    ["Premium car care kit", "Everything to keep the car shining.", "€30-60"],
  ] },
];

const GENERIC: Gift[] = [
  { title: "A handwritten letter and a memory jar", why: "Notes of favourite memories together. Costs little, means a lot.", priceRange: "€5-15" },
  { title: "Photo book of the year", why: "Your best pictures together, printed and bound.", priceRange: "€30-60" },
  { title: "Experience voucher", why: "A dinner, a show or a class: memories beat things.", priceRange: "€40-120" },
  { title: "Flowers delivered with a personal card", why: "Classic, and a lovely surprise at the door.", priceRange: "€25-60" },
  { title: "Their favourite treat, made special", why: "A cake from their favourite bakery, or their favourite sweets in a nice box.", priceRange: "€15-40" },
];

const GENERIC_PLANS: Plan[] = [
  { title: "Breakfast surprise", details: "Start the day with their favourite breakfast and a card." },
  { title: "Dinner at their favourite place", details: "Book a table where they love to eat and invite the people they love." },
  { title: "Video messages from friends", details: "Collect short video wishes from friends and family and play them together." },
  { title: "A day without chores", details: "Take over their tasks for the day so they can just enjoy it." },
];

const has = (text: string, keys: string[]) => keys.some((k) => text.includes(k));

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const looksBulgarian = (p: PersonInput) => /[\u0400-\u04FF]/.test(`${p.interests} ${p.notes} ${p.relationship} ${p.name}`);

export type Gender = "m" | "f" | "u";

const REL_F = ["мама", "майка", "баба", "леля", "сестра", "дъщеря", "съпруга", "жена", "приятелка", "вуйна", "лелк", "братовчедка", "снаха", "зълва", "тъща", "свекърва", "племенница", "внучка", "кума", "колежка", "mother", "mom", "mum", "grandma", "grandmother", "sister", "wife", "girlfriend", "aunt", "daughter", "niece", "granddaughter"];
const REL_M = ["татко", "тате", "баща", "дядо", "вуйчо", "чичо", "стрико", "брат", "син", "съпруг", "мъж", "приятел", "зет", "шурей", "свако", "племенник", "внук", "кум", "колега", "шеф", "father", "dad", "grandpa", "grandfather", "brother", "husband", "boyfriend", "uncle", "son", "nephew", "grandson"];
const NAME_M = new Set(["никола", "георги", "добри", "васил", "ивайло", "кольо", "жоро", "пешо", "гошо", "митко", "тошо", "ivan", "georgi", "petar", "dimitar", "nikolay", "stefan", "todor", "boris", "plamen", "kiril", "nikola", "john", "david", "michael", "peter", "paul", "james", "mark", "tom", "alex"]);
const NAME_U = new Set(["саша", "саши", "сашо", "сашко", "мони", "ники", "дани", "вики", "кали", "роси", "рени", "мими", "жени", "боби", "деси", "sasha", "alex", "sam", "toni", "тони", "ники", "наско", "mimi", "niki", "dani"]);

/** Best guess of the person's gender from the relationship word first, then the first name. "u" when unsure. */
export function guessGender(name: string, relationship = ""): Gender {
  const words = relationship.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
  if (words.some((w) => REL_F.some((k) => w.startsWith(k)))) return "f";
  if (words.some((w) => REL_M.some((k) => w.startsWith(k)))) return "m";
  const first = (name.trim().toLowerCase().split(/[\s-]+/)[0] ?? "").replace(/[^\p{L}]/gu, "");
  if (!first) return "u";
  if (NAME_U.has(first)) return "u";
  if (NAME_M.has(first)) return "m";
  if (/[\u0400-\u04FF]/.test(first)) {
    if (/[ая]$/.test(first)) return "f";
    if (/[ьйцкнлртмдбвгзпсфхшчщжъ]$/.test(first)) return "m";
    return first.endsWith("о") && first.length > 3 ? "m" : "u";
  }
  return /(a|ia|ie|ine|elle|ette|yna)$/.test(first) ? "f" : "u";
}

// Bulgarian wishes: gendered words come from the person's gender; when unsure, no gendered word is used.
const bgWish = (g: Gender, n: string, age: number | null) => {
  const ag = (m: string, f: string, u: string) => (g === "m" ? m : g === "f" ? f : u);
  const you = ag("здрав и щастлив", "здрава и щастлива", "със здраве и щастие");
  const hand = ag("Нека всичко, за което мечтаеш, дойде при теб, мили", "Нека всичко, за което мечтаеш, дойде при теб, мила", "Нека всичко, за което мечтаеш, дойде при теб");
  const wiser = age ? `${age} години, а изглеждаш все по-добре` : ag("Пак си с година по-мъдър, а изглеждаш все по-добре", "Пак си с година по-мъдра, а изглеждаш все по-добре", "Година по-мъдро, а все така страхотно");
  const dear = ag("скъпи", "скъпа", "");
  return [
    { tone: "Сърдечно", text: `Честит рожден ден, ${n}! 🎂 Благодаря ти, че си в живота ми. Пожелавам ти здраве, много усмивки и година, пълна с хубави моменти${age ? ` – ${age} ти отиват чудесно` : ""}. Обичам те!` },
    { tone: "Забавно", text: `Честит рожден ден, ${n}! 🎉 ${wiser} – сподели тайната! Да ти е сладка тортата и лек махмурлукът 😄` },
    { tone: "Кратко съобщение", text: `Честит рожден ден, ${n}! 🥳 Бъди ${you}! Прегръдки!` },
    { tone: "Топло", text: `${n}, честит рожден ден! 💐 ${hand}. Да се смееш повече, да се тревожиш по-малко и да имаш до себе си хората, които обичаш.` },
    { tone: "Забавно", text: `Честит рожден ден, ${n}! 🎈 Свещите на тортата вече са повече от тортата, но ти си все така ${ag("страхотен", "страхотна", "страхотно")}. Наздраве! 🥂` },
    { tone: "Кратко съобщение", text: `Много години, ${n}! 🎁 Нека този ден е толкова хубав, колкото си ти. Весел празник${dear ? `, ${dear}` : ""}!` },
    { tone: "Сърдечно", text: `${n}, днес е твоят ден! ✨ Радвам се, че те има. Желая ти мечтите да се сбъдват, а всеки ден да носи по една причина да се усмихнеш. Честит рожден ден!` },
    { tone: "Кратко съобщение", text: `Честит рожден ден, ${n}! 🎂 Нека годината бъде щедра и успешна за теб. Чакам те на тортата!` },
  ];
};
const enWish = (n: string, age: number | null) => [
  { tone: "Heartfelt", text: `Happy birthday, ${n}! 🎂 I'm so grateful to have you in my life. Wishing you health, lots of laughter and a year full of good moments${age ? `. ${age} looks wonderful on you` : ""}. Love you!` },
  { tone: "Funny", text: `Happy birthday, ${n}! 🎉 ${age ? `${age} and still looking this good?` : "Another year wiser and somehow even cooler?"} Please share the secret. May your cake be big and your hangover small 😄` },
  { tone: "Short text", text: `Happy birthday, ${n}! 🥳 Have the best day. Big hugs!` },
  { tone: "Warm", text: `${n}, happy birthday! 💐 May everything you dream of find its way to you this year. Laugh more, worry less, and keep the people you love close.` },
  { tone: "Funny", text: `Happy birthday, ${n}! 🎈 There are more candles than cake now, but you're still brilliant. Cheers! 🥂` },
  { tone: "Short text", text: `Many happy returns, ${n}! 🎁 Hope today is as wonderful as you are.` },
  { tone: "Heartfelt", text: `${n}, today is your day! ✨ I'm so glad you exist. Wishing you dreams that come true and a reason to smile every day. Happy birthday!` },
];

/** Three wishes, a different random mix each call (one per tone), in the right gender. */
function wishes(p: PersonInput, bg: boolean): Wish[] {
  const pool = bg ? bgWish(guessGender(p.name, p.relationship), p.name, p.turning) : enWish(p.name, p.turning);
  const picked = shuffle(pool).slice(0, 3);
  return picked.sort((a, b) => a.tone.localeCompare(b.tone, "bg"));
}

function searchFor(title: string, bg: boolean) {
  const s = GIFT_SEARCH[title];
  return s ? { search: bg ? s.bg : s.en, kind: s.kind, ...(s.shop ? { shop: s.shop } : {}) } : {};
}

/** With a locale, everything is in that one language; without, it follows the text the person was described in. */
export function builtinIdeas(p: PersonInput, locale?: "en" | "bg"): Ideas {
  const bg = locale ? locale === "bg" : looksBulgarian(p);
  const text = `${p.interests} ${p.notes}`.toLowerCase();
  const rel = p.relationship.toLowerCase();
  const matched = TOPICS.filter((t) => has(text, t.keys));

  // Round-robin across matched topics so variety beats one topic.
  const pools = shuffle(matched).map((t) => shuffle(t.gifts));
  const gifts: Gift[] = [];
  for (let i = 0; gifts.length < 5 && pools.some((pl) => pl.length); i++) {
    const pl = pools[i % pools.length];
    const g = pl.shift();
    if (g) gifts.push({ title: g[0], why: g[1], priceRange: g[2] });
  }
  for (const g of shuffle(GENERIC)) if (gifts.length < 5) gifts.push(g);

  const plans: Plan[] = shuffle(matched.flatMap((t) => (t.plans ?? []).map(([title, details]) => ({ title, details }))));
  if (p.turning && p.turning % 10 === 0) {
    plans.unshift(
      bg
        ? { title: `Голямо парти за ${p.turning}`, details: `Кръглата годишнина заслужава празник: събери приятели и семейство, може и със слайдшоу от ${p.turning}-те години на ${p.name}.` }
        : { title: `A big ${p.turning}th party`, details: `A round birthday deserves a celebration: gather friends and family, maybe with a slideshow of ${p.name}'s ${p.turning} years.` },
    );
  }
  if (has(rel, ["partner", "wife", "husband", "girlfriend", "boyfriend", "съпруг", "приятелк", "гадже", "любим"])) {
    plans.push({ title: "A surprise date", details: "Plan the whole evening and keep it a secret until you leave the house." });
  }
  if (has(rel, ["mother", "mom", "father", "dad", "майк", "мам", "баща", "тат", "grand", "баб", "дяд"])) {
    plans.push({ title: "Family lunch", details: "Bring the family together for a long lunch, with old photos to look through." });
  }
  for (const g of shuffle(GENERIC_PLANS)) if (plans.length < 3) plans.push(g);

  const tr = <T extends { title: string }>(item: T, second: "why" | "details"): T => {
    const b = bg ? BG[item.title] : undefined;
    return b ? { ...item, title: b[0], [second]: b[1] } : item;
  };
  return {
    gifts: gifts.map((g) => ({ ...tr(g, "why"), ...searchFor(g.title, bg), priceRange: bg ? g.priceRange.replace("/month", "/месец") : g.priceRange })),
    plan: plans.slice(0, 3).map((x) => tr(x, "details")),
    wishes: wishes(p, bg),
  };
}
