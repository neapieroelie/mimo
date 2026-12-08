// What's on TV: three little looping shows, painted on a 320 × 180 canvas.
// 0 · Capy Hills (the capybara on a walk), 1 · Cozy Kitchen, 2 · Deep Blue.

export const CHANNEL_GLOW = ['#E8DCC0', '#F2C9A8', '#9CC4D8'];
const NAMES = ['Capy Hills', 'Cozy Kitchen', 'Deep Blue'];
const W = 320;
const H = 180;

const blob = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const wrap = (v, m) => ((v % m) + m) % m;

function hills(g, t) {
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#BFD9E6'); sky.addColorStop(1, '#F6E3C7');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // sun
  g.fillStyle = 'rgba(242,217,139,0.35)'; blob(g, 250, 42, 30);
  g.fillStyle = '#F2D98B'; blob(g, 250, 42, 18);
  // clouds
  g.fillStyle = '#FFFFFF';
  [[0, 30, 0.9, 6], [140, 52, 0.6, 9], [230, 24, 1.1, 4]].forEach(([x0, y, s, v]) => {
    const x = wrap(x0 + t * v, W + 80) - 40;
    blob(g, x, y, 12 * s); blob(g, x + 14 * s, y - 5 * s, 14 * s); blob(g, x + 28 * s, y, 11 * s);
    g.fillRect(x, y, 28 * s, 11 * s);
  });
  // far + near hills (scrolling = the capybara is walking)
  const ridge = (color, base, amp, freq, speed) => {
    g.fillStyle = color;
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) g.lineTo(x, base - amp * Math.sin((x + t * speed) * freq) - amp * 0.5 * Math.sin((x + t * speed) * freq * 2.3));
    g.lineTo(W, H); g.fill();
  };
  ridge('#C7D1B8', 112, 12, 0.018, 10);
  ridge('#A9BA94', 132, 9, 0.03, 26);
  // flowers going by
  for (let i = 0; i < 9; i++) {
    const x = wrap(i * 41 - t * 26, W + 20) - 10;
    const y = 150 + (i % 3) * 8;
    g.fillStyle = ['#E39A9A', '#F2D98B', '#FFFFFF'][i % 3]; blob(g, x, y, 3);
    g.fillStyle = '#7E9468'; g.fillRect(x - 0.5, y + 3, 1.5, 6);
  }
  // the capybara
  const step = t * 7;
  const bob = Math.abs(Math.sin(step)) * 2;
  const cx = 150;
  const cy = 132 - bob;
  g.fillStyle = '#8F5F3A';
  [[-20, 0], [-10, Math.PI], [12, Math.PI], [22, 0]].forEach(([dx, ph]) => g.fillRect(cx + dx + Math.sin(step + ph) * 3, cy + 10, 6, 14 + bob));
  g.fillStyle = '#B07A4F';
  g.beginPath(); g.ellipse(cx, cy, 34, 20, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(cx + 32, cy - 8, 16, 13, 0.15, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#8F5F3A'; blob(g, cx + 26, cy - 20, 4);
  g.fillStyle = '#3A2E26'; blob(g, cx + 36, cy - 11, 2); blob(g, cx + 46, cy - 6, 2.2);
  g.fillStyle = 'rgba(227,154,154,0.6)'; blob(g, cx + 36, cy - 3, 3.5);
  // the orange on its head
  g.fillStyle = '#F08A5D'; blob(g, cx + 30, cy - 26, 6);
  g.fillStyle = '#7E9468'; g.beginPath(); g.ellipse(cx + 33, cy - 33, 4, 2, -0.5, 0, Math.PI * 2); g.fill();
}

function kitchen(g, t) {
  g.fillStyle = '#F3EEE4'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#E2D9C8'; g.lineWidth = 1;
  for (let x = 0; x < W; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 110); g.stroke(); }
  for (let y = 0; y < 110; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  // window with a plant
  g.fillStyle = '#CFE3EE'; g.fillRect(22, 16, 70, 54);
  g.strokeStyle = '#FFFDF8'; g.lineWidth = 4; g.strokeRect(22, 16, 70, 54);
  g.fillStyle = '#A9BA94'; blob(g, 210, 70, 12); blob(g, 222, 62, 10); g.fillStyle = '#D6B4B0'; g.fillRect(202, 72, 26, 18);
  // counter
  g.fillStyle = '#D2AE82'; g.fillRect(0, 110, W, 70);
  g.fillStyle = '#B8946A'; g.fillRect(0, 110, W, 6);
  // pot, lid hopping when it boils
  const boil = Math.max(0, Math.sin(t * 5)) * 3;
  g.fillStyle = '#D6B4B0';
  g.beginPath(); g.moveTo(118, 88); g.lineTo(202, 88); g.lineTo(196, 128); g.quadraticCurveTo(160, 136, 124, 128); g.closePath(); g.fill();
  g.fillRect(108, 92, 14, 6); g.fillRect(198, 92, 14, 6);
  g.fillStyle = '#C49C97'; g.fillRect(114, 80 - boil, 92, 8);
  g.fillStyle = '#75695C'; blob(g, 160, 77 - boil, 4);
  // steam
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 4; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const k = wrap(t * 0.6 + i / 3, 1);
    g.globalAlpha = 1 - k;
    g.beginPath();
    for (let j = 0; j < 8; j++) g.lineTo(140 + i * 20 + Math.sin(j * 0.9 + t * 3 + i) * 5, 70 - k * 40 - j * 5);
    g.stroke();
  }
  g.globalAlpha = 1;
  // carrot slices hopping into the pot
  for (let i = 0; i < 3; i++) {
    const k = wrap(t * 0.5 + i / 3, 1);
    const x = 250 - k * 90;
    const y = 120 - Math.sin(k * Math.PI) * 60;
    g.fillStyle = '#F08A5D'; blob(g, x, y, 6);
    g.fillStyle = '#F6B08D'; blob(g, x, y, 3);
  }
  // board + knife
  g.fillStyle = '#E4D3A5'; g.fillRect(232, 124, 70, 14);
  g.fillStyle = '#C8CDD1'; g.save(); g.translate(286, 120); g.rotate(-0.3 + Math.sin(t * 9) * 0.25); g.fillRect(-2, -18, 5, 20); g.restore();
}

