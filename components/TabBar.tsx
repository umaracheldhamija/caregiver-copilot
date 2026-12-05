"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";

// Three tabs, one question each: what needs me, is this new, what should the doctor know.
const TABS = [
  { href: "/", label: "Today", icon: "/icons/tab-today.svg" },
  { href: "/patterns", label: "Patterns", icon: "/icons/tab-patterns.svg" },
  { href: "/summary", label: "Summary", icon: "/icons/tab-summary.svg" },
];

export default function TabBar() {
  const pathname = usePathname();
  return (
    <nav className="tab-bar" aria-label="Main">
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={pathname === tab.href ? "page" : undefined}
        >
          <span
            className="tab-icon"
            aria-hidden
            style={{ "--icon": `url(${tab.icon})` } as CSSProperties}
          />
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
