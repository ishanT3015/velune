"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { BackIcon } from "./Icons";

export default function TopBar({
  title,
  back = "/",
  brand = false,
  action,
}: {
  title: string;
  back?: string;
  brand?: boolean;
  action?: ReactNode;
}) {
  const router = useRouter();
  return (
    <header className="header">
      <Link
        href={back}
        className="icon-btn tap"
        aria-label="Back"
        onClick={(e) => {
          // go back in history (keeps the previous screen as it was) when we came from inside the site
          if (window.history.length > 1 && document.referrer.startsWith(window.location.origin)) {
            e.preventDefault();
            document.documentElement.dataset.nav = "back";
            router.back();
          }
        }}
      >
        <BackIcon />
      </Link>
      <span className={brand ? "brand" : "header-title"} style={brand ? { fontSize: 20 } : undefined}>
        {brand && title.startsWith("V") ? (
          <>
            <span className="foil-v">V</span>
            {title.slice(1)}
          </>
        ) : (
          title
        )}
      </span>
      {action ?? <span className="spacer-44" />}
    </header>
  );
}
