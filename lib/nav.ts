// Smooth page changes: uses the browser's View Transitions when available,
// so shared pieces (the prompt, the video frame) glide between screens.
type Router = { push: (href: string) => void; replace: (href: string) => void };

export function go(router: Router, href: string, replace = false) {
  document.documentElement.dataset.nav = "forward";
  const nav = () => (replace ? router.replace(href) : router.push(href));
  const doc = document as Document & { startViewTransition?: (cb: () => Promise<void>) => unknown };
  if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    nav();
    return;
  }
  doc.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        const from = window.location.pathname + window.location.search;
        nav();
        const start = performance.now();
        const wait = () => {
          // rendering is paused during the transition, so poll with timers, not rAF
          if (window.location.pathname + window.location.search !== from || performance.now() - start > 400) {
            setTimeout(resolve, 30);
          } else setTimeout(wait, 16);
        };
        wait();
      }),
  );
}
