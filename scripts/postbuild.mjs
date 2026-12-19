// Copies static files next to the standalone server (works on Windows, macOS and Linux).
import { cpSync } from "node:fs";
cpSync("public", ".next/standalone/public", { recursive: true });
cpSync(".next/static", ".next/standalone/.next/static", { recursive: true });
