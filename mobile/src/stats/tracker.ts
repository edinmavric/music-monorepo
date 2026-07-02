/**
 * Listening tracker — accumulates msListened per play session from RNTP
 * progress ticks, flushes batches to POST /stats/events every 60s and on app
 * background, with an AsyncStorage retry queue for offline periods.
 * Pure batching logic lives in batching.ts.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { statsApi } from '../api/endpoints';
import { useAuthStore } from '../stores/authStore';
import { usePlayerStore } from '../stores/playerStore';
import type { StatsEvent, TrackRef } from '../types';
import {
  accumulate, createBatcherState, drain, requeue, sealActive, shouldFlush, startSession,
  type BatcherState,
} from './batching';

const STORAGE_KEY = 'resono.stats.pending';
/** Progress ticks arrive ~1s apart; cap the credited delta to absorb gaps. */
const MAX_TICK_DELTA_MS = 2_500;

class StatsTracker {
  private state: BatcherState = createBatcherState(Date.now());
  private lastTickAt: number | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private initialized = false;
  private sending = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const pending = JSON.parse(raw) as StatsEvent[];
        this.state = { ...this.state, pending: [...pending, ...this.state.pending] };
      }
    } catch {
      // corrupt/missing queue — start fresh
    }
    this.timer = setInterval(() => void this.flushIfDue(), 15_000);
    AppState.addEventListener('change', (next) => {
      if (next === 'background' || next === 'inactive') void this.flushNow();
    });
  }

  onTrackStarted(track: TrackRef): void {
    this.state = startSession(this.state, track, new Date().toISOString());
    this.lastTickAt = Date.now();
    this.persist();
  }

  /** Called on each RNTP PlaybackProgressUpdated (fires only while playing). */
  onProgressTick(): void {
    const now = Date.now();
    if (this.lastTickAt != null) {
      this.state = accumulate(this.state, Math.min(now - this.lastTickAt, MAX_TICK_DELTA_MS));
    }
    this.lastTickAt = now;
  }

  /** Pause/buffer/stop — break the tick chain so idle time isn't credited. */
  onPlaybackInterrupted(): void {
    this.lastTickAt = null;
  }

  /** Track finished/changed — move the session into the pending batch. */
  sealCurrentSession(): void {
    this.state = sealActive(this.state);
    this.persist();
  }

  async flushIfDue(): Promise<void> {
    if (shouldFlush(this.state, Date.now())) await this.send();
  }

  /** Force a flush (app going to background). Keeps the live session going. */
  async flushNow(): Promise<void> {
    const playingTrack = this.state.active?.track ?? null;
    this.state = sealActive(this.state);
    if (playingTrack && usePlayerStore.getState().isPlaying) {
      // Continue crediting the still-playing track after the flush.
      this.state = startSession(this.state, playingTrack, new Date().toISOString());
    }
    if (this.state.pending.length > 0) await this.send();
  }

  private async send(): Promise<void> {
    if (this.sending) return;
    if (!useAuthStore.getState().accessToken) return;
    this.sending = true;
    const { state, events } = drain(this.state, Date.now());
    this.state = state;
    try {
      if (events.length > 0) await statsApi.postEvents(events);
    } catch {
      this.state = requeue(this.state, events);
    } finally {
      this.sending = false;
      this.persist();
    }
  }

  private persist(): void {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.state.pending)).catch(() => {});
  }
}

export const statsTracker = new StatsTracker();
