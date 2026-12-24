import "server-only";
import * as z from "zod";

const Schema = z.object({
  gifts: z.array(
    z.object({
      title: z.string(),
      why: z.string(),
      priceRange: z.string(),
      kind: z.enum(["product", "service"]).optional(),
      search: z.string().optional(),
    }),
  ),
});

export type ShotGift = z.infer<typeof Schema>["gifts"][number];
export type ShotImage = { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string };

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const OR_MODEL = process.env.OPENROUTER_MODEL || "google/gemma-4-31b-it:free";

/** Gemini (paid) is for customers. OpenRouter free models are for our own tests only: their providers' data rules are unclear. */
export type ShotsMode = "off" | "demo" | "paid";

/**
 * Off unless a key is set and SHOTS_ALLOWED_EMAILS is "*" (everyone signed in) or lists the person's email (comma separated).
 * "paid" only when GEMINI_PAID=1 says the key has Google billing on (then Google does not use the content to improve its products).
 */
export function shotsMode(email: string): ShotsMode {
  const allowed = (process.env.SHOTS_ALLOWED_EMAILS ?? "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);
  if (!hasShotAnalysis() || !(allowed.includes("*") || allowed.includes(email.toLowerCase()))) return "off";
  return process.env.GEMINI_API_KEY && process.env.GEMINI_PAID === "1" ? "paid" : "demo";
}

const used = new Map<string, number>();
/** Small daily limit per person and for the whole site (kept in memory; resets when the server restarts). */
export function takeShotQuota(userId: number): "ok" | "person" | "site" {
  const day = new Date().toISOString().slice(0, 10);
  const key = `${userId}:${day}`;
  const site = `site:${day}`;
  if ((used.get(site) ?? 0) >= Number(process.env.SHOTS_SITE_DAILY_LIMIT ?? 100)) return "site";
  if ((used.get(key) ?? 0) >= Number(process.env.SHOTS_DAILY_LIMIT ?? 5)) return "person";
  used.set(key, (used.get(key) ?? 0) + 1);
  used.set(site, (used.get(site) ?? 0) + 1);
  return "ok";
}

export const hasShotAnalysis = () => Boolean(process.env.GEMINI_API_KEY || process.env.OPENROUTER_API_KEY);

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
    "Give exactly 5 gifts. For each gift set kind to \"product\" (an item a big online shop sells) or \"service\" (experience, booking, subscription, made-to-order), and search to a 2-4 word generic product phrase in the reply language, without brands or names, like \"безжични слушалки\". Each 'why' is one short sentence about the interest, not about the profile. Price ranges are short, like €20-40. " +
    `Reply in ${locale === "bg" ? "Bulgarian" : "English"}. Prefer things easy to find in a big online shop.`;
  if (!process.env.GEMINI_API_KEY) return viaOpenRouter(images, system, name, budget);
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
                properties: {
                  title: { type: "STRING" },
                  why: { type: "STRING" },
                  priceRange: { type: "STRING" },
                  kind: { type: "STRING", enum: ["product", "service"] },
                  search: { type: "STRING" },
                },
                required: ["title", "why", "priceRange", "kind", "search"],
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

async function viaOpenRouter(images: ShotImage[], system: string, name: string, budget: string): Promise<ShotGift[]> {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENROUTER_API_KEY}` },
    body: JSON.stringify({
      model: OR_MODEL,
      max_tokens: 1500,
      messages: [
        { role: "system", content: `${system} Reply with JSON only: {"gifts":[{"title":"","why":"","priceRange":"","kind":"product","search":""}]}.` },
        {
          role: "user",
          content: [
            ...images.map((i) => ({ type: "image_url", image_url: { url: `data:${i.mediaType};base64,${i.data}` } })),
            { type: "text", text: `Suggest gifts for ${name}.${budget ? ` Budget: ${budget}.` : ""}` },
          ],
        },
      ],
    }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`OpenRouter ${res.status}`);
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = json.choices?.[0]?.message?.content ?? "";
  const m = text.match(/\{[\s\S]*\}/);
  return Schema.parse(JSON.parse(m?.[0] ?? "")).gifts.slice(0, 5);
}
