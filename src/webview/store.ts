import { create } from 'zustand';

import type { ViewId } from '../application/messages/webviewMessages';

export type ViewStatus = 'loading' | 'ready' | 'error';

export interface StoryWriterState {
  view: ViewId;
  status: ViewStatus;
  errorMessage: string | null;
  schemaVersion: number | null;
  setView(view: ViewId): void;
  setReady(schemaVersion: number): void;
  setError(message: string): void;
  reset(): void;
}

export const useStoryWriterStore = create<StoryWriterState>((set) => ({
  view: 'writer',
  status: 'loading',
  errorMessage: null,
  schemaVersion: null,
  setView: (view) => set({ view }),
  setReady: (schemaVersion) =>
    set({ status: 'ready', errorMessage: null, schemaVersion }),
  setError: (message) =>
    set({ status: 'error', errorMessage: message, schemaVersion: null }),
  reset: () =>
    set({ view: 'writer', status: 'loading', errorMessage: null, schemaVersion: null }),
}));
