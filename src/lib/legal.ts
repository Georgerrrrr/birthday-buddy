// Privacy policy and terms, in English and Bulgarian. Plain sections, rendered by /privacy and /terms.
import type { Locale } from "./i18n/dict";

export type LegalDoc = { title: string; updated: string; sections: { h: string; p: string[] }[] };

const contact = () => process.env.CONTACT_EMAIL ?? "birthdaybuddy.bg@gmail.com";

export function privacy(locale: Locale): LegalDoc {
  const c = contact();
  if (locale === "bg") {
    return {
      title: "Политика за поверителност",
      updated: "Последна промяна: 19 декември 2026",
      sections: [
        { h: "Кои сме ние", p: [`Birthday Buddy е услуга, която ти напомня за рождените дни на хората, които обичаш. За въпроси пиши на ${c}.`] },
        { h: "Какви данни събираме", p: [
          "За теб: име, имейл, телефон (ако го въведеш), часова зона, език и настройки за напомняния. Паролата пазим само криптирана.",
          "Ако влезеш с Google, получаваме от Google само името, имейла и идентификатор на профила. Нямаме достъп до пощата, контактите или файловете ти.",
          "За хората, които добавяш: име, рожден ден, връзка с теб, интереси и описание. Въвеждаш ги ти и ги виждаш само ти.",
        ] },
        { h: "За какво ги използваме", p: [
          "Само за да ти изпращаме напомняния (имейл, известия, SMS или обаждане, според избора ти) и за да предлагаме идеи за подаръци и пожелания.",
          "Не продаваме и не споделяме данните ти с рекламодатели.",
        ] },
        { h: "Кой друг ги обработва", p: [
          "Използваме доставчици само за изпращане: имейл (Google Gmail или Resend), SMS и обаждания (Twilio), браузърни известия (Google, Apple, Mozilla). Те получават само нужното за съответното съобщение.",
        ] },
        { h: "Колко време ги пазим", p: ["Докато имаш профил. Когато изтриеш човек или профила си, данните се изтриват."] },
        { h: "Твоите права", p: [`Можеш да видиш, промениш или изтриеш данните си от сайта по всяко време, или да ни пишеш на ${c}. Имаш и правата по GDPR, включително да подадеш жалба до Комисията за защита на личните данни.`] },
        { h: "Бисквитки", p: ["Използваме само необходими бисквитки: за вход в профила и за избрания език. Без рекламни и проследяващи бисквитки."] },
      ],
    };
  }
  return {
    title: "Privacy policy",
    updated: "Last updated: 19 December 2026",
    sections: [
      { h: "Who we are", p: [`Birthday Buddy reminds you of the birthdays of people you love. Questions? Email ${c}.`] },
      { h: "What we collect", p: [
        "About you: name, email, phone (if you add it), time zone, language and reminder settings. Passwords are stored only as secure hashes.",
        "If you sign in with Google, we receive only your name, email address and account ID from Google. We never access your mail, contacts or files.",
        "About the people you add: name, birthday, how you know them, interests and description. You enter them and only you can see them.",
      ] },
      { h: "How we use it", p: [
        "Only to send your reminders (email, notifications, text or call, as you choose) and to suggest gift ideas and wishes.",
        "We never sell your data or share it with advertisers.",
      ] },
      { h: "Who else processes it", p: [
        "We use providers only for delivery: email (Google Gmail or Resend), texts and calls (Twilio), browser notifications (Google, Apple, Mozilla). They receive only what each message needs.",
      ] },
      { h: "How long we keep it", p: ["For as long as you have an account. When you delete a person or your account, the data is deleted."] },
      { h: "Your rights", p: [`You can view, change or delete your data on the site at any time, or email ${c}. You also have your rights under the GDPR, including complaining to your data protection authority.`] },
      { h: "Cookies", p: ["Only essential cookies: to keep you signed in and remember your language. No advertising or tracking cookies."] },
    ],
  };
}

export function terms(locale: Locale): LegalDoc {
  const c = contact();
  if (locale === "bg") {
    return {
      title: "Условия за ползване",
      updated: "Последна промяна: 19 декември 2026",
      sections: [
        { h: "Услугата", p: ["Birthday Buddy ти напомня за рождени дни и предлага идеи за подаръци и пожелания. Стараем се напомнянията да пристигат навреме, но не можем да гарантираме доставката от имейл, SMS и други доставчици."] },
        { h: "Твоят профил", p: ["Пазиш паролата си в тайна и въвеждаш само данни, които имаш право да споделиш. Не използвай услугата за спам или за вреда на други хора."] },
        { h: "Идеите за подаръци", p: ["Идеите и пожеланията са предложения. Ти решаваш какво да купиш или изпратиш."] },
        { h: "Прекратяване", p: ["Можеш да спреш напомнянията или да изтриеш профила си по всяко време."] },
        { h: "Контакт", p: [`Пиши ни на ${c}.`] },
      ],
    };
  }
  return {
    title: "Terms of use",
    updated: "Last updated: 19 December 2026",
    sections: [
      { h: "The service", p: ["Birthday Buddy reminds you of birthdays and suggests gift ideas and wishes. We work hard to deliver reminders on time, but we can't guarantee delivery by email, text and other providers."] },
      { h: "Your account", p: ["Keep your password secret and only enter information you're allowed to share. Don't use the service for spam or to harm others."] },
      { h: "Gift ideas", p: ["Ideas and wishes are suggestions. You decide what to buy or send."] },
      { h: "Ending", p: ["You can stop reminders or delete your account at any time."] },
      { h: "Contact", p: [`Email us at ${c}.`] },
    ],
  };
}
