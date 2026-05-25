import type { FormScreen, EvaluationResult } from '@phoenix/shared';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export interface StartSessionResponse {
  sessionId: string;
  screen: FormScreen;
}

export interface AnswerResponse {
  done: false;
  screen: FormScreen;
}

export interface DoneResponse {
  done: true;
  outcome: string;
  reason: string;
}

export type SaveAnswerResponse = AnswerResponse | DoneResponse;

export interface SessionStateResponse {
  sessionId: string;
  status: string;
  result: string | null;
  reason: string | null;
  currentScreenId: string | null;
  answers: Record<string, unknown>;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`API ${res.status}: ${body}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  startSession(): Promise<StartSessionResponse> {
    return request('/api/session/start', { method: 'POST' });
  },

  saveAnswer(
    sessionId: string,
    screenId: string,
    value: number | string | string[],
  ): Promise<SaveAnswerResponse> {
    return request('/api/session/answer', {
      method: 'POST',
      body: JSON.stringify({ sessionId, screenId, value }),
    });
  },

  getSession(sessionId: string): Promise<SessionStateResponse> {
    return request(`/api/session/${sessionId}`);
  },
};
