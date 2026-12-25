import * as z from "zod";

/** Accepts "+359 888 123 456", "(555) 123-4567" etc. Must include a country code. */
export const PhoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s().-]/g, ""))
  .pipe(
    z.union([
      z.literal(""),
      z.string().regex(/^\+[1-9]\d{6,14}$/, {
        error: "phoneInvalid",
      }),
    ]),
  )
  .transform((v) => (v === "" ? null : v));

export const SignupSchema = z.object({
  name: z.string().trim().min(1, { error: "nameRequired" }).max(100),
  email: z.email({ error: "emailInvalid" }).trim().toLowerCase(),
  password: z.string().min(8, { error: "passwordShort" }).max(200),
  phone: PhoneSchema,
  timezone: z.string().max(64).optional(),
});

export const LoginSchema = z.object({
  email: z.email({ error: "emailInvalid" }).trim().toLowerCase(),
  password: z.string().min(1, { error: "passwordRequired" }),
});

const LovedOneBase = z
  .object({
    name: z.string().trim().min(1, { error: "nameRequired" }).max(100),
    relationship: z.string().trim().max(50).default(""),
    birthMonth: z.coerce.number().int().min(1).max(12),
    birthDay: z.coerce.number().int().min(1).max(31),
    birthYear: z
      .union([z.literal(""), z.coerce.number().int().min(1900).max(2100)])
      .transform((v) => (v === "" ? null : v)),
    interests: z.string().trim().max(500).default(""),
    notes: z.string().trim().max(2000).default(""),
    remindDays: z
      .string()
      .optional()
      .transform((v) => {
        if (v === undefined) return undefined;
        const days = [...new Set(v.split(",").map((x) => Number(x.trim())).filter((n) => Number.isInteger(n) && n >= 0 && n <= 60))];
        return days.length ? days.sort((a, b) => b - a).join(",") : null;
      }),
  });

const dayFits = (v: { birthMonth: number; birthDay: number }) =>
  v.birthDay <= [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][v.birthMonth - 1];
const dayInvalid = { error: "dayInvalid", path: ["birthDay"] };

export const LovedOneSchema = LovedOneBase.refine(dayFits, dayInvalid);
/** Name and birthday only: used by the public invite form. */
export const JoinSchema = LovedOneBase.pick({ name: true, birthMonth: true, birthDay: true, birthYear: true }).refine(dayFits, dayInvalid);
/** A person's own birthday. */
export const BirthdaySchema = LovedOneBase.pick({ birthMonth: true, birthDay: true, birthYear: true }).refine(dayFits, dayInvalid);

export const SettingsSchema = z.object({
  phone: PhoneSchema,
  timezone: z.string().trim().min(1).max(64),
  notifyEmail: z.boolean(),
  notifySms: z.boolean(),
  notifyCall: z.boolean(),
  notifyPush: z.boolean(),
  notifyTelegram: z.boolean(),
  reminderDays: z.array(z.coerce.number().int().min(0).max(60)).max(10),
});

// Error and message strings are keys into the i18n dictionary (t.errors / literal keys).
export type FormState = {
  errors?: Record<string, string[] | undefined>;
  message?: string;
  ok?: boolean;
} | undefined;
