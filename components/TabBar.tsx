"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type CSSProperties } from "react";
import { resetDemo, startSetup } from "@/lib/store";

// Four tabs: what needs me, what's changing, the family, what the doctor should know.
const TABS = [
  { href: "/", label: "Today", icon: "/icons/tab-today.svg" },
  { href: "/patterns", label: "Patterns", icon: "/icons/tab-patterns.svg" },
  { href: "/chat", label: "Family", icon: "/icons/tab-chat.svg" },
  { href: "/summary", label: "Brief", icon: "/icons/tab-summary.svg" },
];

export default function TabBar() {
  const pathname = usePathname();

  // Rehearsal helpers: /?reset starts again at onboarding; /?demo skips straight to the set-up dashboard.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.has("reset") || q.has("demo")) {
      if (q.has("demo")) resetDemo();
      else startSetup();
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
