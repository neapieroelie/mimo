// Music: choose what the record player plays (Mimo lo-fi, your own songs, or a
// Spotify playlist), and the small "now playing" pill.
import { useRef, useState } from 'react';
import { X, Play, Pause, SkipBack, SkipForward, Music, Upload, Trash2, Disc3 } from 'lucide-react';
import { useUI } from './uiStore.js';
import { useMusic, spotifyUri } from '../audio/music.js';
import { LOFI_TRACKS } from '../audio/lofi.js';

const SOURCES = [
  { id: 'mimo', label: 'Mimo lo-fi' },
  { id: 'mine', label: 'My songs' },
  { id: 'spotify', label: 'Spotify' },
];

export function MusicPanel() {
  const close = () => useUI.getState().closePanel();
  const m = useMusic();
  const [tab, setTab] = useState(m.source);
  const fileRef = useRef();
  const [link, setLink] = useState(m.spotifyLink);
  const [note, setNote] = useState(null);
  const uri = spotifyUri(link);
  const playRow = (source, i) => { if (m.source !== source) m.setSource(source); useMusic.getState().pick(i); };
  const isNow = (source, i) => m.source === source && m.index === i;
  return (
    <>
      <div className="scrim" onClick={close} />
      <aside className="sheet music-sheet" role="dialog" aria-modal="true" aria-labelledby="music-title">
        <header className="sheet-head">
          <h2 id="music-title"><Disc3 size={22} style={{ verticalAlign: -3 }} /> Music</h2>
          <button className="icon-btn ghost" onClick={close} aria-label="Close"><X size={20} /></button>
        </header>
        <div className="sheet-body stack">
          <p className="small muted" style={{ margin: 0 }}>What plays on your record player. Switch it on in your room or with the play button below. The volume slider is in the pause menu.</p>
          <div className="cat-chips" role="tablist" aria-label="Music source">
            {SOURCES.map((s) => (
              <button key={s.id} role="tab" aria-selected={tab === s.id} className={`cat-chip ${tab === s.id ? 'on' : ''}`} onClick={() => setTab(s.id)}>
                {s.label}{m.source === s.id ? ' · on' : ''}
              </button>
            ))}
          </div>

          {tab === 'mimo' && (
            <section className="stack">
              <ul className="track-list">
                {LOFI_TRACKS.map((t, i) => (
                  <li key={t.id} className={isNow('mimo', i) ? 'on' : ''}>
                    <button className="track" onClick={() => (isNow('mimo', i) && m.playing ? m.pause() : playRow('mimo', i))}>
                      {isNow('mimo', i) && m.playing ? <Pause size={16} /> : <Play size={16} />}<span className="grow">{t.name}</span><span className="xs muted">{t.bpm} bpm</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="xs muted">Little cozy tracks made in code for Mimo, so there’s nothing to download or license.</p>
            </section>
          )}

          {tab === 'mine' && (
            <section className="stack">
              <input ref={fileRef} type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac" multiple hidden
                onChange={async (e) => { const n = await m.addSongs(e.target.files); e.target.value = ''; setNote(n ? `Added ${n} song${n === 1 ? '' : 's'}` : 'Those weren’t music files I can play'); if (n && m.source !== 'mine') m.setSource('mine'); }} />
              <button className="btn" onClick={() => fileRef.current?.click()} style={{ justifySelf: 'start' }}><Upload size={16} /> Add songs from my computer</button>
              {note && <p className="xs">{note}</p>}
              {m.songs.length === 0
                ? <p className="small muted">No songs yet. Pick MP3, M4A, WAV or OGG files (songs you own or downloaded, like your own playlist).</p>
                : (
                  <ul className="track-list">
                    {m.songs.map((t, i) => (
                      <li key={t.id} className={isNow('mine', i) ? 'on' : ''}>
                        <button className="track" onClick={() => (isNow('mine', i) && m.playing ? m.pause() : playRow('mine', i))}>
                          {isNow('mine', i) && m.playing ? <Pause size={16} /> : <Play size={16} />}<span className="grow">{t.name}</span>
                        </button>
                        <button className="icon-btn ghost" onClick={() => m.removeSong(t.id)} aria-label={`Remove ${t.name}`}><Trash2 size={15} /></button>
                      </li>
                    ))}
                  </ul>
                )}
              <p className="xs muted">Your songs stay on this device only: they aren’t uploaded anywhere or added to your cloud save.</p>
            </section>
          )}

          {tab === 'spotify' && (
            <section className="stack">
              <label className="field">
                <span>Spotify playlist or album link</span>
                <input className="input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://open.spotify.com/playlist/…" />
              </label>
              {link && !uri && <p className="xs" style={{ color: '#8a4f48' }}>That doesn’t look like a Spotify link. In Spotify: your playlist → ⋯ → Share → Copy link to playlist.</p>}
              <button className="btn btn-primary" disabled={!uri} style={{ justifySelf: 'start' }}
                onClick={() => { m.setSpotifyLink(link.trim()); m.setSource('spotify'); setNote('Your playlist is on the record player (player in the bottom-left corner)'); }}>
                <Music size={16} /> Put it on the record player
              </button>
              {note && <p className="xs">{note}</p>}
              <ul className="small muted" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 4 }}>
                <li>In Spotify: open your playlist → <b>⋯</b> → <b>Share</b> → <b>Copy link to playlist</b>, and paste it here.</li>
                <li>Signed in to Spotify in this browser? You’ll hear full songs. If not, Spotify only plays 30-second previews.</li>
                <li>The record player spins while Spotify plays. Spotify’s volume is its own (use its player or your device).</li>
              </ul>
            </section>
          )}
        </div>
        <footer className="sheet-foot" style={{ justifyContent: 'space-between' }}>
          <NowPlaying inline />
        </footer>
      </aside>
    </>
  );
}

/** ♪ Sunday Tea  ⏮ ⏯ ⏭ */
export function NowPlaying({ inline = false }) {
  const m = useMusic();
  const title = m.title();
  if (!inline && (!m.playing || m.source === 'spotify')) return null; // Spotify has its own player in the corner
  return (
    <div className={`now-playing ${inline ? 'inline' : ''}`} role="group" aria-label="Music">
      <button className="np-title" onClick={() => useUI.getState().openPanel('music')} title="Choose music">
        <Disc3 size={16} className={m.playing ? 'spin' : ''} aria-hidden />
        <span>{title || 'Music'}</span>
      </button>
      {m.source !== 'spotify' && <button className="icon-btn ghost" onClick={() => m.prev()} aria-label="Previous"><SkipBack size={15} /></button>}
      <button className="icon-btn ghost" onClick={() => m.toggle()} aria-label={m.playing ? 'Pause music' : 'Play music'}>{m.playing ? <Pause size={16} /> : <Play size={16} />}</button>
      {m.source !== 'spotify' && <button className="icon-btn ghost" onClick={() => m.next()} aria-label="Next"><SkipForward size={15} /></button>}
    </div>
  );
}
