// Server-only helpers for the Modal video backend (modal/velune_h3.py).
// Without these env vars the site stays in demo mode.
//   MODAL_API_URL  e.g. https://<workspace>--velune-h3-api.modal.run
//   MODAL_KEY / MODAL_SECRET  a Modal proxy auth token (Modal → Settings → Proxy auth tokens)

export function realMode() {
  return Boolean(process.env.MODAL_API_URL && process.env.MODAL_KEY && process.env.MODAL_SECRET);
}

export async function modalFetch(path: string, init: RequestInit = {}) {
  const base = (process.env.MODAL_API_URL ?? "").replace(/\/+$/, "");
  return fetch(`${base}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "Modal-Key": process.env.MODAL_KEY ?? "",
      "Modal-Secret": process.env.MODAL_SECRET ?? "",
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(20000),
  });
}
