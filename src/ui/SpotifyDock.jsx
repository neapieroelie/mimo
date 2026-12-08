// A small Spotify player in the corner when the record player's source is
// Spotify. Spotify plays full songs if you're signed in to Spotify in this
// browser (30-second previews otherwise). It talks to the record player so the
// record spins while Spotify plays.
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useMusic, spotifyUri, setSpotifyController, spotifyPlaying } from '../audio/music.js';

let apiPromise = null;
function spotifyApi() {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    window.onSpotifyIframeApiReady = (api) => resolve(api);
    const s = document.createElement('script');
    s.src = 'https://open.spotify.com/embed/iframe-api/v1';
    s.async = true;
    s.onerror = () => { apiPromise = null; reject(new Error('Spotify didn’t load')); };
    document.body.appendChild(s);
  });
  return apiPromise;
}

export default function SpotifyDock() {
  const source = useMusic((s) => s.source);
  const link = useMusic((s) => s.spotifyLink);
  const uri = spotifyUri(link);
  const host = useRef(null);
  const show = source === 'spotify' && uri;

  useEffect(() => {
    if (!show || !host.current) return undefined;
    let ctrl = null;
    let alive = true;
    const el = document.createElement('div');
    host.current.appendChild(el);
    spotifyApi().then((api) => {
      if (!alive) return;
      api.createController(el, { uri, width: '100%', height: 80 }, (c) => {
        ctrl = c;
        c.addListener('playback_update', (e) => spotifyPlaying(!e.data.isPaused));
        setSpotifyController(c);
      });
    }).catch(() => setSpotifyController(null));
    return () => {
      alive = false;
      setSpotifyController(null);
      try { ctrl?.destroy(); } catch { /* gone */ }
      if (host.current) host.current.innerHTML = '';
    };
  }, [show, uri]);

  if (!show) return null;
  return (
    <aside className="spotify-dock" aria-label="Spotify player">
      <div className="spotify-head">
        <span className="xs">On the record player · Spotify</span>
        <button className="icon-btn ghost" onClick={() => useMusic.getState().setSource('mimo')} aria-label="Stop using Spotify" title="Back to Mimo lo-fi"><X size={14} /></button>
      </div>
      <div ref={host} />
    </aside>
  );
}
