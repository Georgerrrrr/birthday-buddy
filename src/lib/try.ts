import * as z from "zod";

export const TRY_COOKIE = "bb_try";

const Saved = z.object({ n: z.string().min(1).max(100), m: z.number().int().min(1).max(12), d: z.number().int().min(1).max(31), y: z.number().int().nullable() });
export const readTry = (raw: string | undefined) => {
  try {
    return raw ? Saved.parse(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};

/** The try-out before sign-up is built but switched off until TRY_ENABLED=1. */
export const tryEnabled = () => process.env.TRY_ENABLED === "1";
