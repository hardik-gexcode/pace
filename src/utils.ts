import type { SubTask } from './types';

let counter = 0;
export function makeId(prefix = 'task'): string {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}`;
}

/**
 * Lays raw {title, minutes} tasks back-to-back starting at `startISO`,
 * so each one gets a concrete start/end time on the timeline.
 */
export function scheduleTasks(
  raw: { title: string; minutes: number }[],
  startISO: string
): SubTask[] {
  let cursor = new Date(startISO).getTime();
  return raw.map((t) => {
    const start = new Date(cursor);
    const end = new Date(cursor + t.minutes * 60000);
    cursor = end.getTime();
    return {
      id: makeId(),
      title: t.title,
      minutes: t.minutes,
      status: 'pending' as const,
      start: start.toISOString(),
      end: end.toISOString(),
    };
  });
}

export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatCountdown(msLeft: number): string {
  if (msLeft <= 0) return "time's up";
  const totalMinutes = Math.floor(msLeft / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m left`;
}
