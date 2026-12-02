"use client";

import { useState } from "react";

// Record screen. In step 1 the controls are laid out but not wired up yet:
// typing is tagged in step 2, and recording and upload arrive in step 4.
export default function RecordPage() {
  const [note, setNote] = useState("");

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
      <button className="primary" disabled title="Tagging arrives in step 2">
        Add to timeline
      </button>

      <section className="transcript">
        <h2>Transcript</h2>
        <p className="muted">{note || "Your note will appear here."}</p>
      </section>
    </div>
  );
}
