import { buildId } from "@/lib/build-id";

// The id of the build that is running now. Open pages compare it with their own.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ build: buildId() }, { headers: { "Cache-Control": "no-store" } });
}
