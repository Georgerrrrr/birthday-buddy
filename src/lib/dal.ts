import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { lovedOnes, users } from "@/db/schema";
import { readSession } from "./session";

/** Current user, or null when signed out. */
export const getCurrentUser = cache(async () => {
  const session = await readSession();
  if (!session) return null;
  const user = await db.query.users.findFirst({ where: eq(users.id, session.userId) });
  return user ?? null;
});

/** Current user; redirects to /login when signed out. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function listLovedOnes(userId: number) {
  return db.query.lovedOnes.findMany({ where: eq(lovedOnes.userId, userId) });
}

export async function getLovedOne(userId: number, id: number) {
  return db.query.lovedOnes.findFirst({
    where: and(eq(lovedOnes.userId, userId), eq(lovedOnes.id, id)),
  });
}
