import Link from "next/link";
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
  return (
    <header className="header">
      <Link href={back} className="icon-btn tap" aria-label="Back">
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
