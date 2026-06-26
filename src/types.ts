export type TaskStatus = 'pending' | 'done';

export interface SubTask {
  id: string;
  title: string;
  minutes: number;
  status: TaskStatus;
  start: string; // ISO timestamp
  end: string;   // ISO timestamp
}

export interface Goal {
  title: string;
  deadline: string; // ISO timestamp
  createdAt: string; // ISO timestamp
}

export interface AgentLogEntry {
  id: string;
  time: string; // ISO timestamp
  message: string;
  tone: 'info' | 'warn' | 'good';
}

export interface DraftMessage {
  subject: string;
  body: string;
  reason: string;
}

export type PaceState =
  | 'idle'
  | 'planning'
  | 'on-track'
  | 'behind'
  | 'replanning'
  | 'done';
