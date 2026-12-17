import Link from "next/link";
import { BackIcon } from "./Icons";

export default function TopBar({ title, back = "/", brand = false }: { title: string; back?: string; brand?: boolean }) {
  return (
    <header className="header">
      <Link href={back} className="icon-btn tap" aria-label="Back">
        <BackIcon />
      </Link>
      <span className={brand ? "brand" : "header-title"} style={brand ? { fontSize: 20 } : undefined}>
        {title}
      </span>
      <span className="spacer-44" />
    </header>
  );
}
