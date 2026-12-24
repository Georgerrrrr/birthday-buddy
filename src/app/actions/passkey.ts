"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { passkeys } from "@/db/schema";
import { requireUser } from "@/lib/dal";

export async function removePasskey(id: string) {
  const user = await requireUser();
  await db.delete(passkeys).where(and(eq(passkeys.id, id), eq(passkeys.userId, user.id)));
  revalidatePath("/settings");
}
