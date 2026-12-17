"use client";

import { useEffect } from "react";

// Marks browser back/forward so screens skip their entry animation and don't look like a reload.
export default function NavMode() {
  useEffect(() => {
    const onPop = () => (document.documentElement.dataset.nav = "back");
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a");
      if (a && a.getAttribute("aria-label") !== "Back") document.documentElement.dataset.nav = "forward";
    };
    window.addEventListener("popstate", onPop);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("popstate", onPop);
      document.removeEventListener("click", onClick, true);
    };
  }, []);
  return null;
}
