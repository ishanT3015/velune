// Keeps the user's generations in this browser (no accounts yet).
// Real videos carry a jobId from the Modal backend and, once done, a url to the mp4.

export type Length = "5s" | "10s" | "15s";
export type Aspect = "9:16" | "16:9";
export type Quality = "hd" | "fast";

export type Video = {
  id: string;
  prompt: string;
  model: string;
  length: Length;
  hasImage: boolean;
  createdAt: number;
  status: "generating" | "done" | "failed";
  real?: boolean;
  jobId?: string;
  url?: string;
  error?: string;
  refs?: number;
  camera?: string;
  sendPrompt?: string; // full prompt sent to the backend (with camera move)
  aspect?: Aspect;
  quality?: Quality;
};

export const MODELS = [
  { id: "minimax-h3", name: "MiniMax H3", blurb: "Cinematic video with sound" },
] as const;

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
    /* storage full or blocked: keeps working without history */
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

export function markDone(id: string, url?: string) {
  save(loadVideos().map((v) => (v.id === id ? { ...v, status: "done", ...(url ? { url } : {}) } : v)));
}

export function updateVideo(id: string, patch: Partial<Video>) {
  save(loadVideos().map((v) => (v.id === id ? { ...v, ...patch } : v)));
}

export function removeVideo(id: string) {
  save(loadVideos().filter((v) => v.id !== id));
}

export function markFailed(id: string, error: string) {
  save(loadVideos().map((v) => (v.id === id ? { ...v, status: "failed", error } : v)));
}

// Asks the server once per page load whether the GPU backend is switched on.
let modePromise: Promise<boolean> | null = null;
export function isRealMode(): Promise<boolean> {
  modePromise ??= fetch("/api/config", { cache: "no-store" })
    .then((r) => r.json())
    .then((d: { real?: boolean }) => Boolean(d.real))
    .catch(() => false);
  return modePromise;
}
