import React, { useEffect, useMemo, useRef, useState } from 'react';
import Header from './components/Header';
import GoalCapture from './components/GoalCapture';
import Timeline from './components/Timeline';
import AgentLog from './components/AgentLog';
import LifeRingGauge from './components/LifeRingGauge';
import DraftModal from './components/DraftModal';
import type { AgentLogEntry, DraftMessage, Goal, PaceState, SubTask } from './types';
import { generatePlan, replanRemaining, draftExtensionMessage } from './services/geminiService';
import { formatCountdown, makeId, scheduleTasks } from './utils';

const BEHIND_THRESHOLD = 0.15; // 15 percentage points behind triggers a re-plan
const CRITICAL_THRESHOLD = 0.35; // 35 points behind triggers a draft message offer

export default function App() {
  const [goal, setGoal] = useState<Goal | null>(null);
  const [tasks, setTasks] = useState<SubTask[]>([]);
  const [log, setLog] = useState<AgentLogEntry[]>([]);
  const [paceState, setPaceState] = useState<PaceState>('idle');
  const [draft, setDraft] = useState<DraftMessage | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const hasOfferedDraft = useRef(false);
  const lastReplanAt = useRef(0);

  // Tick once a second so the gauge and countdown feel alive.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  function addLog(message: string, tone: AgentLogEntry['tone'] = 'info') {
    setLog((prev) => [...prev, { id: makeId('log'), time: new Date().toISOString(), message, tone }]);
  }

  async function handleCreateGoal(title: string, deadlineISO: string) {
    const createdAt = new Date().toISOString();
    setGoal({ title, deadline: deadlineISO, createdAt });
    setTasks([]);
    setLog([]);
    setDraft(null);
    hasOfferedDraft.current = false;
    setPaceState('planning');
    addLog(`New goal locked in: "${title}", due ${new Date(deadlineISO).toLocaleString()}.`, 'info');
    addLog('Breaking this down into concrete steps…', 'info');

    const raw = await generatePlan(title, deadlineISO, createdAt);
    const scheduled = scheduleTasks(raw, createdAt);
    setTasks(scheduled);
    setPaceState('on-track');
    addLog(`Plan ready — ${scheduled.length} steps scheduled back-to-back starting now.`, 'good');
  }

  function toggleTask(id: string) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: t.status === 'done' ? 'pending' : 'done' } : t))
    );
  }

  // Derived progress numbers, recomputed on every render (tasks/now change often).
  const progress = useMemo(() => {
    if (!goal || tasks.length === 0) return null;
    const totalMinutes = tasks.reduce((sum, t) => sum + t.minutes, 0);
    const doneMinutes = tasks.filter((t) => t.status === 'done').reduce((sum, t) => sum + t.minutes, 0);
    const created = new Date(goal.createdAt).getTime();
    const deadline = new Date(goal.deadline).getTime();
    const elapsedFraction = Math.min(1, Math.max(0, (now - created) / Math.max(1, deadline - created)));
    const doneFraction = totalMinutes > 0 ? doneMinutes / totalMinutes : 0;
    const msLeft = deadline - now;
    const allDone = tasks.every((t) => t.status === 'done');
    return { elapsedFraction, doneFraction, msLeft, allDone, totalMinutes, doneMinutes };
  }, [goal, tasks, now]);

  // Autonomous check-in: Pace watches the gap between time elapsed and work
  // done, and steps in on its own when that gap grows — this is the
  // "autonomous task planning" behaviour rather than a passive reminder.
  useEffect(() => {
    if (!goal || !progress || paceState === 'planning' || paceState === 'replanning') return;
    if (progress.allDone) {
      if (paceState !== 'done') {
        setPaceState('done');
        addLog('Everything is checked off. Nicely done — closing this one out.', 'good');
      }
      return;
    }
    if (progress.msLeft <= 0) return;

    const gap = progress.elapsedFraction - progress.doneFraction;
    const cooldownPassed = now - lastReplanAt.current > 20000; // avoid re-planning every tick

    if (gap >= CRITICAL_THRESHOLD && !hasOfferedDraft.current) {
      hasOfferedDraft.current = true;
      addLog("This is getting tight. Drafting a heads-up message, just in case you need it.", 'warn');
      draftExtensionMessage(goal.title, goal.deadline, progress.doneFraction).then((d) => {
        setDraft(d);
        addLog('Draft ready — review it whenever you want, Pace will not send it for you.', 'warn');
      });
    }

    if (gap >= BEHIND_THRESHOLD && cooldownPassed && paceState !== 'behind') {
      setPaceState('behind');
      lastReplanAt.current = now;
      const remaining = tasks.filter((t) => t.status !== 'done');
      const minutesLeft = Math.max(5, Math.round(progress.msLeft / 60000));
      addLog(`Falling behind pace — re-planning the ${remaining.length} steps you have left.`, 'warn');
      setPaceState('replanning');
      replanRemaining(goal.title, remaining, minutesLeft).then((raw) => {
        const doneTasks = tasks.filter((t) => t.status === 'done');
        const rescheduled = scheduleTasks(raw, new Date().toISOString());
        setTasks([...doneTasks, ...rescheduled]);
        addLog(`Replanned: ${rescheduled.length} compressed steps now fit the time left.`, 'good');
        setPaceState('on-track');
      });
    } else if (gap < BEHIND_THRESHOLD && paceState === 'behind') {
      setPaceState('on-track');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress?.elapsedFraction, progress?.doneFraction, goal, paceState, now]);

  function gaugeState(): 'idle' | 'good' | 'warn' | 'urgent' {
    if (!progress) return 'idle';
    const gap = progress.elapsedFraction - progress.doneFraction;
    if (gap >= CRITICAL_THRESHOLD) return 'urgent';
    if (gap >= BEHIND_THRESHOLD) return 'warn';
    return 'good';
  }

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', paddingBottom: 60 }}>
      <Header />

      <main style={{ padding: '28px 32px 0', display: 'flex', flexDirection: 'column', gap: 24 }}>
        {!goal && (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
            <div style={{ maxWidth: 480, width: '100%' }}>
              <p style={{ color: 'var(--fog)', fontSize: 14.5, marginBottom: 18, lineHeight: 1.6 }}>
                Tell Pace what you're up against and when it's due. It will build you a plan, watch how
                you're actually doing against the clock, and step in — re-plan, compress, even draft a
                message for you — before you miss it.
              </p>
              <GoalCapture onSubmit={handleCreateGoal} busy={paceState === 'planning'} />
            </div>
          </div>
        )}

        {goal && !progress && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              marginTop: 24,
              color: 'var(--fog)',
              fontFamily: 'var(--font-mono)',
              fontSize: 13,
            }}
          >
            Pace is breaking "{goal.title}" into steps…
          </div>
        )}

        {goal && progress && (
          <div
            style={{
              display: 'flex',
              gap: 24,
              flexWrap: 'wrap',
              alignItems: 'flex-start',
            }}
          >
            <div
              style={{
                flex: '0 0 auto',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 16,
                background: 'var(--paper)',
                border: '1px solid var(--hairline)',
                borderRadius: 'var(--radius-lg)',
                padding: 24,
                width: 280,
              }}
            >
              <LifeRingGauge
                percentElapsed={progress.elapsedFraction}
                state={gaugeState()}
                centerTop={progress.allDone ? 'Done' : formatCountdown(progress.msLeft)}
                centerBottom={`${Math.round(progress.doneFraction * 100)}% of the work done`}
              />
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 500 }}>
                  {goal.title}
                </div>
                <div style={{ fontSize: 12, color: 'var(--fog)', marginTop: 4 }}>
                  due {new Date(goal.deadline).toLocaleString()}
                </div>
              </div>
              <button
                onClick={() => {
                  setGoal(null);
                  setTasks([]);
                  setLog([]);
                  setDraft(null);
                  setPaceState('idle');
                }}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--hairline)',
                  color: 'var(--fog)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '8px 14px',
                  fontSize: 12.5,
                  cursor: 'pointer',
                }}
              >
                Start a new goal
              </button>
            </div>

            <div style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 20 }}>
              <Timeline tasks={tasks} onToggle={toggleTask} />
            </div>

            <div style={{ flex: '1 1 280px', minWidth: 260 }}>
              <AgentLog entries={log} />
            </div>
          </div>
        )}
      </main>

      {draft && <DraftModal draft={draft} onDismiss={() => setDraft(null)} />}
    </div>
  );
}
