import { QueryClient } from '@tanstack/react-query';

/** Singleton so non-React modules (player controller) can read the cache. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
