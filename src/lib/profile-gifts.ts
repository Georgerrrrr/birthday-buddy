import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as z from "zod";

const Schema = z.object({
  gifts: z
    .array(z.object({ title: z.string(), why: z.string(), priceRange: z.string() }))
    .describe("5 specific gift ideas that match what the screenshots show"),
});

export type ShotGift = z.infer<typeof Schema>["gifts"][number];
export type ShotImage = { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string };

let client: Anthropic | null = null;

export const hasShotAnalysis = () => Boolean(process.env.ANTHROPIC_API_KEY);

/**
 * Reads screenshots the customer chose to upload and suggests gifts.
 * Nothing is stored: the images only live in this request.
 */
export async function giftsFromShots(images: ShotImage[], name: string, budget: string, locale: "en" | "bg"): Promise<ShotGift[]> {
  client ??= new Anthropic();
  const response = await client.beta.messages.parse({
    model: "claude-haiku-5-5",
    max_tokens: 2000,
    output_config: { format: betaZodOutputFormat(Schema) },
    system:
      "You suggest birthday gifts. The user shows screenshots of a loved one's profile, taken by the user. " +
      "Look only at interests, hobbies and tastes that help choose a gift. Never mention or infer health, religion, politics, sexual orientation, " +
      "or anything private, never identify other people in the pictures, and never quote private messages. " +
      "Each 'why' is one short sentence about the interest, not about the profile. Price ranges are short, like €20-40. " +
      `Reply in ${locale === "bg" ? "Bulgarian" : "English"}. Prefer things easy to find in a big online shop.`,
    messages: [
      {
        role: "user",
        content: [
          ...images.map((i) => ({ type: "image" as const, source: { type: "base64" as const, media_type: i.mediaType, data: i.data } })),
          { type: "text" as const, text: `Suggest gifts for ${name}.${budget ? ` Budget: ${budget}.` : ""}` },
        ],
      },
    ],
  });
  if (response.stop_reason === "refusal" || !response.parsed_output) throw new Error("no usable output");
  return response.parsed_output.gifts.slice(0, 5);
}
