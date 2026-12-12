"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS: [string, string][] = [["/", "Simulator"], ["/members", "Members"], ["/method", "Method"]];

export default function Nav() {
  const path = usePathname();
  const on = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <nav className="nav" aria-label="Site">
      <div className="nav-in">
        <Link href="/" className="nav-home">PolicySim</Link>
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className="item" aria-current={on(href) ? "page" : undefined}>{label}</Link>
        ))}
      </div>
    </nav>
  );
}
