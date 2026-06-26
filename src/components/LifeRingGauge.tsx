import React from 'react';

interface LifeRingGaugeProps {
  percentElapsed: number; // 0..1
  state: 'idle' | 'good' | 'warn' | 'urgent';
  centerTop: string;
  centerBottom: string;
}

const STATE_COLOR: Record<LifeRingGaugeProps['state'], string> = {
  idle: 'var(--fog)',
  good: 'var(--mint)',
  warn: 'var(--amber)',
  urgent: 'var(--coral)',
};

const SIZE = 220;
const STROKE = 16;
const RADIUS = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * RADIUS;

export default function LifeRingGauge({
  percentElapsed,
  state,
  centerTop,
  centerBottom,
}: LifeRingGaugeProps) {
  const clamped = Math.min(1, Math.max(0, percentElapsed));
  const dash = CIRC * clamped;
  const color = STATE_COLOR[state];

  // Eight rope-hole ticks, evenly spaced — the detail that nods to an
  // actual life ring without turning it into a cartoon buoy.
  const ticks = Array.from({ length: 8 }, (_, i) => {
    const angle = (i / 8) * 2 * Math.PI - Math.PI / 2;
    const r1 = RADIUS - STROKE / 2 - 6;
    const r2 = RADIUS - STROKE / 2 + 6;
    const cx = SIZE / 2;
    const cy = SIZE / 2;
    return {
      x1: cx + r1 * Math.cos(angle),
      y1: cy + r1 * Math.sin(angle),
      x2: cx + r2 * Math.cos(angle),
      y2: cy + r2 * Math.sin(angle),
    };
  });

  return (
    <div style={{ position: 'relative', width: SIZE, height: SIZE }}>
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        style={{ transform: 'rotate(-90deg)' }}
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--hairline)"
          strokeWidth={STROKE}
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth={STROKE}
          strokeDasharray={`${dash} ${CIRC - dash}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.6s ease, stroke 0.6s ease' }}
        />
        {ticks.map((t, i) => (
          <line
            key={i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke="var(--ink)"
            strokeWidth={3}
            opacity={0.5}
          />
        ))}
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '0 16px',
        }}
      >
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 26,
            fontWeight: 600,
            color: 'var(--bone)',
            lineHeight: 1.1,
          }}
        >
          {centerTop}
        </div>
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            color: 'var(--fog)',
            marginTop: 6,
            letterSpacing: 0.3,
          }}
        >
          {centerBottom}
        </div>
      </div>
    </div>
  );
}
