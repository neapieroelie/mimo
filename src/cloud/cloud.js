// Cloud saves (Supabase). The game always saves in the browser first (the
// zustand store in localStorage); this keeps a copy in the player's row of the
// `saves` table so progress survives cleared browsers and follows an email
// sign-in to other devices.
//
// Players start as a guest (anonymous sign-in) and can add an email later.
// Without VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY the game runs browser-only.
import { createClient } from '@supabase/supabase-js';
import { create } from 'zustand';
import { useGame, SAVE_KEY } from '../game/store.js';
import { activateRoom } from '../game/logic/rooms.js';

const URL_ = import.meta.env?.VITE_SUPABASE_URL || '';
const ANON = import.meta.env?.VITE_SUPABASE_ANON_KEY || '';
const META_KEY = 'mimo-save-meta'; // { userId, updatedAt } of the last save this browser synced
const DEBOUNCE_MS = 1500;

export const cloudConfigured = Boolean(URL_ && ANON);
export const supabase = cloudConfigured
  ? createClient(URL_, ANON, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

/** What the UI shows: status 'off' | 'connecting' | 'saving' | 'saved' | 'offline' | 'error'. */
export const useCloud = create(() => ({ status: cloudConfigured ? 'connecting' : 'off', email: null, pendingEmail: null, guest: true, savedAt: null, error: null }));
const setCloud = (patch) => useCloud.setState(patch);

const readMeta = () => { try { return JSON.parse(localStorage.getItem(META_KEY) || '{}'); } catch { return {}; } };
const writeMeta = (m) => { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch { /* storage full or blocked */ } };
const localSave = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch { return null; } };

let userId = null;
let timer = null;
let applying = false;

function describe(user) {
  setCloud({ email: user?.email || null, guest: !user?.email, pendingEmail: user?.new_email || null });
}

/** Push this browser's save to the cloud now. */
async function pushNow() {
  clearTimeout(timer);
  timer = null;
  if (!supabase || !userId) return;
  // A brand-new player has nothing stored until the game state first changes:
  // setState on the persisted store writes the save to localStorage.
  if (!localSave()) useGame.setState({});
  const data = localSave();
  if (!data) return;
  const updatedAt = new Date().toISOString();
  setCloud({ status: 'saving' });
  const { error } = await supabase.from('saves').upsert({ user_id: userId, data, version: data.version ?? 0, updated_at: updatedAt });
  if (error) { setCloud({ status: navigator.onLine === false ? 'offline' : 'error', error: error.message }); return; }
  writeMeta({ userId, updatedAt });
  setCloud({ status: 'saved', savedAt: updatedAt, error: null });
}
const pushSoon = () => { clearTimeout(timer); timer = setTimeout(pushNow, DEBOUNCE_MS); };

/** Load the player's cloud save into the game (it goes through the same save upgrades). */
async function applyRemote(remote) {
  applying = true;
  localStorage.setItem(SAVE_KEY, JSON.stringify(remote.data));
  await useGame.persist.rehydrate();
  activateRoom(useGame.getState().currentRoom);
  writeMeta({ userId, updatedAt: remote.updated_at });
  applying = false;
}

/**
 * Line this browser up with the player's cloud save:
 * a newer cloud save (or another account's) replaces what's here; otherwise ours goes up.
 */
async function sync({ preferCloud = false } = {}) {
  setCloud({ status: 'connecting' });
  const { data: remote, error } = await supabase.from('saves').select('data, updated_at').eq('user_id', userId).maybeSingle();
  if (error) { setCloud({ status: 'error', error: error.message }); return; }
  const meta = readMeta();
  const otherAccount = meta.userId && meta.userId !== userId;
  if (remote && (preferCloud || otherAccount || !meta.updatedAt || remote.updated_at > meta.updatedAt)) {
    await applyRemote(remote);
    setCloud({ status: 'saved', savedAt: remote.updated_at });
  } else {
    await pushNow();
  }
}

/** Start cloud saving (call once at boot). Never throws: the game works without it. */
export async function startCloud() {
  if (!supabase) return;
  try {
    let { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      session = data.session;
    }
    userId = session.user.id;
    describe(session.user);
    await sync();

    useGame.subscribe(() => { if (!applying) pushSoon(); });
    const flush = () => { if (timer) pushNow(); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
    window.addEventListener('online', () => pushSoon());

    supabase.auth.onAuthStateChange((event, s) => {
      if (!s?.user) return;
      describe(s.user);
      // signed in to an existing account from an email link: that account's save wins
      if (s.user.id !== userId) {
        userId = s.user.id;
        sync({ preferCloud: true });
      }
    });
  } catch (e) {
    setCloud({ status: 'error', error: e.message || String(e) });
  }
}

/** The player's sign-in token, sent with AI calls so the server can count daily use. */
export async function accessToken() {
  if (!supabase) return null;
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token || null;
}

const back = () => window.location.origin + window.location.pathname;

/** Guest → keep this save under an email (sends a confirmation link). */
export async function addEmail(email) {
  const { data, error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: back() });
  if (error) throw error;
  describe(data.user);
  setCloud({ pendingEmail: email });
}

/** Load an existing account's save on this device (sends a sign-in link). */
export async function sendSignInLink(email) {
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: back(), shouldCreateUser: false } });
  if (error) throw error;
}

/** Sign out and start fresh as a new guest (this device's copy is cleared). */
export async function signOut() {
  await pushNow();
  await supabase.auth.signOut();
  localStorage.removeItem(META_KEY);
  useGame.getState().resetSave();
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) { setCloud({ status: 'error', error: error.message }); return; }
  userId = data.session.user.id;
  describe(data.session.user);
  await pushNow();
}
