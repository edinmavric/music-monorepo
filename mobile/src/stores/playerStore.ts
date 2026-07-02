import { create } from 'zustand';
import type { QueueState } from '../player/queue-logic';
import type { RepeatMode, TrackRef } from '../types';

export type PlayerState = QueueState & {
  /** Human name of what's playing ("Search results", playlist name, "Radio"…). */
  contextName: string | null;
  isPlaying: boolean;
  /** True while the controller resolves/loads a track. */
  isLoading: boolean;
  /** True once the queue ran out and related-track radio took over. */
  radioMode: boolean;

  currentTrack: () => TrackRef | null;
  setQueueState: (next: Partial<QueueState>) => void;
  setContextName: (name: string | null) => void;
  setIsPlaying: (playing: boolean) => void;
  setIsLoading: (loading: boolean) => void;
  setRadioMode: (radio: boolean) => void;
  setRepeat: (repeat: RepeatMode) => void;
  reset: () => void;
};

const initialQueue: QueueState = {
  queue: [],
  index: 0,
  repeat: 'off',
  shuffled: false,
  originalQueue: null,
};

export const usePlayerStore = create<PlayerState>((set, get) => ({
  ...initialQueue,
  contextName: null,
  isPlaying: false,
  isLoading: false,
  radioMode: false,

  currentTrack: () => {
    const { queue, index } = get();
    return queue[index] ?? null;
  },
  setQueueState: (next) => set(next),
  setContextName: (contextName) => set({ contextName }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setIsLoading: (isLoading) => set({ isLoading }),
  setRadioMode: (radioMode) => set({ radioMode }),
  setRepeat: (repeat) => set({ repeat }),
  reset: () => set({ ...initialQueue, contextName: null, isPlaying: false, isLoading: false, radioMode: false }),
}));

/** Convenience selector for components. */
export const useCurrentTrack = (): TrackRef | null =>
  usePlayerStore((s) => s.queue[s.index] ?? null);
