import { create } from 'zustand';

import type { ConnectionModel, ViewId } from '../application/messages/webviewMessages';

export type ViewStatus = 'loading' | 'ready' | 'error';
export type ConnectionStatus = 'idle' | 'loading' | 'ok' | 'error';

export interface ConnectionResult {
  ok: boolean;
  latencyMs: number;
  message: string;
  models: ConnectionModel[];
}

export interface StoryWriterState {
  view: ViewId;
  status: ViewStatus;
  errorMessage: string | null;
  schemaVersion: number | null;
  connectionStatus: ConnectionStatus;
  connectionMessage: string | null;
  connectionLatencyMs: number | null;
  models: ConnectionModel[];
  setView(view: ViewId): void;
  setReady(schemaVersion: number): void;
  setError(message: string): void;
  reset(): void;
  startConnectionTest(): void;
  setConnectionResult(payload: ConnectionResult): void;
}

export const useStoryWriterStore = create<StoryWriterState>((set) => ({
  view: 'writer',
  status: 'loading',
  errorMessage: null,
  schemaVersion: null,
  connectionStatus: 'idle',
  connectionMessage: null,
  connectionLatencyMs: null,
  models: [],
  setView: (view) => set({ view }),
  setReady: (schemaVersion) =>
    set({ status: 'ready', errorMessage: null, schemaVersion }),
  setError: (message) =>
    set({ status: 'error', errorMessage: message, schemaVersion: null }),
  reset: () =>
    set({
      view: 'writer',
      status: 'loading',
      errorMessage: null,
      schemaVersion: null,
      connectionStatus: 'idle',
      connectionMessage: null,
      connectionLatencyMs: null,
      models: [],
    }),
  startConnectionTest: () =>
    set({ connectionStatus: 'loading', connectionMessage: null, connectionLatencyMs: null }),
  setConnectionResult: ({ ok, latencyMs, message, models }) =>
    set({
      connectionStatus: ok ? 'ok' : 'error',
      connectionMessage: message,
      connectionLatencyMs: latencyMs,
      models,
    }),
}));
