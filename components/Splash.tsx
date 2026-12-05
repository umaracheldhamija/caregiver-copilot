"use client";

import { useEffect, useState } from "react";

// The logo, for a moment, every time the app opens. The server sends it in the first
// paint, so it shows before anything else. Skipped for /?demo, which jumps straight in.
const SHOW_MS = 1400;

export default function Splash() {
  const [phase, setPhase] = useState<"show" | "leaving" | "gone">("show");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("demo")) return setPhase("gone");
    const leave = setTimeout(() => setPhase("leaving"), SHOW_MS);
    const gone = setTimeout(() => setPhase("gone"), SHOW_MS + 350);
    return () => {
      clearTimeout(leave);
      clearTimeout(gone);
    };
  }, []);

  if (phase === "gone") return null;
  return (
    <div className={`splash ${phase === "leaving" ? "is-leaving" : ""}`} aria-label="Mandos" role="img">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.svg" alt="" width={96} height={96} />
      <span className="splash-name">Mandos</span>
      <span className="splash-line">Learns your loved one’s normal. Spots the change.</span>
    </div>
  );
}
