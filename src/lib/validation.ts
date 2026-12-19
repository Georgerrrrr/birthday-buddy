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
        error: "Use international format with country code, e.g. +1 555 123 4567.",
      }),
    ]),
  )
  .transform((v) => (v === "" ? null : v));

export const SignupSchema = z.object({
  name: z.string().trim().min(1, { error: "Please tell us your name." }).max(100),
  email: z.email({ error: "Please enter a valid email." }).trim().toLowerCase(),
  password: z.string().min(8, { error: "Use at least 8 characters." }).max(200),
  phone: PhoneSchema,
  timezone: z.string().max(64).optional(),
});

export const LoginSchema = z.object({
  email: z.email({ error: "Please enter a valid email." }).trim().toLowerCase(),
  password: z.string().min(1, { error: "Please enter your password." }),
});

export const LovedOneSchema = z
  .object({
    name: z.string().trim().min(1, { error: "Name is required." }).max(100),
    relationship: z.string().trim().max(50).default(""),
    birthMonth: z.coerce.number().int().min(1).max(12),
    birthDay: z.coerce.number().int().min(1).max(31),
    birthYear: z
      .union([z.literal(""), z.coerce.number().int().min(1900).max(2100)])
      .transform((v) => (v === "" ? null : v)),
    interests: z.string().trim().max(500).default(""),
    notes: z.string().trim().max(2000).default(""),
  })
  .refine(
    (v) => v.birthDay <= [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][v.birthMonth - 1],
    { error: "That day doesn't exist in that month.", path: ["birthDay"] },
  );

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

export type FormState = {
  errors?: Record<string, string[] | undefined>;
  message?: string;
  ok?: boolean;
} | undefined;
