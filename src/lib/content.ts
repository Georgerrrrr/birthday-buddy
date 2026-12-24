import type { Locale } from "@/lib/i18n/dict";

export type Group = { h: string; items: string[] };
export type ContentPage = { title: string; description: string; intro: string; groups: Group[]; cta: string };

export const wishes: Record<Locale, ContentPage> = {
  bg: {
    title: "Пожелания за рожден ден",
    description: "Готови пожелания за рожден ден на български: за майка, татко, приятел, колега, любим човек и дете. Копирай и изпрати.",
    intro: "Не знаеш какво да напишеш? Избери пожелание, добави името и го изпрати по Viber, WhatsApp или SMS.",
    groups: [
      { h: "За майка", items: [
        "Мамо, благодаря ти за всяка прегръдка и за всеки съвет. Бъди здрава и усмихната! Честит рожден ден!",
        "На най-милия човек на света: нека всеки твой ден е изпълнен със здраве, любов и топлина. Честит рожден ден, мамо!",
      ]},
      { h: "За татко", items: [
        "Татко, ти си моят пример за сила и доброта. Желая ти здраве, спокойствие и много поводи за усмивка. Честит рожден ден!",
        "Благодаря ти, че винаги си до мен. Нека новата ти година бъде по-хубава от всички преди нея!",
      ]},
      { h: "За приятел или приятелка", items: [
        "Честит рожден ден! Нека имаш още много причини да се смееш до сълзи и приятели, които да се смеят с теб.",
        "Година по-мъдър, но все така луд! Наздраве за теб и за всичко, което предстои!",
      ]},
      { h: "За колега", items: [
        "Честит рожден ден! Желая ти здраве, лични успехи и много поводи за радост всеки ден.",
        "Приятно е да работя с теб. Нека годината ти донесе всичко, за което мечтаеш!",
      ]},
      { h: "За любим човек", items: [
        "Ти правиш всеки мой ден по-светъл. Честит рожден ден, любов моя!",
        "Още една година заедно е най-хубавият подарък за мен. Обичам те!",
      ]},
      { h: "За дете", items: [
        "Честит рожден ден, мило дете! Расти здраво, смело и любопитно, а мечтите ти нека се сбъдват!",
        "Свещичките са запалени, желанието е пожелано. Нека е най-вкусната торта и най-веселият ден!",
      ]},
    ],
    cta: "Забравяш рождени дни? Birthday Buddy ти напомня навреме и ти предлага пожелание и подарък. Безплатно.",
  },
  en: {
    title: "Birthday wishes",
    description: "Ready-to-send birthday wishes for mum, dad, a friend, a colleague, a partner or a child. Copy and send.",
    intro: "Not sure what to write? Pick a wish, add the name and send it by WhatsApp, Viber or text.",
    groups: [
      { h: "For mum", items: [
        "Mum, thank you for every hug and every piece of advice. Stay healthy and smiling. Happy birthday!",
        "To the dearest person in the world: may every day bring you health, love and warmth. Happy birthday, Mum!",
      ]},
      { h: "For dad", items: [
        "Dad, you are my example of strength and kindness. Wishing you health, peace and plenty to smile about. Happy birthday!",
        "Thank you for always being there. May your new year be better than all the ones before it!",
      ]},
      { h: "For a friend", items: [
        "Happy birthday! May you have many more reasons to laugh until you cry, and friends to laugh with you.",
        "A year wiser but just as crazy! Cheers to you and everything ahead!",
      ]},
      { h: "For a colleague", items: [
        "Happy birthday! Wishing you health, success and something to be happy about every day.",
        "It's a pleasure working with you. May this year bring everything you dream of!",
      ]},
      { h: "For a partner", items: [
        "You make every day brighter. Happy birthday, my love!",
        "Another year together is the best gift I could ask for. I love you!",
      ]},
      { h: "For a child", items: [
        "Happy birthday, sweet child! Grow up healthy, brave and curious, and may your dreams come true!",
        "Candles lit, wish made. May it be the tastiest cake and the happiest day!",
      ]},
    ],
    cta: "Forget birthdays? Birthday Buddy reminds you in time and suggests a wish and a gift. Free.",
  },
};

export const giftIdeas: Record<Locale, ContentPage> = {
  bg: {
    title: "Идеи за подарък за рожден ден",
    description: "Идеи за подарък за рожден ден по получател и бюджет: за нея, за него, за родители, за деца и за колеги.",
    intro: "Най-добрият подарък показва, че си слушал. Ето идеи, от които да тръгнеш.",
    groups: [
      { h: "За майка", items: ["Албум със снимки или фотокнига", "Билети за театър или спа ден", "Хубаво цвете в саксия и ръчно написано писмо"] },
      { h: "За татко", items: ["Качествено портмоне или часовник", "Инструмент или джаджа за хобито му", "Вечеря на любимото му място, само двамата"] },
      { h: "За приятелка", items: ["Свещ, козметика или аромат по неин вкус", "Заедно уъркшоп по рисуване или готвене", "Книга с лично посвещение"] },
      { h: "За приятел", items: ["Билети за мач или концерт", "Игра или аксесоар за любимото му занимание", "Кутия с негови любими лакомства"] },
      { h: "За дете", items: ["Конструктор или настолна игра", "Книжка с приказки с неговото име", "Ден в парка с торта и балони"] },
      { h: "За колега", items: ["Хубаво кафе или чай", "Малко растение за бюрото", "Картичка с подписите на целия екип"] },
    ],
    cta: "Birthday Buddy пази идеите за подарък за всеки близък и ти ги напомня преди рождения му ден. Безплатно.",
  },
  en: {
    title: "Birthday gift ideas",
    description: "Birthday gift ideas by person and budget: for her, for him, for parents, kids and colleagues.",
    intro: "The best gift shows you were listening. Here are ideas to start from.",
    groups: [
      { h: "For mum", items: ["A photo album or photo book", "Theatre tickets or a spa day", "A potted flower and a handwritten letter"] },
      { h: "For dad", items: ["A quality wallet or watch", "A tool or gadget for his hobby", "Dinner at his favourite place, just the two of you"] },
      { h: "For a female friend", items: ["A candle, skincare or a scent she likes", "A painting or cooking workshop together", "A book with a personal dedication"] },
      { h: "For a male friend", items: ["Match or concert tickets", "A game or accessory for his hobby", "A box of his favourite treats"] },
      { h: "For a child", items: ["A building set or board game", "A storybook with their name", "A day at the park with cake and balloons"] },
      { h: "For a colleague", items: ["Good coffee or tea", "A small desk plant", "A card signed by the whole team"] },
    ],
    cta: "Birthday Buddy keeps gift ideas for every loved one and reminds you before the birthday. Free.",
  },
};
