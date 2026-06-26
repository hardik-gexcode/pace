import { GoogleGenAI, Type } from '@google/genai';
import type { SubTask, DraftMessage } from '../types';

// The API key is injected at build time from the GEMINI_API_KEY environment
// variable (see vite.config.ts). In Google AI Studio and Cloud Run, set this
// as an environment variable / secret — never hardcode it.
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const MODEL = 'gemini-2.5-flash';

interface RawSubTask {
  title: string;
  minutes: number;
}

const subtaskSchema = {
  type: Type.OBJECT,
  properties: {
    tasks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'A short, concrete, doable step.' },
          minutes: { type: Type.NUMBER, description: 'Realistic time to finish this step, in minutes.' },
        },
        required: ['title', 'minutes'],
      },
    },
  },
  required: ['tasks'],
};

function fallbackPlan(goalTitle: string, minutesAvailable: number): RawSubTask[] {
  // Used only if the Gemini call fails (e.g. missing API key during local
  // preview) so the app still demonstrates the flow instead of crashing.
  const chunk = Math.max(15, Math.round(minutesAvailable / 4));
  return [
    { title: `Outline what "${goalTitle}" actually requires`, minutes: Math.min(20, chunk) },
    { title: 'Do the first real pass — get something rough down', minutes: chunk },
    { title: 'Fill the gaps and tighten the weak parts', minutes: chunk },
    { title: 'Final check and submit / send', minutes: Math.min(20, chunk) },
  ];
}

/**
 * Asks Gemini to break a goal into concrete, time-boxed sub-tasks that
 * realistically fit between now and the deadline.
 */
export async function generatePlan(
  goalTitle: string,
  deadlineISO: string,
  nowISO: string
): Promise<RawSubTask[]> {
  const minutesAvailable = Math.max(
    10,
    Math.round((new Date(deadlineISO).getTime() - new Date(nowISO).getTime()) / 60000)
  );

  const prompt = `You are Pace, a calm but no-nonsense productivity agent. A person needs to get this done:

Goal: "${goalTitle}"
Time right now: ${nowISO}
Deadline: ${deadlineISO}
Total minutes available: ${minutesAvailable}

Break this into 3-6 concrete sub-tasks that, together, realistically accomplish the goal in the time available.
Rules:
- Each sub-task title should be specific and action-oriented (not vague like "work on it").
- Minutes across all tasks should roughly add up to ${minutesAvailable}, leaving a little slack — don't overfill it.
- Order tasks the way a person would actually do them.
- No more than 6 tasks, no fewer than 3.`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: subtaskSchema,
      },
    });
    const parsed = JSON.parse(response.text ?? '{}');
    if (Array.isArray(parsed.tasks) && parsed.tasks.length > 0) {
      return parsed.tasks;
    }
    return fallbackPlan(goalTitle, minutesAvailable);
  } catch (err) {
    console.error('generatePlan failed, using fallback plan:', err);
    return fallbackPlan(goalTitle, minutesAvailable);
  }
}

/**
 * Called when Pace notices the person is behind schedule. Asks Gemini to
 * compress and reprioritize whatever is left so it still fits before the
 * deadline.
 */
export async function replanRemaining(
  goalTitle: string,
  remaining: SubTask[],
  minutesLeft: number
): Promise<RawSubTask[]> {
  const remainingTitles = remaining.map((t) => `- ${t.title} (was ${t.minutes} min)`).join('\n');

  const prompt = `You are Pace, a productivity agent. The person is running behind on:

Goal: "${goalTitle}"
Minutes actually left before the deadline: ${minutesLeft}

Remaining unfinished steps:
${remainingTitles}

Re-plan ONLY the remaining work so it fits inside ${minutesLeft} minutes. You may merge, cut scope, or simplify steps —
be honest that something has to give. Keep 2-5 tasks. Minutes should sum to roughly ${minutesLeft} or a bit less.`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: subtaskSchema,
      },
    });
    const parsed = JSON.parse(response.text ?? '{}');
    if (Array.isArray(parsed.tasks) && parsed.tasks.length > 0) {
      return parsed.tasks;
    }
    return fallbackPlan(goalTitle, minutesLeft);
  } catch (err) {
    console.error('replanRemaining failed, using fallback plan:', err);
    return fallbackPlan(goalTitle, minutesLeft);
  }
}

const draftSchema = {
  type: Type.OBJECT,
  properties: {
    subject: { type: Type.STRING },
    body: { type: Type.STRING },
    reason: { type: Type.STRING, description: 'One short sentence on why Pace is suggesting this.' },
  },
  required: ['subject', 'body', 'reason'],
};

/**
 * When things look genuinely tight, Pace drafts a short, honest message the
 * person can choose to send (e.g. asking for a short extension) — Pace never
 * sends anything on its own, it only prepares the draft.
 */
export async function draftExtensionMessage(
  goalTitle: string,
  deadlineISO: string,
  percentComplete: number
): Promise<DraftMessage> {
  const prompt = `You are Pace, a productivity agent helping a person who is running behind on:

Goal: "${goalTitle}"
Deadline: ${deadlineISO}
Estimated percent complete right now: ${Math.round(percentComplete * 100)}%

Draft a short, polite, honest message the person could send to whoever they're accountable to
(a manager, professor, client, or teammate), giving a heads-up and asking for a short extension or
adjusted expectations. Keep it brief, human, and not overly apologetic. Do not invent names of people
or companies — keep it generic ("Hi," / "Hi team,").`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: draftSchema,
      },
    });
    return JSON.parse(response.text ?? '{}');
  } catch (err) {
    console.error('draftExtensionMessage failed, using fallback draft:', err);
    return {
      subject: `Quick heads-up on "${goalTitle}"`,
      body: `Hi,\n\nWanted to flag early that "${goalTitle}" is taking a bit longer than planned. I'm about ${Math.round(
        percentComplete * 100
      )}% through and still working it — could we align on a short extension if needed, or should I prioritize differently?\n\nWill keep you posted.`,
      reason: 'Pace could not reach Gemini, so this is a safe default draft.',
    };
  }
}
