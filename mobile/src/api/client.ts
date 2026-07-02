import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../stores/authStore';
import { useConnectivityStore } from '../stores/connectivityStore';
import type { AuthResponse, ProblemDetails } from '../types';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:5179').replace(/\/$/, '');

export const api: AxiosInstance = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 20_000,
  headers: { 'Content-Type': 'application/json' },
});

// ---- Request: attach access token -------------------------------------------------

api.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState();
  if (accessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// ---- Response: 401 → single-flight refresh-token rotation --------------------------

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken } = useAuthStore.getState();
  if (!refreshToken) return null;
  try {
    // Bare axios: must not go through this instance's interceptors.
    const { data } = await axios.post<AuthResponse>(`${API_URL}/api/auth/refresh`, { refreshToken }, { timeout: 15_000 });
    useAuthStore.getState().setSession(data);
    return data.accessToken;
  } catch {
    useAuthStore.getState().logout();
    return null;
  }
}

api.interceptors.response.use(
  (response) => {
    useConnectivityStore.getState().setOnline(true);
    return response;
  },
  async (error: AxiosError<ProblemDetails>) => {
    const config = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;

    // Network-level failure (no response) → note offline; callers can degrade.
    if (!error.response) {
      useConnectivityStore.getState().setOnline(false);
      throw error;
    }
    useConnectivityStore.getState().setOnline(true);

    const isAuthRoute = config?.url?.includes('/auth/') ?? false;
    if (error.response.status === 401 && config && !config._retried && !isAuthRoute) {
      config._retried = true;
      // Queue concurrent 401s behind a single refresh call.
      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
      const newToken = await refreshPromise;
      if (newToken) {
        config.headers.Authorization = `Bearer ${newToken}`;
        return api.request(config);
      }
    }
    throw error;
  },
);

/** Extracts a human-friendly message from a ProblemDetails error response. */
export function apiErrorMessage(error: unknown, fallback = 'Something went wrong. Try again.'): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'Can’t reach Resono. Check your connection.';
    const problem = error.response.data as ProblemDetails | undefined;
    if (problem?.errors) {
      const first = Object.values(problem.errors).flat()[0];
      if (first) return first;
    }
    if (problem?.detail) return problem.detail;
    if (problem?.title) return problem.title;
    switch (problem?.code) {
      case 'UNAUTHORIZED': return 'Wrong username or password.';
      case 'CONFLICT': return 'That already exists.';
      case 'NOT_FOUND': return 'Not found.';
      case 'VIDEO_UNAVAILABLE': return 'This track is unavailable.';
      case 'EXTRACTION_FAILED': return 'Couldn’t load the audio for this track.';
    }
  }
  return fallback;
}

/** Returns the ProblemDetails `code` if present. */
export function apiErrorCode(error: unknown): string | undefined {
  if (axios.isAxiosError(error)) {
    return (error.response?.data as ProblemDetails | undefined)?.code;
  }
  return undefined;
}
