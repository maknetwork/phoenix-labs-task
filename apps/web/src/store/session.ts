'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { FormScreen } from '@phoenix/shared';

export interface SessionState {
  sessionId: string | null;
  currentScreenId: string | null;
  answers: Record<string, unknown>;
  outcome: string | null;
  reason: string | null;
  isLoading: boolean;
  error: string | null;
}

export interface SessionActions {
  setSession: (sessionId: string, screen: FormScreen) => void;
  setCurrentScreen: (screenId: string) => void;
  recordAnswer: (key: string, value: unknown) => void;
  setOutcome: (outcome: string, reason: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
  hydrateFromServer: (
    sessionId: string,
    currentScreenId: string | null,
    answers: Record<string, unknown>,
    result: string | null,
    reason: string | null,
  ) => void;
}

const INITIAL_STATE: SessionState = {
  sessionId: null,
  currentScreenId: null,
  answers: {},
  outcome: null,
  reason: null,
  isLoading: false,
  error: null,
};

export const useSessionStore = create<SessionState & SessionActions>()(
  persist(
    (set) => ({
      ...INITIAL_STATE,

      setSession: (sessionId, screen) =>
        set({ sessionId, currentScreenId: screen.id, error: null }),

      setCurrentScreen: (screenId) => set({ currentScreenId: screenId }),

      recordAnswer: (key, value) =>
        set((state) => ({ answers: { ...state.answers, [key]: value } })),

      setOutcome: (outcome, reason) =>
        set({ outcome, reason, currentScreenId: 'result' }),

      setLoading: (isLoading) => set({ isLoading }),

      setError: (error) => set({ error }),

      reset: () => set(INITIAL_STATE),

      hydrateFromServer: (sessionId, currentScreenId, answers, result, reason) =>
        set({ sessionId, currentScreenId, answers, outcome: result, reason }),
    }),
    {
      name: 'phoenix-session',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        sessionId: state.sessionId,
        currentScreenId: state.currentScreenId,
        answers: state.answers,
        outcome: state.outcome,
        reason: state.reason,
      }),
    },
  ),
);
