# Caregiver Copilot

A phone-sized web app for people caring for a parent with a neurological condition, such as Parkinson's. Quick voice or typed notes during the week become a tagged timeline, and one tap before a neurology visit produces a one-page summary for the neurologist.

Built for the **Health Frontier NYC Hackathon** (AI x Health x Bio), Fri Dec 4 to Sat Dec 5, 2026.

> **Practice run.** We don't yet know whether code written before Friday is allowed. Treat this repo as a rehearsal we may rebuild from scratch on Friday.

---

## 1. Purpose

Neurology visits are short, and caregivers forget the details of a hard week. Freezing episodes, falls and missed doses are easy to lose track of, and they're exactly what the neurologist needs to hear. Caregiver Copilot captures those moments as they happen, with as little effort as speaking one sentence, and turns them into a clear summary for the visit.

**Who it's for:** a family caregiver (for example, an adult child caring for "Mom").
**What they get:** a timeline of the week and a one-page visit summary with trends, missed doses, falls and three questions to ask.

---

## 2. Features

| Screen | What the caregiver can do |
|---|---|
| **Record** | Tap to record a voice note, upload a pre-recorded audio file, or type a note. The transcript appears on screen and becomes a tagged entry. |
| **Timeline** | See the week's entries grouped by day, each with its tags, severity, medication status and a one-line summary. |
| **Visit summary** | Tap "Prepare for visit" to get one page with trends, missed doses, falls, and three questions to ask the neurologist. |

Scope limits (on purpose): phone-sized only, no login, one fake patient, no database.

---

## 3. How it works (functionality)

```
 Caregiver speaks / uploads / types
              |
              v
   [ /api/transcribe ]  voice -> text (Deepgram Nova-3; browser speech until the key exists)
              |
              v
      [ /api/tag ]      text -> tagged entry (Claude Haiku, JSON, then validated)
              |
              v
   Timeline  (seed week JSON + new entries saved in the browser's localStorage)
              |
              v
     [ /api/summary ]   whole week -> one-page visit summary (Claude Sonnet)
```

**Why every AI call goes through a server route:** the browser is public, so anything in it can be seen. API keys stay on the server (in `.env.local` locally, and in Vercel's settings once deployed), and the browser only talks to our own `/api/...` routes.

### Entry format

Every note becomes one entry with this shape:

```json
{
  "id": "e-001",
  "timestamp": "2026-11-26T08:15:00-05:00",
  "transcript": "Mom froze at the doorway twice today and skipped her afternoon dose",
  "tags": ["freezing", "missed dose"],
  "severity": "mild" | "moderate" | "severe" | null,
  "medication": { "name": "carbidopa-levodopa", "taken": false } | null,
  "summary_line": "Froze twice at doorway; skipped afternoon dose"
}
```

### Fixed tags

`freezing` · `tremor` · `fall` · `missed dose` · `sleep` · `confusion` · `mood` · `other`

The model may only use these. Its output is checked, and anything not on the list becomes `other`. The list lives in one file (`lib/tags.ts`), so the prompt, the checker and the screens always agree.

---

## 4. Key details

### Tech stack

| Part | Choice | Why |
|---|---|---|
| App framework | Next.js (App Router, TypeScript) | Pages and server routes in one project; deploys to Vercel in one step. |
| Styling | Plain CSS (`app/globals.css`) | No extra package; easy for a designer to read and change. |
| Tagging | Claude Haiku (`claude-haiku-5-5`) via the Anthropic SDK | Fast and cheap for short notes; returns structured JSON. |
| Visit summary | Claude Sonnet (`claude-sonnet-5-5`) | Better at reasoning across a whole week. |
| Speech to text | Deepgram Nova-3, pre-recorded API | Accurate transcripts. Until the key is in, the browser's built-in speech recognition is used. |
| Storage | `data/seed-week.json` + browser localStorage | No database to set up; good enough for a one-patient demo. |
| Hosting | Vercel | Free, and made by the Next.js team. |

### Keys and privacy

- Keys live **only** in `.env.local` (never committed; it's in `.gitignore`) and in Vercel's environment settings.
- Never paste a key into chat, code or a commit.
- **Made-up data only.** No real patient information anywhere in this project.

| Variable | Used by | Needed from |
|---|---|---|
| `ANTHROPIC_API_KEY` | `/api/tag`, `/api/summary` | Step 2 |
| `DEEPGRAM_API_KEY` | `/api/transcribe` | Step 4 (optional; browser speech is the fallback) |

### Folder map

```
app/
  page.tsx            Record screen
  timeline/page.tsx   Timeline screen
  summary/page.tsx    Visit summary screen
  layout.tsx          Phone frame + bottom navigation, shared by every screen
  globals.css         All styling
  api/tag/route.ts    Server route: note -> Haiku -> tagged entry
components/
  BottomNav.tsx       The three-tab navigation
  EntryCard.tsx       One timeline entry
lib/
  types.ts            The Entry shape (the "contract" every part agrees on)
  tags.ts             The fixed tag list (single source of truth)
  entries.ts          Loads the seed week and saves new entries to localStorage
  cleanEntry.ts       Checks every field the AI returns; unknown tags become "other"
data/
  seed-week.json      A fake week of ~12 entries (Nik can replace it)
```

### Build order and status

| Step | What | Status |
|---|---|---|
| 1 | App setup, `.env.local`, three screens with the seed week | Done |
| 2 | Typed note → `/api/tag` → Haiku → new entry on the timeline | In progress |
| 3 | "Prepare for visit" → `/api/summary` → Sonnet → summary page | Not started |
| 4 | Voice: browser speech now, Deepgram via `/api/transcribe` once the key is in, plus the upload button | Not started |
| 5 | Deploy to Vercel with keys set in Vercel's environment settings | Not started |

### Done when

You type or say *"Mom froze at the doorway twice today and skipped her afternoon dose"*, and get an entry tagged **freezing** and **missed dose**, then a visit summary that includes it.

### Run it locally

You need Node.js 20 or newer.

```bash
npm install     # downloads the packages listed in package.json (one time)
npm run dev     # starts the app at http://localhost:3000
```
