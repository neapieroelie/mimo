// Transient UI state (not saved). Game state lives in src/game/store.js.
import { create } from 'zustand';
import { SHOW_START_MENU } from '../config/ui.js';

let toastId = 0;

export const useUI = create((set, get) => ({
  panel: null, // 'journal' | 'catalogue' | 'prototype' | 'help' | 'music' | null
  /** Receipt-style menus from Figma: 'start' (title), 'settings' (in-game), or null */
  menu: SHOW_START_MENU ? 'start' : null,
  menuPage: 'main', // 'main' | 'credits' | 'save'
  volume: (() => { try { return Number(localStorage.getItem('mimo-volume') ?? 70); } catch { return 70; } })(),
  catalogueTab: null, // null = your current level
  /** { mode: 'new'|'move', itemId, uid?, rot, cell, wall, result } */
  placement: null,
  selectedUid: null,
  selectedClutter: [], // clutter ids chosen for tidying
  tidyOpen: false,
  levelUps: [], // queue of level objects to celebrate
  toasts: [],
  aiStatus: { live: false, model: null, checked: false },
  /** 'room' = the diorama camera; 'eyes' = first person through the character */
  view: 'room',
  /** fade-to-cream while walking through a door */
  fade: false,
  /** Journal draft survives closing the sheet */
  journal: { view: 'contents' },

  openMenu: (menu) => set({ menu, menuPage: 'main', panel: null, selectedUid: null, tidyOpen: false }),
  closeMenu: () => set({ menu: null, menuPage: 'main' }),
  setMenuPage: (menuPage) => set({ menuPage }),
  setVolume: (volume) => { try { localStorage.setItem('mimo-volume', String(volume)); } catch { /* ignore */ } set({ volume }); },

  openPanel: (panel) => set({ panel, selectedUid: null, tidyOpen: false, selectedClutter: [] }),
  closePanel: () => set({ panel: null }),
  setCatalogueTab: (catalogueTab) => set({ catalogueTab }),

  startPlacement: (p) => set({ placement: { deg: 0, userDeg: 0, pos: null, wall: null, along: null, ...p }, panel: null, selectedUid: null, tidyOpen: false }),
  updatePlacement: (patch) => set((s) => ({ placement: s.placement ? { ...s.placement, ...patch } : null })),
  endPlacement: () => set({ placement: null }),

  select: (selectedUid) => set({ selectedUid, tidyOpen: false, selectedClutter: [] }),

  /** "Your Room is Dirty!": clean the room with your current level's XP. Clicking mess opens it too. */
  dirtyOpen: false,
  openDirty: () => set({ dirtyOpen: true, selectedUid: null, panel: null }),
  closeDirty: () => set({ dirtyOpen: false }),
  toggleClutter: () => set({ dirtyOpen: true, selectedUid: null }),
  openTidy: () => set({ dirtyOpen: true, selectedUid: null, panel: null }),
  closeTidy: () => set({ dirtyOpen: false }),
  /** Open the journal on a page: 'home' = scan / upload a receipt, 'contents' = the journal's first page. */
  openJournalAt: (view) => set((s) => {
    const inProgress = s.journal.receipt && !s.journal.result;
    const v = view === 'home' && inProgress ? (s.journal.flowView || s.journal.view) : view;
    return { panel: 'journal', selectedUid: null, journal: view === 'home' && s.journal.result ? { view: 'home' } : { ...s.journal, view: v } };
  }),

  queueLevelUps: (levels) => set((s) => ({ levelUps: [...s.levelUps, ...levels] })),
  shiftLevelUp: () => set((s) => ({ levelUps: s.levelUps.slice(1) })),

  toast: (text, ms = 2600) => {
    const id = ++toastId;
    set((s) => ({ toasts: [...s.toasts, { id, text }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), ms);
  },

  setFade: (fade) => set({ fade }),
  enterEyes: () => {
    const s = get();
    if (s.view === 'eyes' || s.menu || s.panel || s.placement || s.levelUps.length) return;
    set({ view: 'eyes', selectedUid: null, tidyOpen: false, selectedClutter: [] });
    // Real browser fullscreen where allowed (blocked in some embeds: the view still fills the page)
    try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {}); } catch { /* ignore */ }
  },
  exitEyes: () => {
    if (get().view !== 'eyes') return;
    set({ view: 'room' });
    try { if (document.fullscreenElement) document.exitFullscreen?.()?.catch(() => {}); } catch { /* ignore */ }
  },

  setJournal: (patch) => set((s) => ({ journal: { ...s.journal, ...patch } })),
  /** Clear the receipt in progress and go to a journal page ('contents' = the start). */
  resetJournal: (view = 'contents') => set({ journal: { view } }),
  setAIStatus: (aiStatus) => set({ aiStatus: { ...aiStatus, checked: true } }),
}));
