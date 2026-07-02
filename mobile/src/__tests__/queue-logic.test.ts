import {
  appendToQueue, cycleRepeat, insertNext, nextIndex, previousIndex, removeAt,
  shuffleOff, shuffleOn, toggleShuffle, type QueueState,
} from '../player/queue-logic';
import type { TrackRef } from '../types';

const t = (id: string): TrackRef => ({
  videoId: id, title: `Track ${id}`, author: 'Artist', durationSec: 180,
  thumbnailUrl: `https://img/${id}.jpg`,
});

const baseState = (over: Partial<QueueState> = {}): QueueState => ({
  queue: [t('a'), t('b'), t('c'), t('d'), t('e')],
  index: 2,
  repeat: 'off',
  shuffled: false,
  originalQueue: null,
  ...over,
});

describe('shuffle', () => {
  it('keeps the current track playing (moves it to the head)', () => {
    const s = shuffleOn(baseState());
    expect(s.queue[s.index].videoId).toBe('c');
    expect(s.index).toBe(0);
    expect(s.shuffled).toBe(true);
  });

  it('keeps every track exactly once', () => {
    const s = shuffleOn(baseState());
    expect(s.queue.map((x) => x.videoId).sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('is deterministic with an injected rand', () => {
    const rand = () => 0; // always swap to index 0
    const s1 = shuffleOn(baseState(), rand);
    const s2 = shuffleOn(baseState(), rand);
    expect(s1.queue.map((x) => x.videoId)).toEqual(s2.queue.map((x) => x.videoId));
  });

  it('restores the original order and current index when turned off', () => {
    const on = shuffleOn(baseState());
    const off = shuffleOff(on);
    expect(off.queue.map((x) => x.videoId)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(off.index).toBe(2); // still pointing at "c"
    expect(off.shuffled).toBe(false);
    expect(off.originalQueue).toBeNull();
  });

  it('round-trips via toggleShuffle', () => {
    const once = toggleShuffle(baseState());
    expect(once.shuffled).toBe(true);
    const twice = toggleShuffle(once);
    expect(twice.shuffled).toBe(false);
    expect(twice.queue.map((x) => x.videoId)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
});

describe('cycleRepeat', () => {
  it('cycles off → all → one → off', () => {
    expect(cycleRepeat('off')).toBe('all');
    expect(cycleRepeat('all')).toBe('one');
    expect(cycleRepeat('one')).toBe('off');
  });
});

describe('nextIndex', () => {
  it('advances mid-queue', () => {
    expect(nextIndex(baseState(), false)).toBe(3);
  });

  it('returns null at the end with repeat off (radio takes over)', () => {
    expect(nextIndex(baseState({ index: 4 }), false)).toBeNull();
    expect(nextIndex(baseState({ index: 4 }), true)).toBeNull();
  });

  it('wraps to 0 at the end with repeat all', () => {
    expect(nextIndex(baseState({ index: 4, repeat: 'all' }), false)).toBe(0);
  });

  it('repeat one replays on natural end but advances on manual next', () => {
    expect(nextIndex(baseState({ repeat: 'one' }), false)).toBe(2);
    expect(nextIndex(baseState({ repeat: 'one' }), true)).toBe(3);
  });

  it('handles an empty queue', () => {
    expect(nextIndex(baseState({ queue: [], index: 0 }), true)).toBeNull();
  });
});

describe('previousIndex', () => {
  it('steps back mid-queue', () => {
    expect(previousIndex(baseState())).toBe(1);
  });

  it('stays at 0 with repeat off, wraps with repeat all', () => {
    expect(previousIndex(baseState({ index: 0 }))).toBe(0);
    expect(previousIndex(baseState({ index: 0, repeat: 'all' }))).toBe(4);
  });
});

describe('queue edits', () => {
  it('insertNext puts the track right after the current one', () => {
    const s = insertNext(baseState(), t('x'));
    expect(s.queue.map((x) => x.videoId)).toEqual(['a', 'b', 'c', 'x', 'd', 'e']);
    expect(s.index).toBe(2);
  });

  it('appendToQueue adds at the end', () => {
    const s = appendToQueue(baseState(), t('x'));
    expect(s.queue[s.queue.length - 1].videoId).toBe('x');
  });

  it('appendToQueue on an empty queue points at the new track', () => {
    const s = appendToQueue(baseState({ queue: [], index: 0 }), t('x'));
    expect(s.index).toBe(0);
    expect(s.queue).toHaveLength(1);
  });

  it('removeAt before the current index shifts the index left', () => {
    const s = removeAt(baseState(), 0);
    expect(s.queue.map((x) => x.videoId)).toEqual(['b', 'c', 'd', 'e']);
    expect(s.index).toBe(1);
    expect(s.queue[s.index].videoId).toBe('c');
  });

  it('refuses to remove the currently playing track', () => {
    const s = removeAt(baseState(), 2);
    expect(s.queue).toHaveLength(5);
  });
});
