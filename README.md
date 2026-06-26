# Pace — your last-minute life saver

Pace is an AI productivity agent for people who are great at starting things and not so great at finishing them on time. Tell it what you need to do and when it's due, and it does three things most reminder apps don't:

1. **Breaks the goal into real steps** with realistic time estimates, scheduled back-to-back from right now.
2. **Watches the actual gap** between time elapsed and work done — not just the clock.
3. **Acts on its own when that gap grows** — it re-plans and compresses what's left, and if things get genuinely tight, it drafts a short, honest heads-up message you can send to whoever you're accountable to. It never sends anything without you.

Built for the *Last-Minute Life Saver* problem statement.

## Why this approach

Most productivity tools are passive — a notification you swipe away. Pace is built to behave like an agent: it makes a plan, monitors its own plan against reality, decides when intervention is needed, and takes the next concrete action (re-planning, drafting) instead of just nagging. That loop — plan → observe → decide → act — is the whole point.

## What it's made of

- **Frontend:** React + TypeScript, built with Vite
- **AI:** Google Gemini (`gemini-2.5-flash` via the `@google/genai` SDK) for task decomposition, re-planning, and message drafting, all using structured JSON output
- **Voice input:** the browser's Web Speech API, for capturing a goal hands-free
- **Deployment:** static build served via Cloud Run (Dockerfile + nginx included), built to work directly inside Google AI Studio's build-and-deploy flow

## Running it locally

```bash
npm install
cp .env.example .env.local   # add your Gemini API key (https://aistudio.google.com/app/apikey)
npm run dev
```

## Deploying

**Option A — Google AI Studio (fastest):** open this code in [Google AI Studio](https://aistudio.google.com), paste in your Gemini API key when prompted, and use the built-in "Deploy to Cloud Run" action. See Google's guide: https://ai.google.dev/gemini-api/docs/aistudio-deploying

**Option B — manual Cloud Run deploy:**

```bash
gcloud run deploy pace \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --build-arg GEMINI_API_KEY=YOUR_KEY_HERE
```

## Project structure

```
src/
  components/      UI pieces (the life-ring gauge, timeline, agent log, draft modal)
  services/        Gemini API calls (plan, re-plan, draft message)
  App.tsx          App state + the autonomous check-in loop
  types.ts
  utils.ts         Local scheduling + formatting helpers
Dockerfile, nginx.conf   Cloud Run deployment
```

## What's genuinely "agentic" here

- Pace decides for itself, on a running interval, whether the person is behind — it isn't told to re-plan, it notices.
- When it re-plans, it doesn't just shrink numbers; it asks Gemini to actually rethink scope for the time that's left.
- It drafts real, ready-to-send communication as a next action, then hands control back to the human — a small but real example of an agent doing useful work autonomously while keeping a person in the loop for anything that leaves the app.

## Honest limitations

This is a hackathon build. Calendar sync, persistent accounts, and multi-device notifications are natural next steps but aren't in this version — the focus here was the agentic plan/observe/act loop itself.
