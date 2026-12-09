import { useEffect, useState } from 'react';
import { HelpPanel } from './ui/Help.jsx';
import { MusicPanel, NowPlaying } from './ui/MusicPanel.jsx';
import SpotifyDock from './ui/SpotifyDock.jsx';
import { useProgress } from '@react-three/drei';
import RoomScene from './scene/RoomScene.jsx';
import HUD from './ui/HUD.jsx';
import Journal from './ui/journal/Journal.jsx';
import Catalogue from './ui/Catalogue.jsx';
import { LevelUp, Toasts, PrototypePanel, RoomFade } from './ui/Overlays.jsx';
import Menus from './ui/Menus.jsx';
import { MoveInIntro, MoveInChip, SortCard, MoveInSummary } from './ui/MoveIn.jsx';
import { TemptationDirector, Temptation, JarHud } from './ui/Temptations.jsx';
import { ToDo } from './ui/ToDo.jsx';
import { useUI } from './ui/uiStore.js';
import { useGame } from './game/store.js';
import { Logo } from './ui/brand/Brand.jsx';
import { getAIStatus } from './ai/client.js';
import { levelForPoints, levelsGained } from './game/logic/progression.js';
import { LEVELS } from './config/progression.js';

export default function App() {
  const panel = useUI((s) => s.panel);

  useEffect(() => { getAIStatus().then((s) => useUI.getState().setAIStatus(s)); }, []);

  // Celebrate levels reached outside the journal flow (e.g. testing tools)
  const lifetime = useGame((s) => s.lifetimePoints);
  const lastSeen = useGame((s) => s.lastSeenLevel);
  useEffect(() => {
    const lvl = levelForPoints(lifetime);
    const queued = useUI.getState().levelUps;
    if (lvl > lastSeen && queued.length === 0) {
      useUI.getState().queueLevelUps(levelsGained(LEVELS.find((l) => l.level === lastSeen)?.threshold ?? 0, lifetime));
    }
  }, [lifetime, lastSeen]);

  // Esc closes panels
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && useUI.getState().panel) useUI.getState().closePanel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="app">
      <div className={`canvas-wrap ${panel ? 'dimmed' : ''}`}><RoomScene /></div>
      <RoomFade />
      <HUD />
      {panel === 'journal' && <Journal />}
      {panel === 'catalogue' && <Catalogue />}
      {panel === 'prototype' && <PrototypePanel />}
      {panel === 'help' && <HelpPanel />}
      {panel === 'music' && <MusicPanel />}
      {!panel && <NowPlaying />}
      <SpotifyDock />
      {!panel && <JarHud />}
      <ToDo />
      <MoveInChip />
      <SortCard />
      <Temptation />
      <TemptationDirector />
      <Menus />
      <MoveInIntro />
      <MoveInSummary />
      <LevelUp />
      <Toasts />
      <Boot />
    </div>
  );
}

function Boot() {
  const { active, progress } = useProgress();
  const [done, setDone] = useState(false);
  useEffect(() => { if (!active && progress === 100) { const t = setTimeout(() => setDone(true), 250); return () => clearTimeout(t); } }, [active, progress]);
  const [gone, setGone] = useState(false);
  useEffect(() => { if (done) { const t = setTimeout(() => setGone(true), 600); return () => clearTimeout(t); } }, [done]);
  if (gone) return null;
  return (
    <div className={`boot ${done ? 'done' : ''}`} aria-live="polite">
      <div style={{ textAlign: 'center', display: 'grid', gap: 16, justifyItems: 'center' }}>
        <Logo height={130} />
        <div className="progress" style={{ width: 200 }}><span style={{ width: `${progress}%` }} /></div>
        <p className="small muted">Getting your room ready…</p>
      </div>
    </div>
  );
}

