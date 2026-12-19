// Copies static files next to the standalone server (works on Windows, macOS and Linux),
// and removes the .env copies Next puts there: the real .env in the project folder
// is the only source of settings, so a stale copy can never override it.
import { cpSync, rmSync } from "node:fs";
cpSync("public", ".next/standalone/public", { recursive: true });
cpSync(".next/static", ".next/standalone/.next/static", { recursive: true });
for (const f of [".env", ".env.local", ".env.production", ".env.production.local"]) {
  rmSync(`.next/standalone/${f}`, { force: true });
}
