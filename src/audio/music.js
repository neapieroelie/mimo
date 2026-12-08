// The music player behind the record player (and the little "now playing" pill).
// Three sources:
//   mimo    – Mimo lo-fi, made in code (lofi.js)
//   mine    – your own songs, picked from your computer and kept on this device (IndexedDB)
//   spotify – a Spotify playlist / album link, played by Spotify's own embed (SpotifyDock.jsx)
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { audio, buses } from './engine.js';
import { LOFI_TRACKS, playLofi } from './lofi.js';

/* ── your songs, on this device only ───────────────────── */
const DB = 'mimo-music';
function db() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('songs', { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction('songs', mode);
    const out = fn(t.objectStore('songs'));
    t.oncomplete = () => resolve(out?.result ?? out);
    t.onerror = () => reject(t.error);
  });
}
const getSong = (id) => tx('readonly', (s) => s.get(id));

/** "my_song-final (1).mp3" → "my song final" */
const titleOf = (file) => file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').replace(/\s*\(\d+\)$/, '').trim() || 'Untitled';

export { spotifyUri } from './spotifyLink.js';

let current = null; // what's sounding now: { stop() }
let el = null; // <audio> for your own songs
let elUrl = null;
let spotify = null; // the Spotify embed controller, when its dock is open

function songElement() {
  if (el) return el;
  el = new Audio();
  el.preload = 'auto';
  const c = audio();
  const b = buses();
  if (c && b) c.createMediaElementSource(el).connect(b.music); // so the volume slider works on your songs too
  el.addEventListener('ended', () => useMusic.getState().next());
  return el;
}

export const useMusic = create(
  persist(
    (set, get) => ({
      source: 'mimo',
      index: 0,
      playing: false,
      songs: [], // [{ id, name }] (the audio itself stays in IndexedDB)
      spotifyLink: '',
      spotifyReady: false,

      tracks() {
        const s = get();
        if (s.source === 'mimo') return LOFI_TRACKS;
        if (s.source === 'mine') return s.songs;
        return [];
      },
      title() {
        const s = get();
        if (s.source === 'spotify') return 'Spotify';
        const t = s.tracks()[s.index];
        return t?.name || (s.source === 'mine' ? 'Add some songs' : '');
      },

      async play() {
        const s = get();
        stopSound();
        const c = audio();
        if (c?.state === 'suspended') await c.resume();
        if (s.source === 'spotify') {
          // Spotify reports its own state back (spotifyPlaying), so just ask it to start
          if (spotify && !s.playing) spotify.togglePlay();
          return;
        }
        const list = s.tracks();
        if (!list.length) { set({ playing: false }); return; }
        const i = Math.min(s.index, list.length - 1);
        if (s.source === 'mimo') {
          current = playLofi(list[i]);
        } else {
          const song = await getSong(list[i].id);
          if (!song) { set({ songs: s.songs.filter((x) => x.id !== list[i].id), playing: false }); return; }
          const a = songElement();
          if (elUrl) URL.revokeObjectURL(elUrl);
          elUrl = URL.createObjectURL(song.blob);
          a.src = elUrl;
          await a.play().catch(() => {});
          current = { stop() { a.pause(); } };
        }
        set({ playing: true, index: i });
      },
      pause() {
        stopSound();
        if (get().source === 'spotify' && get().playing) spotify?.pause();
        set({ playing: false });
      },
      toggle() { return get().playing ? get().pause() : get().play(); },
      step(by) {
        const s = get();
        const n = s.tracks().length;
        if (!n) return;
        set({ index: (s.index + by + n) % n });
        if (s.playing) get().play();
      },
      next() { get().step(1); },
      prev() { get().step(-1); },
      pick(index) { set({ index }); get().play(); },
      setSource(source) {
        const was = get().playing;
        get().pause();
        set({ source, index: 0 });
        if (was && source !== 'spotify') get().play();
      },

      async addSongs(files) {
        const list = [...files].filter((f) => f.type.startsWith('audio/') || /\.(mp3|m4a|aac|wav|ogg|flac|opus)$/i.test(f.name));
        const added = [];
        for (const f of list) {
          const id = `song_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
          await tx('readwrite', (st) => st.put({ id, name: titleOf(f), blob: f, type: f.type }));
          added.push({ id, name: titleOf(f) });
        }
        set({ songs: [...get().songs, ...added] });
        return added.length;
      },
      async removeSong(id) {
        await tx('readwrite', (st) => st.delete(id));
        const s = get();
        const i = s.songs.findIndex((x) => x.id === id);
        const songs = s.songs.filter((x) => x.id !== id);
        if (s.source === 'mine' && i === s.index && s.playing) { set({ songs, index: Math.min(s.index, Math.max(0, songs.length - 1)) }); if (songs.length) get().play(); else get().pause(); }
        else set({ songs, index: i < s.index ? s.index - 1 : s.index });
      },
      setSpotifyLink(spotifyLink) { set({ spotifyLink, spotifyReady: false }); },
    }),
    {
      name: 'mimo-music-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ source: s.source, index: s.index, songs: s.songs, spotifyLink: s.spotifyLink }),
    },
  ),
);

function stopSound() { current?.stop(); current = null; }

/** The Spotify dock hands over its controller (or null when it goes away). */
export function setSpotifyController(ctrl) {
  spotify = ctrl;
  useMusic.setState({ spotifyReady: !!ctrl });
}
/** Spotify's own play / pause buttons keep the record player in step. */
export function spotifyPlaying(isPlaying) {
  if (useMusic.getState().source === 'spotify' && useMusic.getState().playing !== isPlaying) useMusic.setState({ playing: isPlaying });
}
