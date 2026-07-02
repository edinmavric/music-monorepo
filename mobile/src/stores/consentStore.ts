import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * Tracks whether the user has seen and acknowledged how Resono sources audio
 * from YouTube. Gated at first launch (before auth) so nobody streams a byte
 * without understanding what the app does and that it's for personal use.
 *
 * `CONSENT_VERSION` lets us re-surface the disclosure if its wording materially
 * changes — bump it and everyone re-acknowledges once.
 */
export const CONSENT_VERSION = 1;

type ConsentState = {
  acceptedVersion: number | null;
  hydrated: boolean;
  accept: () => void;
  setHydrated: () => void;
  /** True once the current disclosure version has been acknowledged. */
  isAccepted: () => boolean;
};

export const useConsentStore = create<ConsentState>()(
  persist(
    (set, get) => ({
      acceptedVersion: null,
      hydrated: false,
      accept: () => set({ acceptedVersion: CONSENT_VERSION }),
      setHydrated: () => set({ hydrated: true }),
      isAccepted: () => get().acceptedVersion === CONSENT_VERSION,
    }),
    {
      name: 'resono.consent',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ acceptedVersion }) => ({ acceptedVersion }),
      onRehydrateStorage: () => (state) => state?.setHydrated(),
    },
  ),
);

// If storage was empty, onRehydrateStorage may fire before the store exists;
// ensure hydrated flips regardless. Skipped during Node static rendering.
if (typeof window !== 'undefined') {
  setTimeout(() => useConsentStore.getState().setHydrated(), 500);
}
