"use client";

import { useState } from "react";
import Link from "next/link";
import EntryCard from "@/components/EntryCard";
import { saveEntry } from "@/lib/entries";
import type { Entry } from "@/lib/types";

// Record screen. Typing works from step 2; recording and upload arrive in step 4.
export default function RecordPage() {
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"idle" | "tagging" | "error">("idle");
  const [error, setError] = useState("");
  const [lastEntry, setLastEntry] = useState<Entry | null>(null);

  async function addToTimeline() {
    setStatus("tagging");
    setError("");
    try {
      const res = await fetch("/api/tag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: note }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      saveEntry(data);
      setLastEntry(data);
      setNote("");
      setStatus("idle");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setStatus("error");
    }
  }

  return (
    <div className="stack">
      <h1>How is Mom today?</h1>

      <button className="record-button" disabled title="Voice arrives in step 4">
        <span className="record-dot" />
        Tap to record
      </button>

      <label className="upload-button disabled" title="Upload arrives in step 4">
        Upload audio note
        <input type="file" accept="audio/*" disabled hidden />
      </label>

      <div className="divider">or type a note</div>

      <textarea
        className="note-box"
        rows={4}
        placeholder="Mom froze at the doorway twice today and skipped her afternoon dose"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <button
        className="primary"
        disabled={!note.trim() || status === "tagging"}
        onClick={addToTimeline}
      >
        {status === "tagging" ? "Tagging…" : "Add to timeline"}
      </button>
      {status === "error" && <p className="error">{error}</p>}

      <section className="transcript">
        <h2>Transcript</h2>
        <p className="muted">{note || lastEntry?.transcript || "Your note will appear here."}</p>
      </section>

      {lastEntry && (
        <section className="stack">
          <h2>Added to the timeline</h2>
          <EntryCard entry={lastEntry} />
          <Link href="/timeline" className="text-link">
            See this week →
          </Link>
        </section>
      )}
    </div>
  );
}
