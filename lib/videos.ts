// Demo store: keeps the user's generations in this browser only.
// Swap these functions for real API calls when the GPU backend is live.

export type Length = "5s" | "10s" | "15s";

export type Video = {
  id: string;
  prompt: string;
  model: string;
  length: Length;
  hasImage: boolean;
  createdAt: number;
  status: "generating" | "done";
};

export const MODELS = [
  { id: "minimax-h3", name: "MiniMax H3", blurb: "Cinematic video with sound" },
] as const;

export const SAMPLE = { src: "/sample.mp4", poster: "/sample-poster.jpg" };

const KEY = "velune.videos.v1";

// Photos picked this session (not saved, to keep storage small).
export const imageCache = new Map<string, string>();

export function loadVideos(): Video[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Video[]) : [];
  } catch {
    return [];
  }
}

function save(list: Video[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, 60)));
  } catch {
    /* storage full or blocked: demo keeps working without history */
  }
}

export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function addVideo(v: Video) {
  save([v, ...loadVideos().filter((x) => x.id !== v.id)]);
}

export function getVideo(id: string | null): Video | undefined {
  if (!id) return undefined;
  return loadVideos().find((v) => v.id === id);
}

export function markDone(id: string) {
  save(loadVideos().map((v) => (v.id === id ? { ...v, status: "done" } : v)));
}
