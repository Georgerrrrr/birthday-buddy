import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as z from "zod";
import type { LovedOne } from "@/db/schema";
import { nextBirthday, todayIn, monthName } from "./birthdays";
import { builtinIdeas, guessGender } from "./ideas-builtin";

const IdeasSchema = z.object({
  gifts: z
    .array(
      z.object({
        title: z.string(),
        why: z.string(),
        priceRange: z.string(),
        kind: z.enum(["product", "service"]).describe("product: an item a big online shop sells; service: an experience, booking, subscription or made-to-order item"),
        search: z.string().describe("2-4 word generic product search phrase in the reply language, e.g. 'безжични слушалки'; no brand, no names"),
      }),
    )
    .describe("5 thoughtful gift ideas"),
  plan: z
    .array(z.object({ title: z.string(), details: z.string() }))
    .describe("3 ideas for how to spend or celebrate the day"),
  wishes: z
    .array(z.object({ tone: z.string(), text: z.string() }))
    .describe("3 birthday wishes in different tones (e.g. heartfelt, funny, short text message)"),
});

type AiIdeas = z.infer<typeof IdeasSchema>;
export type Ideas = Omit<AiIdeas, "gifts"> & {
  gifts: (Omit<AiIdeas["gifts"][number], "kind" | "search"> & { kind?: "product" | "service"; search?: string; shop?: string })[];
  source: "ai" | "builtin";
};

let client: Anthropic | null = null;

export async function generateIdeas(
  person: LovedOne,
  fromName: string,
  extra: string,
  locale: "en" | "bg" = "en",
): Promise<Ideas> {
  const next = nextBirthday(person, todayIn("UTC"));
  const builtin = () => ({
    ...builtinIdeas({ ...person, notes: `${person.notes} ${extra}`, turning: next.turning }, locale),
    source: "builtin" as const,
  });
  // AI is optional: without a key (or if the call fails) use the built-in ideas.
  if (!process.env.ANTHROPIC_API_KEY) return builtin();
  try {
    return { ...(await aiIdeas(person, fromName, extra, next, locale)), source: "ai" };
  } catch (err) {
    console.error("AI ideas failed, using built-in ideas", err);
    return builtin();
  }
}

async function aiIdeas(
  person: LovedOne,
  fromName: string,
  extra: string,
  next: ReturnType<typeof nextBirthday>,
  locale: "en" | "bg",
) {
  client ??= new Anthropic();

  const facts = [
    `Name: ${person.name}`,
    guessGender(person.name, person.relationship ?? "") !== "u" && `Gender (use matching grammatical gender in the wishes): ${guessGender(person.name, person.relationship ?? "") === "m" ? "male" : "female"}`,
    person.relationship && `Relationship to me: ${person.relationship}`,
    `Birthday: ${monthName(person.birthMonth)} ${person.birthDay} (in ${next.daysUntil} days)`,
    next.turning && `Turning: ${next.turning}`,
    person.interests && `Interests: ${person.interests}`,
    person.notes && `Description: ${person.notes}`,
    extra && `Extra context for this year: ${extra}`,
  ]
    .filter(Boolean)
    .join("\n");

  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(IdeasSchema) },
    system:
      "You help people make their loved ones' birthdays special. Give specific, personal, practical ideas " +
      "based on what you're told about the person; avoid generic suggestions. Keep each item to one or two sentences. If the gender is unknown, word the wishes so they need no gendered forms, and never write forms like здрав-slash-а. Make the wishes different each time. " +
      `Price ranges should be short, like "€20-40". Reply in ${locale === "bg" ? "Bulgarian" : "the language the description and interests are written in (English if unclear)"}.`,
    messages: [
      {
        role: "user",
        content: `${fromName} wants help with this birthday:\n\n${facts}`,
      },
    ],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new Error(`No usable AI output (stop_reason=${response.stop_reason})`);
  }
  return response.parsed_output;
}
