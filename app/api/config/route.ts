import { realMode } from "@/lib/modal";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ real: realMode() });
}
