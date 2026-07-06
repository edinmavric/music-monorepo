/**
 * Playback controller — the single authority over the queue. RNTP holds only
 * the current track; queue/shuffle/repeat/radio transitions live here in JS
 * (see queue-logic.ts for the pure parts).
 */
import { searchApi, streamUrl } from '../api/endpoints';
import { maybeAutoDownload } from '../downloads/manager';
import { statsTracker } from '../stats/tracker';
import { useAuthStore } from '../stores/authStore';
import { useDownloadsStore } from '../stores/downloadsStore';
import { useHistoryStore } from '../stores/historyStore';
import { usePlayerStore } from '../stores/playerStore';
import { useSettingsStore } from '../stores/settingsStore';
import { toast } from '../stores/toastStore';
import type { TrackRef } from '../types';
import * as Q from './queue-logic';
import { ensurePlayerSetup, getTP, getTPModule } from './track-player';

let lastLoadAt = 0;
let lastEndHandledAt = 0;
let consecutiveErrors = 0;

/**
 * Single entry for "the current track finished". RNTP fires this via both
 * PlaybackQueueEnded and a PlaybackState=Ended, and reliability of either varies
 * by platform/arch — so both call here, guarded against double-firing and
 * against a spurious end right after a load.
 */
function onTrackEndSignal(): void {
  if (Date.now() - lastLoadAt < 2000) return;
  if (Date.now() - lastEndHandledAt < 1500) return;
  lastEndHandledAt = Date.now();
  void handleTrackEnd();
}

/** Local file when downloaded, otherwise the authenticated stream proxy URL. */
export function resolvePlayableUrl(track: TrackRef): string {
  const local = useDownloadsStore.getState().localUri(track.videoId);
  if (local) return local;
  const token = useAuthStore.getState().accessToken ?? '';
  const quality = useSettingsStore.getState().settings.audioQuality;
  return streamUrl(track.videoId, quality, token);
}

async function loadAndPlay(track: TrackRef): Promise<void> {
  const store = usePlayerStore.getState();
  store.setIsLoading(true);
  const ready = await ensurePlayerSetup();
  if (!ready) {
    store.setIsLoading(false);
    toast('Playback needs the Resono dev build (see README) — Expo Go and web can’t play audio.');
    return;
  }
  const TP = getTP()!;
  lastLoadAt = Date.now();
  try {
    await TP.reset();
    await TP.add({
      id: track.videoId,
      url: resolvePlayableUrl(track),
      title: track.title,
      artist: track.author,
      artwork: track.thumbnailUrl,
      duration: track.durationSec,
    });
    await TP.play();
    useHistoryStore.getState().push(track);
    statsTracker.onTrackStarted(track);
  } catch {
    handlePlaybackError();
  } finally {
    usePlayerStore.getState().setIsLoading(false);
  }
}

// ---- Entry points -------------------------------------------------------------------

export type QueueContext = { tracks: TrackRef[]; name: string | null };

/** Play a track with a queue context (e.g. search results, a playlist). */
export async function playTrack(track: TrackRef, context?: QueueContext): Promise<void> {
  const tracks = context?.tracks?.length ? context.tracks : [track];
  let index = tracks.findIndex((t) => t.videoId === track.videoId);
  if (index < 0) index = 0;
  usePlayerStore.getState().setQueueState({
    queue: tracks,
    index,
    shuffled: false,
    originalQueue: null,
  });
  usePlayerStore.getState().setContextName(context?.name ?? null);
  usePlayerStore.getState().setRadioMode(false);
  consecutiveErrors = 0;
  await loadAndPlay(tracks[index]);
}

export async function playPlaylist(tracks: TrackRef[], name: string, opts?: { shuffle?: boolean }): Promise<void> {
  if (tracks.length === 0) return;
  if (opts?.shuffle) {
    const start = Math.floor(Math.random() * tracks.length);
    const shuffledState = Q.shuffleOn(
      { queue: tracks, index: start, repeat: usePlayerStore.getState().repeat, shuffled: false, originalQueue: null },
    );
    usePlayerStore.getState().setQueueState(shuffledState);
    usePlayerStore.getState().setContextName(name);
    usePlayerStore.getState().setRadioMode(false);
    consecutiveErrors = 0;
    await loadAndPlay(shuffledState.queue[0]);
  } else {
    await playTrack(tracks[0], { tracks, name });
  }
}

export async function togglePlay(): Promise<void> {
  const TP = getTP();
  if (!TP) return;
  if (usePlayerStore.getState().isPlaying) await TP.pause();
  else await TP.play();
}

export async function seekTo(seconds: number): Promise<void> {
  await getTP()?.seekTo(seconds);
}

export async function next(): Promise<void> {
  const state = usePlayerStore.getState();
  const ni = Q.nextIndex(state, true);
  if (ni == null) {
    await startRadio();
    return;
  }
  usePlayerStore.getState().setQueueState({ index: ni });
  await loadAndPlay(state.queue[ni]);
}

export async function previous(): Promise<void> {
  const TP = getTP();
  const state = usePlayerStore.getState();
  if (TP) {
    try {
      const { position } = await TP.getProgress();
      if (position > 3) {
        await TP.seekTo(0);
        return;
      }
    } catch {
      // fall through to index logic
    }
  }
  const pi = Q.previousIndex(state);
  if (pi === state.index) {
    await seekTo(0);
    return;
  }
  usePlayerStore.getState().setQueueState({ index: pi });
  await loadAndPlay(state.queue[pi]);
}

