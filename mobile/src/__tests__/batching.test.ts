import {
  accumulate, createBatcherState, drain, FLUSH_COUNT_THRESHOLD, FLUSH_INTERVAL_MS,
  MIN_SESSION_MS, requeue, sealActive, shouldFlush, startSession,
} from '../stats/batching';
import type { TrackRef } from '../types';

const track = (id = 'v1'): TrackRef => ({
  videoId: id, title: 'Song', author: 'Artist', durationSec: 200, thumbnailUrl: 'https://img/x.jpg',
});

const T0 = 1_750_000_000_000;

describe('listening-event batching', () => {
  it('accumulates listened milliseconds onto the active session', () => {
    let s = createBatcherState(T0);
    s = startSession(s, track(), new Date(T0).toISOString());
    s = accumulate(s, 1000);
    s = accumulate(s, 900);
    expect(s.active?.msListened).toBe(1900);
  });

  it('starting a new session seals the previous one into the batch', () => {
    let s = createBatcherState(T0);
    s = startSession(s, track('v1'), new Date(T0).toISOString());
    s = accumulate(s, 10_000);
    s = startSession(s, track('v2'), new Date(T0 + 10_000).toISOString());
    expect(s.pending).toHaveLength(1);
    expect(s.pending[0].videoId).toBe('v1');
    expect(s.pending[0].msListened).toBe(10_000);
    expect(s.active?.track.videoId).toBe('v2');
  });

  it('drops noise sessions shorter than the minimum', () => {
    let s = createBatcherState(T0);
    s = startSession(s, track(), new Date(T0).toISOString());
    s = accumulate(s, MIN_SESSION_MS - 1);
    s = sealActive(s);
    expect(s.pending).toHaveLength(0);
    expect(s.active).toBeNull();
  });

  it('does not flush when nothing is pending', () => {
    const s = createBatcherState(T0);
    expect(shouldFlush(s, T0 + FLUSH_INTERVAL_MS * 5)).toBe(false);
  });

  it('flushes only after the 60s interval elapses', () => {
    let s = createBatcherState(T0);
    s = startSession(s, track(), new Date(T0).toISOString());
    s = accumulate(s, 30_000);
    s = sealActive(s);
    expect(shouldFlush(s, T0 + FLUSH_INTERVAL_MS - 1)).toBe(false);
    expect(shouldFlush(s, T0 + FLUSH_INTERVAL_MS)).toBe(true);
  });

  it('flushes early when the batch hits the count threshold', () => {
    let s = createBatcherState(T0);
    for (let i = 0; i < FLUSH_COUNT_THRESHOLD; i++) {
      s = startSession(s, track(`v${i}`), new Date(T0).toISOString());
      s = accumulate(s, 5_000);
      s = sealActive(s);
    }
    expect(shouldFlush(s, T0 + 1)).toBe(true);
  });

  it('drain empties the queue and resets the flush clock', () => {
    let s = createBatcherState(T0);
    s = startSession(s, track(), new Date(T0).toISOString());
    s = accumulate(s, 8_000);
    s = sealActive(s);
    const { state, events } = drain(s, T0 + FLUSH_INTERVAL_MS);
    expect(events).toHaveLength(1);
    expect(state.pending).toHaveLength(0);
    expect(shouldFlush(state, T0 + FLUSH_INTERVAL_MS + 1)).toBe(false);
  });

  it('requeue puts failed events back for retry', () => {
    let s = createBatcherState(T0);
    s = startSession(s, track('v1'), new Date(T0).toISOString());
    s = accumulate(s, 8_000);
    s = sealActive(s);
    const { state, events } = drain(s, T0 + FLUSH_INTERVAL_MS);
    const retried = requeue(state, events);
    expect(retried.pending).toHaveLength(1);
    expect(retried.pending[0].videoId).toBe('v1');
  });

  it('produces contract-shaped events', () => {
    let s = createBatcherState(T0);
    const startedAt = new Date(T0).toISOString();
    s = startSession(s, track('vX'), startedAt);
    s = accumulate(s, 42_000);
    s = sealActive(s);
    expect(s.pending[0]).toEqual({
      videoId: 'vX',
      title: 'Song',
      author: 'Artist',
      durationSec: 200,
      thumbnailUrl: 'https://img/x.jpg',
      msListened: 42_000,
      startedAt,
    });
  });
});
