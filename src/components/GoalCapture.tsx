import React, { useRef, useState } from 'react';

interface GoalCaptureProps {
  onSubmit: (title: string, deadline: string) => void;
  busy: boolean;
}

// Minimal type so TS doesn't complain about the vendor-prefixed Web Speech API.
declare global {
  interface Window {
    webkitSpeechRecognition?: any;
    SpeechRecognition?: any;
  }
}

function defaultDeadline(): string {
  const d = new Date(Date.now() + 3 * 60 * 60 * 1000); // 3 hours from now
  d.setSeconds(0, 0);
  // format for <input type="datetime-local">
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function GoalCapture({ onSubmit, busy }: GoalCaptureProps) {
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState(defaultDeadline());
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const speechSupported =
    typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

  function toggleVoice() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setTitle((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !deadline) return;
    onSubmit(title.trim(), new Date(deadline).toISOString());
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        background: 'var(--paper)',
        border: '1px solid var(--hairline)',
        borderRadius: 'var(--radius-lg)',
        padding: 24,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      <label style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontSize: 13, color: 'var(--fog)' }}>What do you need to get done?</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder='e.g. "Finish my project report"'
            style={{
              flex: 1,
              background: 'var(--ink)',
              border: '1px solid var(--hairline)',
              borderRadius: 'var(--radius-sm)',
              padding: '12px 14px',
              color: 'var(--bone)',
              fontSize: 15,
            }}
          />
          {speechSupported && (
            <button
              type="button"
              onClick={toggleVoice}
              aria-pressed={listening}
              aria-label={listening ? 'Stop voice input' : 'Start voice input'}
              style={{
                width: 46,
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--hairline)',
                background: listening ? 'var(--coral)' : 'var(--paper-raised)',
                color: listening ? 'var(--ink)' : 'var(--bone)',
                cursor: 'pointer',
                fontSize: 16,
              }}
            >
              {listening ? '●' : '🎙'}
            </button>
          )}
        </div>
      </label>

      <label style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontSize: 13, color: 'var(--fog)' }}>When is it due?</span>
        <input
          type="datetime-local"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          style={{
            background: 'var(--ink)',
            border: '1px solid var(--hairline)',
            borderRadius: 'var(--radius-sm)',
            padding: '12px 14px',
            color: 'var(--bone)',
            fontSize: 15,
            colorScheme: 'dark',
          }}
        />
      </label>

      <button
        type="submit"
        disabled={busy || !title.trim()}
        style={{
          marginTop: 4,
          background: busy || !title.trim() ? 'var(--amber-dim)' : 'var(--amber)',
          color: 'var(--ink)',
          border: 'none',
          borderRadius: 'var(--radius-sm)',
          padding: '13px 18px',
          fontWeight: 600,
          fontSize: 15,
          cursor: busy || !title.trim() ? 'not-allowed' : 'pointer',
        }}
      >
        {busy ? 'Building your plan…' : 'Build my plan'}
      </button>
    </form>
  );
}
