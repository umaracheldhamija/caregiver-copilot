# Mandos

**All of your loved one's care data in one place, read by an AI that learns their normal.**

Mandos is a proactive brain-care copilot for families worried about early-onset Alzheimer's. It brings together voice check-ins, sleep, wearables, home sensors, medicines and lab results. A personal model learns one person's normal and flags when they drift from it. The family shares the load, and the doctor gets the full story before the visit.

Built by Team 23 for the **Health Frontier NYC Hackathon**, Dec 4–5, 2026.

**Try it on your phone:** [caregiver-copilot-kappa.vercel.app/?reset](https://caregiver-copilot-kappa.vercel.app/?reset)

> **Sample data, never a diagnosis.** Everything in the demo is sample data for a fictional family. Mandos flags change from a person's own normal for a physician to review. It does not diagnose, recommend treatment, or replace a doctor, and it is not FDA cleared.

---

## The story

**Robert, 58**, is an accountant who is still working. He's been sleeping worse, napping more, and recently got lost driving home. He has not been diagnosed with anything.

**Maria**, his daughter, set up Mandos. She shares the care with her brothers Sam and David, her sister Priya, Robert's home aide Grace, and his neighbor Lena. Robert has his first memory evaluation with **Dr. Okafor** next week.

Today, his signals are scattered across a watch, a sleep mat, a door sensor, MyChart and family texts. No single source sees the pattern. Mandos puts them together.

---

## Why Mandos

- **In Spanish**, *mando* means "command" or "authority", and in Spain it is also the everyday word for a remote control or game controller. *Mandó* is the past tense of *mandar*: "commanded" or "ordered".
- **In Tolkien**, in J.R.R. Tolkien's *The Silmarillion*, Mandos is a Quenya name meaning "Castle of Custody" (or prison-fortress). It names both the Halls of the Dead in Valinor and Námo, the Vala who rules them and serves as the Doomsman of the Valar.
- **For this app:** Mandos keeps safe custody of one person's story, night by night and check-in by check-in, and puts it in the family's hands so they can act on it together.

The app has the same note on its About screen (Settings, then About Mandos). The repo and the demo link keep the original `caregiver-copilot` name so the QR codes in the deck still work.

## What's in the app

| Screen | What it does |
|---|---|
| **Splash + onboarding** | The Mandos logo, then setup. Connect every data source (wearables, home sensors, health records), add the care circle, and Robert says yes to what he shares. |
| **Today (Maria)** | Last night at a glance: a door exit at 2:10 AM, sleep, and an **"Add a note"** voice button. A drift alert links to the model's evidence. |
| **Dad's home (Robert)** | A simple check-in, "How are you doing today, Robert?", with **Press and talk**, plus one daily trivia question for mental stimulation. |
| **Patterns: His normal** | The personal-baseline model's drift chart and the signals that moved most. |
| **Readiness** | A completion score (baseline, data collected, data needed, tests to consider, tests analyzed) and a confidence score. It also shows a medication and lab consideration (sertraline + hydrochlorothiazide can lower sodium, and low sodium can mimic memory decline), a sample plasma p-tau217 result, the 5 data inputs, and a graph that joins them into one brief. |
| **Family chat** | The whole care circle in one thread: updates, Dad's check-ins, the model's flags and appointment reminders. Ask Mandos a question (for example "How did Dad sleep?") and it answers from his data. |
| **Clinician brief** | One page for Dr. Okafor: what changed, three numbers, and **Share with Dr. Okafor**. |

A **Maria | Dad** switch at the top of every screen moves between the caregiver and patient views.

---

## How it works

### The personal-baseline model ("his normal")
- **Features:** each day becomes 7 numbers: sleep hours, times up at night, door opens at night, heart rate asleep, steps, nap minutes and missed doses.
- **Train:** from his first 23 days, the model learns his usual value for each feature and how much he normally varies (the mean and standard deviation, with a minimum spread).
- **Score:** each day, every feature gets a z-score (how many "usual variations" it is from his normal, capped at 4). These combine into one drift score (root mean square).
- **Flag:** a day scoring 2.5 or more is flagged. Flagged days are not learned from, so a slow decline can't quietly become "his normal". After a streak of flagged days, the model reports the 3 signals that moved most.
- **Where it runs:** on **Modal** (`modal/pattern_job.py`), with an identical TypeScript copy in the app (`lib/baseline.ts`) as a fail-safe.

### Voice notes
Voice notes and check-ins are transcribed by **ElevenLabs speech-to-text** in a server route (`app/api/transcribe`), so the key never reaches the browser. If transcription fails, the note opens as a text box.

### Family chat answers
Mandos answers questions about sleep, medicines, steps and naps, check-ins, the drift, tests and the appointment. It builds each answer from the same data the app shows (`lib/chatAnswer.ts`). It runs with no LLM key. Medical questions are always framed "for Dr. Okafor to review", and questions about diagnosis get an explicit "I can't diagnose".

### Guardrails
- **Observations, never diagnoses.** Every flag is for a physician to evaluate.
- **Consent first.** Nothing is shared until Robert says yes himself, and he can change his mind any time.
- **Fail-safe.** If Mandos is ever down, each device's own alerts keep working.

---

## Demo links

| Link | Opens |
|---|---|
| [`/?reset`](https://caregiver-copilot-kappa.vercel.app/?reset) | A fresh start: splash, then onboarding |
| [`/?demo`](https://caregiver-copilot-kappa.vercel.app/?demo) | Skips setup and goes straight to Maria's dashboard with the drift alert |
| [`/readiness`](https://caregiver-copilot-kappa.vercel.app/readiness) | The Readiness screen |
| [`/about`](https://caregiver-copilot-kappa.vercel.app/about) | About Mandos: where the name comes from |

On the first onboarding screen, "Use demo setup" does the same as `/?demo`.

---

## Run it locally

```bash
npm install
npm run dev     # http://localhost:3000
```

Create `.env.local` (never commit it) with:

| Name | For |
|---|---|
| `ELEVENLABS_API_KEY` | Voice notes (speech-to-text) |
| `MODAL_URL` | The deployed Modal endpoint. Without it, the model runs in the app. |

Set the same two names in Vercel's environment settings for the deployed app.

**Stack:** Next.js (App Router), React, TypeScript and plain CSS, with state kept in the browser's localStorage. The model runs on Modal (Python), voice on ElevenLabs, and the app is hosted on Vercel.

---

## Sources

- **Real-world home-monitoring data for dementia:** Palermo, F., Chen, Y., Capstick, A. et al. *TIHM: An open dataset for remote healthcare monitoring in dementia.* Scientific Data (2023). [doi.org/10.1038/s41597-023-02519-y](https://doi.org/10.1038/s41597-023-02519-y). The dataset covers 56 people living with dementia over 2,803 days, using door and motion sensors, under-mattress sleep mats and physiological measures. It is the kind of data the baseline model is designed for.
- **Blood-test accuracy (about 91%):** Palmqvist, S. et al. *Blood Biomarkers to Detect Alzheimer Disease in Primary and Secondary Care.* JAMA (2024). [jamanetwork.com/journals/jama/article-abstract/2821669](https://jamanetwork.com/journals/jama/article-abstract/2821669)
- **Comorbidity (87% of people with dementia have at least one other condition):** Zhang et al., *Health Science Reports* (2025).

Robert, Maria, their family, Dr. Okafor and all of the health data in the demo are fictional.
