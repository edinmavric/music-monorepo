import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { AuthResponse, User } from '../types';

type AuthState = {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  /** True once AsyncStorage rehydration finished (gates the router). */
  hydrated: boolean;
  setSession: (auth: AuthResponse) => void;
  logout: () => void;
  setHydrated: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      hydrated: false,
      setSession: (auth) =>
        set({ accessToken: auth.accessToken, refreshToken: auth.refreshToken, user: auth.user }),
      logout: () => set({ accessToken: null, refreshToken: null, user: null }),
      setHydrated: () => set({ hydrated: true }),
    }),
    {
      name: 'resono.auth',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ accessToken, refreshToken, user }) => ({ accessToken, refreshToken, user }),
      onRehydrateStorage: () => (state) => state?.setHydrated(),
    },
  ),
);

// If storage was empty, onRehydrateStorage may fire before the store exists;
// ensure hydrated flips regardless. Skipped during Node static rendering,
// where AsyncStorage's localStorage backend does not exist.
if (typeof window !== 'undefined') {
  setTimeout(() => useAuthStore.getState().setHydrated(), 500);
}