/** Jump to a specific queue position (queue sheet). */
export async function playAt(index: number): Promise<void> {
  const state = usePlayerStore.getState();
  if (index < 0 || index >= state.queue.length) return;
  usePlayerStore.getState().setQueueState({ index });
  await loadAndPlay(state.queue[index]);
}

export function toggleShuffle(): void {
  const state = usePlayerStore.getState();
  usePlayerStore.getState().setQueueState(Q.toggleShuffle(state));
}

export function cycleRepeatMode(): void {
  const state = usePlayerStore.getState();
  usePlayerStore.getState().setRepeat(Q.cycleRepeat(state.repeat));
}

export function playNextInQueue(track: TrackRef): void {
  const state = usePlayerStore.getState();
  if (state.queue.length === 0) {
    void playTrack(track);
    return;
  }
  usePlayerStore.getState().setQueueState(Q.insertNext(state, track));
  toast('Playing next');
}

export function addToQueue(track: TrackRef): void {
  const state = usePlayerStore.getState();
  if (state.queue.length === 0) {
    void playTrack(track);
    return;
  }
  usePlayerStore.getState().setQueueState(Q.appendToQueue(state, track));
  toast('Added to queue');
}

export function removeFromQueue(at: number): void {
  const state = usePlayerStore.getState();
  usePlayerStore.getState().setQueueState(Q.removeAt(state, at));
}

export async function stopPlayback(): Promise<void> {
  await getTP()?.reset().catch(() => {});
  usePlayerStore.getState().reset();
}

// ---- Track end / radio / errors -------------------------------------------------------

async function handleTrackEnd(): Promise<void> {
  const state = usePlayerStore.getState();
  const current = state.queue[state.index];
  if (!current) return;
  consecutiveErrors = 0;

  // A completed play may trigger transparent caching (auto / favorites modes).
  void maybeAutoDownload(current, 'completedPlay');
  statsTracker.sealCurrentSession();

  const ni = Q.nextIndex(state, false);
  if (ni === state.index) {
    // repeat one — replay
    const TP = getTP();
    await TP?.seekTo(0);
    await TP?.play();
    statsTracker.onTrackStarted(current);
    return;
  }
  if (ni != null) {
    usePlayerStore.getState().setQueueState({ index: ni });
    await loadAndPlay(state.queue[ni]);
    return;
  }
  await startRadio();
}

/** Queue exhausted with repeat off → related-tracks radio (autoplay). */
async function startRadio(): Promise<void> {
  const state = usePlayerStore.getState();
  const current = state.queue[state.index];
  if (!current) return;
  try {
    const details = await searchApi.track(current.videoId);
    const inQueue = new Set(state.queue.map((t) => t.videoId));
    const fresh = details.related.filter((t) => !inQueue.has(t.videoId));
    if (fresh.length === 0) {
      usePlayerStore.getState().setIsPlaying(false);
      return;
    }
    usePlayerStore.getState().setQueueState({
      queue: [...state.queue, ...fresh],
      originalQueue: null,
      shuffled: false,
    });
    usePlayerStore.getState().setRadioMode(true);
    const nextAt = state.index + 1;
    usePlayerStore.getState().setQueueState({ index: nextAt });
    await loadAndPlay(usePlayerStore.getState().queue[nextAt]);
  } catch {
    usePlayerStore.getState().setIsPlaying(false);
  }
}

function handlePlaybackError(): void {
  consecutiveErrors += 1;
  if (consecutiveErrors > 5) {
    toast('Playback keeps failing — stopped.', 'error');
    usePlayerStore.getState().setIsPlaying(false);
    return;
  }
  toast('Track unavailable, skipping', 'error');
  const state = usePlayerStore.getState();
  const ni = Q.nextIndex(state, true);
  if (ni != null && ni !== state.index) {
    usePlayerStore.getState().setQueueState({ index: ni });
    void loadAndPlay(state.queue[ni]);
  } else {
    usePlayerStore.getState().setIsPlaying(false);
  }
}

// ---- Event wiring ---------------------------------------------------------------------

let eventsWired = false;

/** Wire RNTP events → store/controller. Call once from the root layout (native only). */
export function initPlayerEvents(): void {
  const mod = getTPModule();
  if (!mod || eventsWired) return;
  eventsWired = true;
  const TP = mod.default;
  const { Event, State } = mod;

  TP.addEventListener(Event.PlaybackState, ({ state }) => {
    const store = usePlayerStore.getState();
    store.setIsPlaying(state === State.Playing);
    if (state === State.Buffering || state === State.Loading) store.setIsLoading(true);
    else store.setIsLoading(false);
    if (state !== State.Playing) statsTracker.onPlaybackInterrupted();
    // Track finished — drives repeat / autoplay even if PlaybackQueueEnded is
    // unreliable under the New Architecture.
    if (state === State.Ended) onTrackEndSignal();
  });

  TP.addEventListener(Event.PlaybackQueueEnded, onTrackEndSignal);

  TP.addEventListener(Event.PlaybackError, () => {
    if (Date.now() - lastLoadAt < 500) return;
    handlePlaybackError();
  });

  TP.addEventListener(Event.PlaybackProgressUpdated, (e) => {
    statsTracker.onProgressTick();
    // YouTube's fragmented-MP4 audio sometimes declares ~2x the real duration
    // with a silent tail. When the player's duration is clearly inflated past the
    // authoritative metadata duration, end the track at the real end instead of
    // playing silence.
    const st = usePlayerStore.getState();
    const real = st.queue[st.index]?.durationSec ?? 0;
    const playerDur = e?.duration ?? 0;
    if (real > 0 && playerDur > real * 1.5 && (e?.position ?? 0) >= real - 0.75) {
      onTrackEndSignal();
    }
  });
}
