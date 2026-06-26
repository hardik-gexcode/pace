import React, { useState } from 'react';
import type { DraftMessage } from '../types';

interface DraftModalProps {
  draft: DraftMessage;
  onDismiss: () => void;
}

export default function DraftModal({ draft, onDismiss }: DraftModalProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(`Subject: ${draft.subject}\n\n${draft.body}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard may be unavailable — fail quietly, the text is still on screen
    }
  }

  return (
    <div
      role="dialog"
      aria-label="Pace drafted a message for you"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(10, 13, 17, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        zIndex: 50,
      }}
    >
      <div
        style={{
          background: 'var(--paper)',
          border: '1px solid var(--hairline)',
          borderRadius: 'var(--radius-lg)',
          padding: 26,
          maxWidth: 480,
          width: '100%',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--coral)' }} />
          <span style={{ fontSize: 12.5, color: 'var(--coral)', fontFamily: 'var(--font-mono)' }}>
            Pace drafted this — it won't send anything without you
          </span>
        </div>
        <p style={{ color: 'var(--fog)', fontSize: 13.5, marginTop: 6, marginBottom: 18 }}>{draft.reason}</p>

        <div
          style={{
            background: 'var(--ink)',
            border: '1px solid var(--hairline)',
            borderRadius: 'var(--radius-md)',
            padding: 16,
            marginBottom: 18,
          }}
        >
          <div style={{ fontSize: 13, color: 'var(--fog)', marginBottom: 8 }}>
            Subject: <span style={{ color: 'var(--bone)' }}>{draft.subject}</span>
          </div>
          <div style={{ fontSize: 14, color: 'var(--bone)', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
            {draft.body}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={handleCopy}
            style={{
              flex: 1,
              background: 'var(--amber)',
              color: 'var(--ink)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              padding: '11px 16px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {copied ? 'Copied ✓' : 'Copy message'}
          </button>
          <button
            onClick={onDismiss}
            style={{
              flex: 1,
              background: 'transparent',
              color: 'var(--bone)',
              border: '1px solid var(--hairline)',
              borderRadius: 'var(--radius-sm)',
              padding: '11px 16px',
              cursor: 'pointer',
            }}
          >
            I'll handle it myself
          </button>
        </div>
      </div>
    </div>
  );
}
