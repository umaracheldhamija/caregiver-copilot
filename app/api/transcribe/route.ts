// POST /api/transcribe: turns a recorded voice note into text with ElevenLabs speech-to-text.
// Runs on the server, so the ElevenLabs key never reaches the browser.
import { NextResponse } from "next/server";

const ENDPOINT = "https://api.elevenlabs.io/v1/speech-to-text";
// Newest model first. If an account can't use it, we fall back to the older one.
const MODELS = [process.env.ELEVENLABS_STT_MODEL ?? "scribe_v2", "scribe_v1"];

export async function POST(request: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) {
    return NextResponse.json(
      { error: "Voice notes need the ElevenLabs key. Add ELEVENLABS_API_KEY to .env.local and restart." },
      { status: 500 },
    );
  }

  const incoming = await request.formData();
  const audio = incoming.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) {
    return NextResponse.json({ error: "No audio was recorded." }, { status: 400 });
  }

  let lastError = "";
  for (const model of MODELS) {
    const form = new FormData();
    // Chrome records webm, Safari and iPhones record mp4: name the file to match.
    const ext = audio.type.includes("mp4") ? "m4a" : audio.type.includes("ogg") ? "ogg" : "webm";
    form.append("file", audio, `note.${ext}`);
    form.append("model_id", model);
    form.append("language_code", "en");
    form.append("tag_audio_events", "false");

    const res = await fetch(ENDPOINT, { method: "POST", headers: { "xi-api-key": key }, body: form });
    if (res.ok) {
      const data = await res.json();
      const text = typeof data.text === "string" ? data.text.trim() : "";
      if (!text) return NextResponse.json({ error: "We couldn't hear anything. Try again a little closer." }, { status: 422 });
      return NextResponse.json({ text, model });
    }
    lastError = `${res.status} ${await res.text()}`;
    // 401 means the key is wrong; trying another model won't help.
    if (res.status === 401) break;
  }

  console.error("ElevenLabs speech-to-text failed:", lastError);
  return NextResponse.json({ error: "Transcription failed. You can type the note instead." }, { status: 502 });
}
