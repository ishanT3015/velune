import Link from "next/link";
import { BackIcon, MoonMark } from "./Icons";

export default function TopBar({ title, back = "/", brand = false }: { title: string; back?: string; brand?: boolean }) {
  return (
    <header className="header">
      <Link href={back} className="icon-btn tap" aria-label="Back">
        <BackIcon />
      </Link>
      <span className={brand ? "brand" : "header-title"} style={brand ? { fontSize: 20 } : undefined}>
        {brand && <MoonMark size={19} />}
        {title}
      </span>
      <span className="spacer-44" />
    </header>
  );
}
