"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Record" },
  { href: "/timeline", label: "Timeline" },
  { href: "/summary", label: "Visit summary" },
];

export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="bottom-nav">
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={pathname === tab.href ? "tab active" : "tab"}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
