"use client";

import { useEffect, useRef, useState } from "react";
import { dad } from "@/lib/dad";
import { update } from "@/lib/store";

// A voice note in three moves: tap to record, tap to stop, check the text and save.
// The saved note shows up on the doctor summary.
type Phase = "idle" | "recording" | "transcribing" | "review";

type Props = { onClose: () => void; onSaved: () => void; by?: string; typing?: boolean };

export default function NoteSheet({ onClose, onSaved, by = "Maria", typing = false }: Props) {
  const [phase, setPhase] = useState<Phase>(typing ? "review" : "idle");
  const isDad = by !== "Maria";
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  // Count the seconds while recording, so Maria knows it's listening.
  useEffect(() => {
    if (phase !== "recording") return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  // Close on Escape, and stop the microphone if the sheet closes mid-recording.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, [onClose]);

  async function start() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunks.current = [];
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        transcribe(new Blob(chunks.current, { type: rec.mimeType }));
      };
      recorder.current = rec;
      rec.start();
      setSeconds(0);
      setPhase("recording");
    } catch {
      setError("The microphone is blocked. Allow it in the browser, or type the note.");
      setPhase("review");
    }
  }

  function stop() {
    recorder.current?.stop();
    setPhase("transcribing");
  }

  async function transcribe(audio: Blob) {
    const form = new FormData();
    form.append("audio", audio);
    try {
      const res = await fetch("/api/transcribe", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setText(data.text);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Transcription failed. You can type the note instead.");
    }
    setPhase("review");
  }

  function save() {
    const note = text.trim();
    if (!note) return;
    update((s) => ({
      ...s,
      notes: [
        { id: crypto.randomUUID(), date: dad.today, by, text: note, fromVoice: !error && !typing },
        ...s.notes,
      ],
    }));
    onSaved();
    onClose();
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal aria-label="Add a note" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <p className="eyebrow">{isDad ? "A note for your family" : "Note for the care circle"}</p>
        <h2 className="sheet-title display">
          {phase === "recording" ? "Listening…" : phase === "transcribing" ? "Writing it down…" : isDad ? "What would you like to say?" : "What did you notice?"}
        </h2>

        {(phase === "idle" || phase === "recording" || phase === "transcribing") && (
          <div className="mic-area">
            <button
              className={`mic ${phase}`}
              onClick={phase === "idle" ? start : stop}
              disabled={phase === "transcribing"}
              aria-label={phase === "recording" ? "Stop recording" : "Start recording"}
            >
              <span className="mic-core" />
            </button>
            <p className="mic-hint">
              {phase === "idle" && "Tap to talk. Tap again when you're done."}
              {phase === "recording" && `0:${String(seconds).padStart(2, "0")} · tap to stop`}
              {phase === "transcribing" && "Transcribing with ElevenLabs"}
            </p>
            {phase === "idle" && (
              <button className="link-button" onClick={() => setPhase("review")}>
                Type instead
              </button>
            )}
          </div>
        )}

        {phase === "review" && (
          <>
            {error && <p className="sheet-error">{error}</p>}
            <textarea
              className="note-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={isDad ? "I slept well. Going for a walk with Sam." : "Found him on the porch at 2:15. Calm, a little cold."}
              rows={4}
              autoFocus
            />
            <p className="sheet-foot">
              {isDad ? "Your family will see it, and it goes on the summary for Dr. Okafor." : "Saved to Dad's summary for Dr. Okafor. The care circle can read it."}
            </p>
            <div className="sheet-actions">
              <button className="btn quiet" onClick={() => { setText(""); setError(null); setPhase("idle"); }}>
                Record again
              </button>
              <button className="btn primary-v" onClick={save} disabled={!text.trim()}>
                Save note
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