function ocean(g, t) {
  const sea = g.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, '#8FBFD4'); sea.addColorStop(1, '#2F5F7A');
  g.fillStyle = sea; g.fillRect(0, 0, W, H);
  // light rays
  g.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < 4; i++) {
    const x = 40 + i * 80 + Math.sin(t * 0.5 + i) * 10;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 30, 0); g.lineTo(x + 70, H); g.lineTo(x + 20, H); g.fill();
  }
  // sand
  g.fillStyle = '#E4D3A5'; g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += 10) g.lineTo(x, 160 + Math.sin(x * 0.04) * 5);
  g.lineTo(W, H); g.fill();
  // seaweed
  g.strokeStyle = '#7E9F74'; g.lineWidth = 6; g.lineCap = 'round';
  [30, 60, 250, 290].forEach((x0, i) => {
    g.beginPath(); g.moveTo(x0, 165);
    for (let j = 1; j <= 6; j++) g.lineTo(x0 + Math.sin(t * 1.5 + j * 0.6 + i) * j * 1.6, 165 - j * 11);
    g.stroke();
  });
  // fish
  [['#F08A5D', 60, 0.9, 1], ['#F2D98B', 100, 1.3, -1], ['#E39A9A', 130, 0.7, 1]].forEach(([c, y0, sp, dir], i) => {
    const x = dir > 0 ? wrap(t * 40 * sp + i * 90, W + 60) - 30 : W + 30 - wrap(t * 40 * sp + i * 90, W + 60);
    const y = y0 + Math.sin(t * 2 + i) * 6;
    g.save(); g.translate(x, y); g.scale(dir, 1);
    g.fillStyle = c;
    g.beginPath(); g.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-10, 0); g.lineTo(-22, -8 + Math.sin(t * 12) * 2); g.lineTo(-22, 8 + Math.sin(t * 12) * 2); g.fill();
    g.fillStyle = '#3A2E26'; blob(g, 7, -2, 1.8);
    g.restore();
  });
  // bubbles
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const k = wrap(t * 0.25 + i / 8, 1);
    g.beginPath(); g.arc(40 + i * 35 + Math.sin(t * 2 + i) * 4, 165 - k * 170, 2 + (i % 3), 0, Math.PI * 2); g.stroke();
  }
}

const SHOWS = [hills, kitchen, ocean];

/** Paint one frame. `since` = seconds since the channel (or TV) came on. */
export function paintChannel(g, ch, t, since) {
  if (since < 0.35) {
    // a moment of static between channels
    for (let i = 0; i < 260; i++) {
      const v = Math.floor(Math.random() * 200 + 40);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(Math.random() * W, Math.random() * H, 12, 4);
    }
    return;
  }
  SHOWS[ch](g, t);
  // soft TV look: scanlines + vignette
  g.fillStyle = 'rgba(0,0,0,0.05)';
  for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.62);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.28)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  if (since < 2.2) {
    g.globalAlpha = Math.min(1, (2.2 - since) * 2);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(W - 128, 10, 118, 26);
    g.fillStyle = '#FFFFFF'; g.font = '600 15px Figtree, sans-serif'; g.textAlign = 'right';
    g.fillText(`${ch + 1} · ${NAMES[ch]}`, W - 16, 28);
    g.globalAlpha = 1;
  }
}
