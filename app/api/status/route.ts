import { modalFetch, realMode } from "@/lib/modal";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!realMode()) return Response.json({ error: "Demo mode" }, { status: 503 });
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "Unknown video" }, { status: 404 });

  try {
    const res = await modalFetch(`/status/${id}`);
    if (res.status === 404) return Response.json({ status: "failed", error: "This video was lost." });
    if (!res.ok) {
      console.error("modal /status failed", res.status, (await res.text()).slice(0, 500));
      return Response.json({ status: "unknown" }, { status: 502 });
    }
    return Response.json(await res.json());
  } catch {
    return Response.json({ status: "unknown" }, { status: 502 });
  }
}
