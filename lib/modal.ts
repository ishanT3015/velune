// Server-only helpers for the Modal video backend (modal/velune_h3.py).
// Without these env vars the site stays in demo mode.
//   MODAL_API_URL  e.g. https://<workspace>--velune-h3-api.modal.run
//   VELUNE_API_KEY  shared key; the backend only stores its SHA-256

export function realMode() {
  return Boolean(process.env.MODAL_API_URL && process.env.VELUNE_API_KEY);
}

export async function modalFetch(path: string, init: RequestInit = {}) {
  const base = (process.env.MODAL_API_URL ?? "").replace(/\/+$/, "");
  return fetch(`${base}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "X-Velune-Key": process.env.VELUNE_API_KEY ?? "",
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(20000),
  });
}
