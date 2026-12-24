import { sql } from "drizzle-orm";
import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  googleId: text("google_id").unique(),
  /** True once the person has checked the name friends see in invites (may be empty: invite without a name). */
  nameConfirmed: integer("name_confirmed", { mode: "boolean" }).notNull().default(false),
  /** Own birthday (needed to invite friends: they get you added automatically). */
  birthMonth: integer("birth_month"),
  birthDay: integer("birth_day"),
  birthYear: integer("birth_year"),
  /** Secret-ish code in the personal "When is your birthday?" link. */
  inviteCode: text("invite_code").unique(),
  phone: text("phone"), // E.164, e.g. +359888123456
  timezone: text("timezone").notNull().default("UTC"),
  locale: text("locale", { enum: ["en", "bg"] }).notNull().default("en"),
  theme: text("theme", { enum: ["peach", "confetti", "evening"] }).notNull().default("peach"),
  notifyEmail: integer("notify_email", { mode: "boolean" }).notNull().default(true),
  notifySms: integer("notify_sms", { mode: "boolean" }).notNull().default(true),
  // Phone call on the birthday itself
  notifyCall: integer("notify_call", { mode: "boolean" }).notNull().default(false),
  notifyPush: integer("notify_push", { mode: "boolean" }).notNull().default(true),
  notifyTelegram: integer("notify_telegram", { mode: "boolean" }).notNull().default(true),
  telegramChatId: text("telegram_chat_id"),
  // One-time code used in the t.me/<bot>?start=<code> link
  telegramLinkCode: text("telegram_link_code").unique(),
  // Comma separated list of "days before" to remind, e.g. "7,1,0"
  reminderDays: text("reminder_days").notNull().default("7,1,0"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const lovedOnes = sqliteTable("loved_ones", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  /** Set when this person has an account of their own (joined through an invite link). */
  linkedUserId: integer("linked_user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  relationship: text("relationship").notNull().default(""),
  birthMonth: integer("birth_month").notNull(), // 1-12
  birthDay: integer("birth_day").notNull(), // 1-31
  birthYear: integer("birth_year"), // optional
  interests: text("interests").notNull().default(""),
  notes: text("notes").notNull().default(""),
  /** Days before the birthday to remind, e.g. "7,1,0"; null uses the account default. */
  remindDays: text("remind_days"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Browser push subscriptions (one per device/browser).
export const pushSubscriptions = sqliteTable("push_subscriptions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// One row per reminder we've sent, so the daily job never sends twice.
export const reminderLog = sqliteTable(
  "reminder_log",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    lovedOneId: integer("loved_one_id")
      .notNull()
      .references(() => lovedOnes.id, { onDelete: "cascade" }),
    birthdayDate: text("birthday_date").notNull(), // YYYY-MM-DD of the occurrence
    daysBefore: integer("days_before").notNull(),
    channel: text("channel").notNull(), // email | sms | call | push | telegram
    sentAt: integer("sent_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    uniqueIndex("reminder_once").on(t.lovedOneId, t.birthdayDate, t.daysBefore, t.channel),
  ],
);

// "Seen" confirmations: once a birthday occurrence is confirmed, the repeat reminders stop.
export const reminderAcks = sqliteTable(
  "reminder_acks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    lovedOneId: integer("loved_one_id")
      .notNull()
      .references(() => lovedOnes.id, { onDelete: "cascade" }),
    birthdayDate: text("birthday_date").notNull(), // YYYY-MM-DD of the occurrence
    channel: text("channel").notNull().default(""), // where it was confirmed: push | email | telegram | app
    seenAt: integer("seen_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [uniqueIndex("reminder_ack_once").on(t.lovedOneId, t.birthdayDate)],
);

export type User = typeof users.$inferSelect;
export type LovedOne = typeof lovedOnes.$inferSelect;

// Passkeys (fingerprint / Face ID / Windows Hello). One row per device credential.
export const passkeys = sqliteTable("passkeys", {
  id: text("id").primaryKey(), // credential id, base64url
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  publicKey: text("public_key").notNull(), // base64url
  counter: integer("counter").notNull().default(0),
  transports: text("transports").notNull().default(""), // comma separated
  name: text("name").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Friends: "blocked" hides the pair from each other (no chat, no game). The friend list itself comes from linked loved_ones rows.
export const friendBlocks = sqliteTable(
  "friend_blocks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    blockedId: integer("blocked_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (t) => [uniqueIndex("friend_block_once").on(t.userId, t.blockedId)],
);

export const friendMessages = sqliteTable("friend_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  fromId: integer("from_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  toId: integer("to_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  readAt: integer("read_at", { mode: "timestamp" }),
});

// One tic-tac-toe game for two friends. board = 9 chars of "x", "o" or "-"; the first player (aId) is x.
export const friendGames = sqliteTable("friend_games", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  aId: integer("a_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  bId: integer("b_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  board: text("board").notNull().default("---------"),
  turnId: integer("turn_id").notNull(),
  status: text("status", { enum: ["playing", "won", "draw"] }).notNull().default("playing"),
  winnerId: integer("winner_id"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
});
