import React from 'react';
import type { AgentLogEntry } from '../types';

interface AgentLogProps {
  entries: AgentLogEntry[];
}

const DOT_COLOR: Record<AgentLogEntry['tone'], string> = {
  info: 'var(--fog)',
  warn: 'var(--amber)',
  good: 'var(--mint)',
};

export default function AgentLog({ entries }: AgentLogProps) {
  return (
    <div
      style={{
        background: 'var(--paper)',
        border: '1px solid var(--hairline)',
        borderRadius: 'var(--radius-lg)',
        padding: 22,
        height: '100%',
        minHeight: 220,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ fontSize: 13, color: 'var(--fog)', marginBottom: 14 }}>
        What Pace is doing, in real time
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto' }}>
        {entries.length === 0 && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, color: 'var(--fog)' }}>
            Pace is waiting for a goal. Nothing to report yet.
          </div>
        )}
        {entries
          .slice()
          .reverse()
          .map((entry) => (
            <div key={entry.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <span
                aria-hidden
                style={{
                  marginTop: 5,
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: DOT_COLOR[entry.tone],
                  flexShrink: 0,
                }}
              />
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, lineHeight: 1.5, color: 'var(--bone)' }}>
                  {entry.message}
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--fog)', marginTop: 2 }}>
                  {new Date(entry.time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}
                </div>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
