import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { TrackRef } from '../types';

const MAX_HISTORY = 24;

type HistoryState = {
  /** Recently played, newest first. Local only. */
  tracks: TrackRef[];
  push: (track: TrackRef) => void;
  remove: (videoId: string) => void;
  clear: () => void;
};

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set, get) => ({
      tracks: [],
      push: (track) => {
        const rest = get().tracks.filter((t) => t.videoId !== track.videoId);
        set({ tracks: [track, ...rest].slice(0, MAX_HISTORY) });
      },
      remove: (videoId) => set({ tracks: get().tracks.filter((t) => t.videoId !== videoId) }),
      clear: () => set({ tracks: [] }),
    }),
    { name: 'resono.history', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
