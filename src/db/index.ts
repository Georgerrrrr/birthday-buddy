import path from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

// A relative "file:" path is resolved from where you started the app
// (npm sets INIT_CWD), so rebuilding never moves or wipes the database.
function databaseUrl() {
  const url = process.env.DATABASE_URL ?? "file:local.db";
  if (!url.startsWith("file:") || path.isAbsolute(url.slice(5))) return url;
  return `file:${path.join(/* turbopackIgnore: true */ process.env.INIT_CWD ?? process.cwd(), url.slice(5)).replace(/\\/g, "/")}`;
}

const client = createClient({ url: databaseUrl(), authToken: process.env.DATABASE_AUTH_TOKEN });

export const db = drizzle(client, { schema });
