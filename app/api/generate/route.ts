import { modalFetch, realMode } from "@/lib/modal";

export const dynamic = "force-dynamic";

const SECONDS: Record<string, number> = { "5s": 5, "10s": 10, "15s": 15 };

export async function POST(req: Request) {
  if (!realMode()) return Response.json({ error: "Real videos aren't switched on yet." }, { status: 503 });

  let body: { prompt?: unknown; length?: unknown; aspect?: unknown; quality?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const prompt = typeof body.prompt === "string" ? body.prompt.trim().slice(0, 1200) : "";
  if (!prompt) return Response.json({ error: "Type an idea first." }, { status: 400 });
  const seconds = SECONDS[String(body.length)] ?? 10;
  const aspect = body.aspect === "16:9" ? "16:9" : "9:16";
  const quality = body.quality === "fast" ? "fast" : "hd";

  try {
    const res = await modalFetch("/generate", { method: "POST", body: JSON.stringify({ prompt, seconds, aspect, quality }) });
    if (!res.ok) {
      console.error("modal /generate failed", res.status, (await res.text()).slice(0, 500));
      return Response.json({ error: `Couldn't start your video (${res.status}). Try again.` }, { status: 502 });
    }
    const data = (await res.json()) as { id: string };
    return Response.json({ id: data.id });
  } catch (e) {
    console.error("modal /generate unreachable", e);
    return Response.json({ error: "Couldn't reach the video server. Try again." }, { status: 502 });
  }
}
