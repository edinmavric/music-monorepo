/**
 * Pure listening-event batching. The tracker feeds accumulated milliseconds
 * per play session in here; the flusher drains due batches to POST /stats/events.
 */
import type { StatsEvent, TrackRef } from '../types';

export const FLUSH_INTERVAL_MS = 60_000;
export const FLUSH_COUNT_THRESHOLD = 20;
/** Sessions shorter than this are noise (accidental taps), not listens. */
export const MIN_SESSION_MS = 3_000;

export type ListeningSession = {
  track: TrackRef;
  msListened: number;
  startedAt: string; // ISO
};

export type BatcherState = {
  /** Session for the currently-playing track, if any. */
  active: ListeningSession | null;
  /** Completed sessions waiting to be flushed. */
  pending: StatsEvent[];
  lastFlushAt: number; // epoch ms
};

export function createBatcherState(now: number): BatcherState {
  return { active: null, pending: [], lastFlushAt: now };
}

/** Start a session for a track, sealing any previous one. */
export function startSession(state: BatcherState, track: TrackRef, nowIso: string): BatcherState {
  const sealed = sealActive(state);
  return { ...sealed, active: { track, msListened: 0, startedAt: nowIso } };
}

/** Accumulate listened milliseconds onto the active session. */
export function accumulate(state: BatcherState, deltaMs: number): BatcherState {
  if (!state.active || deltaMs <= 0) return state;
  return { ...state, active: { ...state.active, msListened: state.active.msListened + deltaMs } };
}

/** Seal the active session into the pending batch (dropping sub-threshold noise). */
export function sealActive(state: BatcherState): BatcherState {
  if (!state.active) return state;
  const { track, msListened, startedAt } = state.active;
  if (msListened < MIN_SESSION_MS) return { ...state, active: null };
  const event: StatsEvent = {
    videoId: track.videoId,
    title: track.title,
    author: track.author,
    durationSec: track.durationSec,
    thumbnailUrl: track.thumbnailUrl,
    msListened: Math.round(msListened),
    startedAt,
  };
  return { ...state, active: null, pending: [...state.pending, event] };
}

/** True when a flush is due: interval elapsed with work pending, or batch is large. */
export function shouldFlush(state: BatcherState, now: number): boolean {
  if (state.pending.length === 0) return false;
  if (state.pending.length >= FLUSH_COUNT_THRESHOLD) return true;
  return now - state.lastFlushAt >= FLUSH_INTERVAL_MS;
}

/** Drain pending events for sending. Caller re-queues them on network failure. */
export function drain(state: BatcherState, now: number): { state: BatcherState; events: StatsEvent[] } {
  return { state: { ...state, pending: [], lastFlushAt: now }, events: state.pending };
}

/** Put failed events back at the head of the pending queue. */
export function requeue(state: BatcherState, events: StatsEvent[]): BatcherState {
  return { ...state, pending: [...events, ...state.pending] };
}
