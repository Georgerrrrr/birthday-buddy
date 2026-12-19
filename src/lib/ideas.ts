import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as z from "zod";
import type { LovedOne } from "@/db/schema";
import { nextBirthday, todayIn, monthName } from "./birthdays";

const IdeasSchema = z.object({
  gifts: z
    .array(
      z.object({
        title: z.string(),
        why: z.string(),
        priceRange: z.string(),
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

export type Ideas = z.infer<typeof IdeasSchema>;

let client: Anthropic | null = null;

export async function generateIdeas(
  person: LovedOne,
  fromName: string,
  extra: string,
): Promise<Ideas> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("Gift ideas aren't set up yet: add ANTHROPIC_API_KEY to the server environment.");
  }
  client ??= new Anthropic();

  const next = nextBirthday(person, todayIn("UTC"));
  const facts = [
    `Name: ${person.name}`,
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
      "based on what you're told about the person; avoid generic suggestions. Keep each item to one or two sentences. " +
      "Price ranges should be short, like \"$20-40\". Reply in the language the description and interests are written in (English if unclear).",
    messages: [
      {
        role: "user",
        content: `${fromName} wants help with this birthday:\n\n${facts}`,
      },
    ],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new Error("Couldn't come up with ideas this time. Please try again.");
  }
  return response.parsed_output;
}
