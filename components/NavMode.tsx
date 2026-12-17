"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// Marks browser back/forward so screens skip their entry animation and don't look like a reload.
export default function NavMode() {
  // remembers that we've moved inside the site, so Back can use history instead of reloading a page
  const path = usePathname();
  const first = useRef(path);
  useEffect(() => {
    if (path !== first.current) document.documentElement.dataset.inSite = "1";
  }, [path]);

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
