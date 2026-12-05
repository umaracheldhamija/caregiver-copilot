"use client";

import { usePathname, useRouter } from "next/navigation";
import { update, useAppState } from "@/lib/store";

// Switch between Maria (caregiver) and Dad (patient), from any screen.

export default function UserSwitch() {
  const { view, setupAt } = useAppState();
  const router = useRouter();
  const pathname = usePathname();
  if (!setupAt) return null; // onboarding is showing

  const go = (next: "caregiver" | "patient") => {
    update((s) => ({ ...s, view: next }));
    if (pathname !== "/") router.push("/");
  };

  return (
    <div className="user-switch" role="group" aria-label="Viewing as">
      <button aria-pressed={view === "caregiver"} onClick={() => go("caregiver")}>
        <span className="avatar me" aria-hidden>M</span>Maria
      </button>
      <button aria-pressed={view === "patient"} onClick={() => go("patient")}>
        <span className="avatar dad" aria-hidden>R</span>Dad
      </button>
    </div>
  );
}
