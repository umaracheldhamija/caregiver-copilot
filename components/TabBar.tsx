"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type CSSProperties } from "react";
import { resetDemo } from "@/lib/store";

// Three tabs, one question each: what needs me, is this new, what should the doctor know.
const TABS = [
  { href: "/", label: "Today", icon: "/icons/tab-today.svg" },
  { href: "/patterns", label: "Patterns", icon: "/icons/tab-patterns.svg" },
  { href: "/summary", label: "Summary", icon: "/icons/tab-summary.svg" },
];

export default function TabBar() {
  const pathname = usePathname();

  // Rehearsal helper: open localhost:3000/?reset to start the demo from a clean slate.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("reset")) {
      resetDemo();
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);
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
