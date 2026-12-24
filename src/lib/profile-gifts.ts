import "server-only";
import * as z from "zod";

const Schema = z.object({
  gifts: z.array(z.object({ title: z.string(), why: z.string(), priceRange: z.string() })),
});

export type ShotGift = z.infer<typeof Schema>["gifts"][number];
export type ShotImage = { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string };

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

export const hasShotAnalysis = () => Boolean(process.env.GEMINI_API_KEY);

/**
 * Reads screenshots the customer chose to upload and suggests gifts (Google Gemini API, paid tier:
 * Google does not use paid-tier data to improve its products; the free tier is not allowed for EU users).
 * Nothing is stored: the images only live in this request.
 */
export async function giftsFromShots(images: ShotImage[], name: string, budget: string, locale: "en" | "bg"): Promise<ShotGift[]> {
  const system =
    "You suggest birthday gifts. The user shows screenshots of a loved one's profile, taken by the user. " +
    "Look only at interests, hobbies and tastes that help choose a gift. Never mention or infer health, religion, politics, sexual orientation, " +
    "or anything private, never identify other people in the pictures, and never quote private messages. " +
    "Give exactly 5 gifts. Each 'why' is one short sentence about the interest, not about the profile. Price ranges are short, like €20-40. " +
    `Reply in ${locale === "bg" ? "Bulgarian" : "English"}. Prefer things easy to find in a big online shop.`;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [
        {
          role: "user",
          parts: [
            ...images.map((i) => ({ inlineData: { mimeType: i.mediaType, data: i.data } })),
            { text: `Suggest gifts for ${name}.${budget ? ` Budget: ${budget}.` : ""}` },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            gifts: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: { title: { type: "STRING" }, why: { type: "STRING" }, priceRange: { type: "STRING" } },
                required: ["title", "why", "priceRange"],
              },
            },
          },
          required: ["gifts"],
        },
        maxOutputTokens: 2000,
      },
    }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}`);
  const json = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  return Schema.parse(JSON.parse(text)).gifts.slice(0, 5);
}
