import React from 'react';
import type { SubTask } from '../types';
import { formatClock } from '../utils';

interface TimelineProps {
  tasks: SubTask[];
  onToggle: (id: string) => void;
}

export default function Timeline({ tasks, onToggle }: TimelineProps) {
  if (tasks.length === 0) return null;

  return (
    <div
      style={{
        background: 'var(--paper)',
        border: '1px solid var(--hairline)',
        borderRadius: 'var(--radius-lg)',
        padding: 22,
      }}
    >
      <div
        style={{
          fontSize: 13,
          color: 'var(--fog)',
          marginBottom: 14,
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        <span>Your plan, broken into steps</span>
        <span style={{ fontFamily: 'var(--font-mono)' }}>
          {tasks.filter((t) => t.status === 'done').length}/{tasks.length} done
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {tasks.map((task, i) => (
          <button
            key={task.id}
            onClick={() => onToggle(task.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              textAlign: 'left',
              background: 'transparent',
              border: 'none',
              borderTop: i === 0 ? 'none' : '1px solid var(--hairline)',
              padding: '14px 4px',
              cursor: 'pointer',
              width: '100%',
            }}
          >
            <span
              aria-hidden
              style={{
                width: 20,
                height: 20,
                flexShrink: 0,
                borderRadius: 6,
                border: `1.5px solid ${task.status === 'done' ? 'var(--mint)' : 'var(--fog)'}`,
                background: task.status === 'done' ? 'var(--mint)' : 'transparent',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                color: 'var(--ink)',
              }}
            >
              {task.status === 'done' ? '✓' : ''}
            </span>
            <span
              style={{
                flex: 1,
                fontSize: 14.5,
                color: task.status === 'done' ? 'var(--fog)' : 'var(--bone)',
                textDecoration: task.status === 'done' ? 'line-through' : 'none',
              }}
            >
              {task.title}
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--fog)' }}>
              {formatClock(task.start)}–{formatClock(task.end)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
