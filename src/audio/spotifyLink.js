// Spotify share link → the URI Spotify's embed wants (kept apart so tests can use it).
/** Turn a Spotify link into the URI the embed wants (playlist, album, track, artist, episode, show). */
export function spotifyUri(link) {
  const m = String(link || '').trim().match(/(?:open\.spotify\.com\/(?:intl-[a-z]+\/)?|spotify:)(playlist|album|track|artist|episode|show)[/:]([A-Za-z0-9]+)/);
  return m ? `spotify:${m[1]}:${m[2]}` : null;
}
