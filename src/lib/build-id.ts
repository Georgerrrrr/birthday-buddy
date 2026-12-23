import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";

let cached: string | undefined;

/** The id Next gave the build that is running (its .next/BUILD_ID file); "dev" while developing. */
export function buildId(): string {
  if (cached) return cached;
  try {
    cached = readFileSync(path.join(/* turbopackIgnore: true */ process.cwd(), ".next", "BUILD_ID"), "utf8").trim();
  } catch {
    cached = "dev";
  }
  return cached;
}
