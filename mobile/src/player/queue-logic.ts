/**
 * Pure queue logic — no react-native or track-player imports so it is unit
 * testable and reusable. The player store delegates here.
 */
import type { RepeatMode, TrackRef } from '../types';

export type QueueState = {
  queue: TrackRef[];
  index: number;
  repeat: RepeatMode;
  shuffled: boolean;
  /** Original order memory so shuffle is reversible. */
  originalQueue: TrackRef[] | null;
};

/** Fisher–Yates over a copy. `rand` injectable for deterministic tests. */
export function fisherYates<T>(items: T[], rand: () => number = Math.random): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Shuffle on: current track stays (moves to the head), the remaining tracks
 * are Fisher–Yates shuffled after it. Original order is remembered.
 */
export function shuffleOn(state: QueueState, rand: () => number = Math.random): QueueState {
  if (state.queue.length === 0) return { ...state, shuffled: true, originalQueue: state.queue };
  const current = state.queue[state.index];
  const rest = state.queue.filter((_, i) => i !== state.index);
  return {
    ...state,
    originalQueue: state.queue,
    queue: [current, ...fisherYates(rest, rand)],
    index: 0,
    shuffled: true,
  };
}

/** Shuffle off: restore the remembered order, keeping the current track. */
export function shuffleOff(state: QueueState): QueueState {
  const original = state.originalQueue ?? state.queue;
  const current = state.queue[state.index];
  const index = current ? Math.max(0, original.findIndex((t) => t.videoId === current.videoId)) : 0;
  return { ...state, queue: original, index, shuffled: false, originalQueue: null };
}

export function toggleShuffle(state: QueueState, rand: () => number = Math.random): QueueState {
  return state.shuffled ? shuffleOff(state) : shuffleOn(state, rand);
}

/** Repeat cycles off → all → one → off. */
export function cycleRepeat(mode: RepeatMode): RepeatMode {
  switch (mode) {
    case 'off': return 'all';
    case 'all': return 'one';
    case 'one': return 'off';
  }
}

/**
 * Index of the next track, or null when the queue is exhausted (caller then
 * enters radio mode / stops).
 *
 * `manual` — a user pressing "next" advances even under repeat-one; a natural
 * track end under repeat-one replays the same index.
 */
export function nextIndex(state: Pick<QueueState, 'queue' | 'index' | 'repeat'>, manual: boolean): number | null {
  const len = state.queue.length;
  if (len === 0) return null;
  if (state.repeat === 'one' && !manual) return state.index;
  if (state.index + 1 < len) return state.index + 1;
  if (state.repeat === 'all') return 0;
  return null;
}

/**
 * Index for "previous". With repeat-all the queue wraps; otherwise the first
 * track restarts. (The controller separately restarts the current track when
 * position > 3s.)
 */
export function previousIndex(state: Pick<QueueState, 'queue' | 'index' | 'repeat'>): number {
  const len = state.queue.length;
  if (len === 0) return 0;
  if (state.index > 0) return state.index - 1;
  return state.repeat === 'all' ? len - 1 : 0;
}

/** Insert a track right after the current one ("Play next"). */
export function insertNext(state: QueueState, track: TrackRef): QueueState {
  if (state.queue.length === 0) return { ...state, queue: [track], index: 0 };
  const queue = state.queue.slice();
  queue.splice(state.index + 1, 0, track);
  return { ...state, queue, originalQueue: appendToOriginal(state, track) };
}

/** Append a track to the end of the queue ("Add to queue"). */
export function appendToQueue(state: QueueState, track: TrackRef): QueueState {
  return {
    ...state,
    queue: [...state.queue, track],
    index: state.queue.length === 0 ? 0 : state.index,
    originalQueue: appendToOriginal(state, track),
  };
}

function appendToOriginal(state: QueueState, track: TrackRef): TrackRef[] | null {
  return state.originalQueue ? [...state.originalQueue, track] : state.originalQueue;
}

/** Remove the queue entry at `at`, keeping the current index pointing at the same track. */
export function removeAt(state: QueueState, at: number): QueueState {
  if (at < 0 || at >= state.queue.length || at === state.index) return state;
  const removed = state.queue[at];
  const queue = state.queue.filter((_, i) => i !== at);
  const index = at < state.index ? state.index - 1 : state.index;
  const originalQueue = state.originalQueue
    ? state.originalQueue.filter((t) => t.videoId !== removed.videoId)
    : state.originalQueue;
  return { ...state, queue, index, originalQueue };
}
