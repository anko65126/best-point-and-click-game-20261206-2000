// The Last Lighthouse Key - a one-room point-and-click adventure.
// Click (or Tab + Enter) the telescope, the drawer and the lamp.
// Find the brass key, open the drawer, take the oil, light the lamp.

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const W = 1280;
const H = 720;

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
let rngState = (parseInt(params.get('seed') || '7', 10) >>> 0) || 7;
function rand() {
  rngState = (rngState * 1664525 + 1013904223) >>> 0;
  return rngState / 4294967296;
}

const HOTSPOTS = [
  { id: 'telescope', label: 'Brass telescope', x: 150, y: 340, w: 200, h: 140, walkX: 300 },
  { id: 'drawer', label: 'Locked drawer', x: 930, y: 400, w: 250, h: 170, walkX: 930 },
  { id: 'lamp', label: 'The lamp', x: 560, y: 290, w: 170, h: 200, walkX: 640 },
  { id: 'window', label: 'Storm window', x: 450, y: 70, w: 380, h: 250, walkX: 640 },
];

const state = {
  started: shotMode !== 'start',
  hasKey: false,
  drawerOpen: false,
  hasOil: false,
  lampLit: false,
  won: false,
  selected: null,
  focus: 2,
  hover: -1,
  keeperX: 640,
  targetX: 640,
  pending: null,
  talkStep: 0,
  dialogue: 'The storm took the light at dusk. Somewhere in this room is the way to bring it back.',
};

if (shotMode === 'play') {
  state.hasKey = true;
  state.drawerOpen = true;
  state.hasOil = true;
  state.selected = 'oil';
  state.keeperX = 760;
  state.targetX = 760;
  state.dialogue = 'The oil can is heavier than it looks. The lamp has waited 412 nights for exactly this.';
}
if (shotMode === 'end') {
  state.hasKey = true;
  state.drawerOpen = true;
  state.hasOil = true;
  state.lampLit = true;
  state.won = true;
  state.dialogue = 'The light turns again. Somewhere below, a ship changes its mind.';
}

function say(line) {
  state.dialogue = line;
  statusEl.textContent = line;
}

function resetGame() {
  state.started = true;
  state.hasKey = false;
  state.drawerOpen = false;
  state.hasOil = false;
  state.lampLit = false;
  state.won = false;
  state.selected = null;
  state.pending = null;
  state.keeperX = 640;
  state.targetX = 640;
  say('The storm took the light at dusk. Somewhere in this room is the way to bring it back.');
}

function interact(id) {
  if (id === 'telescope') {
    if (!state.hasKey) {
      state.hasKey = true;
      state.selected = 'key';
      say('The chart says the storm turns at midnight. Taped under the telescope case: one brass key, still warm from nobody.');
    } else {
      say('Through the glass: whitecaps, one patient ship, and weather with a grudge.');
    }
  } else if (id === 'drawer') {
    if (!state.hasKey) {
      say('Locked. The keyhole is polished bright by a hundred hopeful tries, none of them mine.');
    } else if (!state.drawerOpen) {
      state.drawerOpen = true;
      state.hasOil = true;
      state.selected = 'oil';
      say('The key turns like it was oiled yesterday. Inside: one full oil can and a note that just says "again".');
    } else {
      say('Empty now, except for the smell of oil and a pencil stub with seniority.');
    }
  } else if (id === 'lamp') {
    if (state.lampLit) {
      say('It hums the way it always hums when it is winning.');
    } else if (!state.hasOil) {
      say('Dry as a sermon. 412 nights lit without a complaint, and tonight it chooses thirst.');
    } else {
      state.lampLit = true;
      state.won = true;
      say('The light turns again. Somewhere below, a ship changes its mind.');
    }
  } else if (id === 'window') {
    say(state.lampLit
      ? 'The beam sweeps the water and the ship answers with its horn, twice, like applause.'
      : 'Rain sideways, sea upright. The ship out there is holding its breath with us.');
  }
}

const TALK_LINES = [
  'I have kept this light for eleven years. The storm has kept me for one evening. We are even.',
  'Note to self: hide the spare key somewhere less poetic next time.',
  'If the lamp stays dark, the report writes itself. I would rather write it.',
];

function activate(index) {
  const spot = HOTSPOTS[index];
  state.focus = index;
  state.targetX = spot.walkX;
  state.pending = spot.id;
}

function pointerPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

function hotspotAt(x, y) {
  for (let i = HOTSPOTS.length - 1; i >= 0; i--) {
    const s = HOTSPOTS[i];
    if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return i;
  }
  return -1;
}

canvas.addEventListener('pointermove', (event) => {
  const p = pointerPos(event);
  state.hover = hotspotAt(p.x, p.y);
  canvas.style.cursor = state.hover >= 0 ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  const p = pointerPos(event);
  if (!state.started) {
    state.started = true;
    say(state.dialogue);
    return;
  }
  // Inventory strip: two slots at the bottom left.
  if (p.y >= 660 && p.y <= 712) {
    if (p.x >= 24 && p.x <= 116 && state.hasKey) { state.selected = 'key'; say('Brass key. Teeth like a tiny skyline.'); return; }
    if (p.x >= 128 && p.x <= 220 && state.hasOil) { state.selected = 'oil'; say('Oil can. Full, heavy, and faintly smug about it.'); return; }
  }
  // Clicking the keeper herself: a line of dialogue.
  if (Math.abs(p.x - state.keeperX) < 42 && p.y >= 440 && p.y <= 600) {
    say(TALK_LINES[state.talkStep % TALK_LINES.length]);
    state.talkStep++;
    return;
  }
  const index = hotspotAt(p.x, p.y);
  if (index >= 0) activate(index);
  else state.targetX = Math.max(160, Math.min(1120, p.x));
});

window.addEventListener('keydown', (event) => {
  if (!state.started) {
    if (event.key === 'Enter' || event.key === ' ') { state.started = true; event.preventDefault(); }
    return;
  }
  if (event.key === 'Tab') {
    event.preventDefault();
    const step = event.shiftKey ? -1 : 1;
    state.focus = (state.focus + step + HOTSPOTS.length) % HOTSPOTS.length;
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    activate(state.focus);
  } else if (event.key === 'ArrowLeft') {
    state.targetX = Math.max(160, state.targetX - 150);
  } else if (event.key === 'ArrowRight') {
    state.targetX = Math.min(1120, state.targetX + 150);
  } else if (event.key === '1' && state.hasKey) {
    state.selected = 'key';
  } else if (event.key === '2' && state.hasOil) {
    state.selected = 'oil';
  } else if (event.key === 'r' || event.key === 'R') {
    resetGame();
  }
});

// ---------- painting helpers ----------

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function ellipse(x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function paintSkyWindow(now) {
  // Arched window: dusk gradient, storm clouds, sea, one patient ship.
  const grad = ctx.createLinearGradient(0, 60, 0, 330);
  grad.addColorStop(0, '#2b3a63');
  grad.addColorStop(0.55, '#7a5a7e');
  grad.addColorStop(0.8, '#d98a5f');
  grad.addColorStop(1, '#3d4a6b');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(460, 330);
  ctx.lineTo(460, 150);
  ctx.quadraticCurveTo(640, 40, 820, 150);
  ctx.lineTo(820, 330);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(450, 50, 380, 290);
  // clouds
  ctx.fillStyle = 'rgba(24,30,52,0.85)';
  for (let i = 0; i < 5; i++) {
    const cx = 480 + i * 80 + Math.sin(now / 2400 + i) * 8;
    ellipse(cx, 105 + (i % 2) * 26, 70, 20, 'rgba(24,30,52,0.85)');
  }
  // sea
  ctx.fillStyle = '#24365c';
  ctx.fillRect(450, 262, 380, 78);
  ctx.strokeStyle = 'rgba(220,230,250,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const wy = 272 + i * 11;
    ctx.beginPath();
    for (let x = 455; x <= 825; x += 18) {
      const yy = wy + Math.sin(x / 26 + now / 320 + i) * 2.4;
      if (x === 455) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // ship
  const shipX = state.lampLit ? 700 : 668;
  ctx.fillStyle = '#141b2e';
  ctx.beginPath();
  ctx.moveTo(shipX - 34, 262);
  ctx.lineTo(shipX + 34, 262);
  ctx.lineTo(shipX + 22, 250);
  ctx.lineTo(shipX - 22, 250);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(shipX - 3, 228, 6, 24);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(shipX - 2, 224, 4, 4);
  // rain streaks
  ctx.strokeStyle = 'rgba(200,215,245,0.35)';
  ctx.lineWidth = 1.4;
  rngState = 99;
  for (let i = 0; i < 46; i++) {
    const rx = 460 + rand() * 360;
    const ry = 70 + ((rand() * 260 + now / 9) % 260);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 4, ry + 12);
    ctx.stroke();
  }
  ctx.restore();
  // frame + mullions
  ctx.strokeStyle = '#4a3423';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(460, 330);
  ctx.lineTo(460, 150);
  ctx.quadraticCurveTo(640, 40, 820, 150);
  ctx.lineTo(820, 330);
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(640, 78);
  ctx.lineTo(640, 330);
  ctx.moveTo(460, 215);
  ctx.lineTo(820, 215);
  ctx.stroke();
}

function paintRoom(now) {
  const wall = ctx.createLinearGradient(0, 0, 0, 600);
  wall.addColorStop(0, '#31405e');
  wall.addColorStop(1, '#1d2740');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, 600);
  // stone courses
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 2;
  for (let y = 60; y < 600; y += 56) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  paintSkyWindow(now);
  // floor
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(0, 560, W, 90);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  for (let x = 40; x < W; x += 110) {
    ctx.beginPath(); ctx.moveTo(x, 560); ctx.lineTo(x - 18, 650); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,190,110,0.10)';
  ctx.fillRect(0, 560, W, 10);
  // rug
  ellipse(640, 612, 270, 26, '#6e3548');
  ellipse(640, 612, 215, 19, '#7d4156');
}

function paintDesk() {
  // desk
  ctx.fillStyle = '#6b4a2f';
  rr(90, 470, 300, 22, 5); ctx.fill();
  ctx.fillStyle = '#54391f';
  ctx.fillRect(112, 492, 18, 78);
  ctx.fillRect(350, 492, 18, 78);
  // papers + mug
  ctx.fillStyle = '#e8dfc8';
  ctx.save();
  ctx.translate(300, 462); ctx.rotate(-0.06); ctx.fillRect(-34, -8, 68, 16); ctx.restore();
  ctx.fillStyle = '#b5524a';
  rr(128, 448, 26, 22, 4); ctx.fill();
  // telescope on a tripod, angled at the window
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(215, 430); ctx.lineTo(180, 478);
  ctx.moveTo(215, 430); ctx.lineTo(252, 478);
  ctx.moveTo(215, 430); ctx.lineTo(215, 478);
  ctx.stroke();
  ctx.save();
  ctx.translate(215, 425);
  ctx.rotate(-0.42);
  const tube = ctx.createLinearGradient(0, -14, 0, 14);
  tube.addColorStop(0, '#d9a75a');
  tube.addColorStop(0.5, '#a97838');
  tube.addColorStop(1, '#7c5527');
  ctx.fillStyle = tube;
  rr(-95, -13, 190, 26, 12); ctx.fill();
  ctx.fillStyle = '#5d3f1c';
  rr(78, -16, 22, 32, 6); ctx.fill();
  rr(-112, -9, 20, 18, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.75)';
  ctx.fillRect(-80, -9, 120, 5);
  ctx.restore();
  if (!state.hasKey) {
    // glint of the hidden key under the case
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(282, 474, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintDrawer() {
  ctx.fillStyle = '#5d4128';
  rr(930, 410, 250, 160, 8); ctx.fill();
  ctx.fillStyle = '#6e4e30';
  rr(946, 426, 218, 58, 6); ctx.fill();
  rr(946, 494, 218, 58, 6); ctx.fill();
  // handles
  ctx.strokeStyle = '#c9a35c';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(1055, 455, 13, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.arc(1055, 523, 13, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  if (state.drawerOpen) {
    ctx.fillStyle = '#3c2a18';
    rr(946, 426, 218, 58, 6); ctx.fill();
    ctx.fillStyle = '#8a6136';
    rr(958, 470, 194, 16, 4); ctx.fill();
  } else {
    // keyhole plate
    ctx.fillStyle = '#c9a35c';
    rr(1046, 438, 18, 26, 4); ctx.fill();
    ctx.fillStyle = '#241a10';
    ctx.beginPath(); ctx.arc(1055, 447, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(1053, 447, 4, 9);
  }
  // candle + logbook on top
  ctx.fillStyle = '#e8dfc8';
  rr(980, 388, 10, 22, 3); ctx.fill();
  ellipse(985, 384, 5, 8, '#ffca6a');
  ctx.fillStyle = '#7d3548';
  rr(1070, 392, 74, 16, 3); ctx.fill();
}

function paintLamp(now) {
  const cx = 640;
  // pedestal
  ctx.fillStyle = '#3a4356';
  ctx.beginPath();
  ctx.moveTo(cx - 58, 560);
  ctx.lineTo(cx - 34, 470);
  ctx.lineTo(cx + 34, 470);
  ctx.lineTo(cx + 58, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a5670';
  rr(cx - 70, 552, 140, 14, 5); ctx.fill();
  // lens housing
  ctx.fillStyle = '#232b3d';
  rr(cx - 62, 330, 124, 140, 14); ctx.fill();
  ctx.strokeStyle = '#c9a35c';
  ctx.lineWidth = 4;
  rr(cx - 62, 330, 124, 140, 14); ctx.stroke();
  // Fresnel lens
  const lens = ctx.createRadialGradient(cx, 400, 8, cx, 400, 62);
  if (state.lampLit) {
    lens.addColorStop(0, '#fff6d8');
    lens.addColorStop(0.45, '#ffd98a');
    lens.addColorStop(1, '#c47f35');
  } else {
    lens.addColorStop(0, '#5a6a86');
    lens.addColorStop(1, '#2c3750');
  }
  ellipse(cx, 400, 48, 58, lens);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (const r of [16, 30, 44]) {
    ctx.beginPath(); ctx.ellipse(cx, 400, r * 0.82, r, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // cap
  ctx.fillStyle = '#2e3850';
  ctx.beginPath();
  ctx.moveTo(cx - 72, 332);
  ctx.lineTo(cx, 292);
  ctx.lineTo(cx + 72, 332);
  ctx.closePath();
  ctx.fill();
  if (state.lampLit) {
    // rotating beams
    const angle = now / 2600;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const flip of [0, Math.PI]) {
      const a = angle + flip;
      const grad = ctx.createLinearGradient(cx, 400, cx + Math.cos(a) * 620, 400 + Math.sin(a) * 180);
      grad.addColorStop(0, 'rgba(255,220,140,0.5)');
      grad.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, 400);
      ctx.lineTo(cx + Math.cos(a - 0.09) * 620, 400 + Math.sin(a - 0.09) * 190);
      ctx.lineTo(cx + Math.cos(a + 0.09) * 620, 400 + Math.sin(a + 0.09) * 190);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ellipse(cx, 400, 90, 90, 'rgba(255,215,130,0.16)');
  }
}

function paintKeeper(now) {
  const x = state.keeperX;
  const walking = Math.abs(state.targetX - x) > 4;
  const bob = walking ? Math.sin(now / 90) * 3 : Math.sin(now / 700) * 1.2;
  const groundY = 600;
  // shadow
  ellipse(x, groundY + 6, 40, 8, 'rgba(0,0,0,0.35)');
  // coat
  ctx.fillStyle = '#8a3b34';
  ctx.beginPath();
  ctx.moveTo(x - 24, groundY);
  ctx.lineTo(x - 17, groundY - 78 + bob);
  ctx.quadraticCurveTo(x, groundY - 92 + bob, x + 17, groundY - 78 + bob);
  ctx.lineTo(x + 24, groundY);
  ctx.closePath();
  ctx.fill();
  // scarf
  ctx.fillStyle = '#d9a75a';
  rr(x - 15, groundY - 96 + bob, 30, 11, 5); ctx.fill();
  // head + hat
  ellipse(x, groundY - 112 + bob, 15, 17, '#e8b48f');
  ctx.fillStyle = '#31405e';
  rr(x - 21, groundY - 130 + bob, 42, 9, 4); ctx.fill();
  rr(x - 13, groundY - 146 + bob, 26, 18, 6); ctx.fill();
  // hair
  ctx.fillStyle = '#4a2e1e';
  ctx.beginPath();
  ctx.ellipse(x - 13, groundY - 104 + bob, 6, 14, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // lantern in hand
  const lx = x + 30;
  const ly = groundY - 62 + bob;
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 16, groundY - 74 + bob); ctx.lineTo(lx, ly - 12); ctx.stroke();
  ctx.fillStyle = '#2e2a26';
  rr(lx - 9, ly - 12, 18, 24, 3); ctx.fill();
  ellipse(lx, ly, 6, 8, state.lampLit ? '#ffe9b0' : '#ffca6a');
  ellipse(lx, ly, 26, 26, 'rgba(255,190,100,0.14)');
}

function paintHotspotHints(now) {
  HOTSPOTS.forEach((spot, i) => {
    const active = i === state.hover || i === state.focus;
    const pulse = 0.55 + Math.sin(now / 420 + i * 1.7) * 0.3;
    ctx.fillStyle = `rgba(255,217,138,${active ? 0.95 : pulse})`;
    ctx.beginPath();
    ctx.arc(spot.x + spot.w / 2, spot.y + 14, active ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = 'rgba(255,217,138,0.9)';
      ctx.lineWidth = 2.5;
      rr(spot.x, spot.y, spot.w, spot.h, 12);
      ctx.stroke();
      ctx.font = '600 19px Georgia, serif';
      // With an item in hand, the label says what using it here would mean.
      let label = spot.label;
      if (state.selected === 'key' && spot.id === 'drawer' && !state.drawerOpen) label = 'Unlock drawer';
      if (state.selected === 'oil' && spot.id === 'lamp' && !state.lampLit) label = 'Fill the lamp';
      const tw = ctx.measureText(label).width + 22;
      const lx = Math.max(10, Math.min(W - tw - 10, spot.x + spot.w / 2 - tw / 2));
      ctx.fillStyle = 'rgba(13,18,32,0.92)';
      rr(lx, spot.y - 34, tw, 28, 8); ctx.fill();
      ctx.fillStyle = '#ffe9b0';
      ctx.textAlign = 'center';
      ctx.fillText(label, lx + tw / 2, spot.y - 14);
    }
  });
}

function drawKeyIcon(cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#e3b45e';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(-14, 0, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(24, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(16, 9); ctx.moveTo(24, 0); ctx.lineTo(24, 12); ctx.stroke();
  ctx.restore();
}

function drawOilIcon(cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#7d8aa0';
  rr(-16, -8, 32, 26, 5); ctx.fill();
  ctx.fillStyle = '#5a6a82';
  ctx.beginPath();
  ctx.moveTo(2, -8); ctx.lineTo(20, -22); ctx.lineTo(24, -18); ctx.lineTo(10, -8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#93a5bd';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-8, -12, 7, Math.PI, 0); ctx.stroke();
  ctx.restore();
}

function paintHud() {
  // dialogue band
  ctx.fillStyle = 'rgba(10,14,26,0.88)';
  ctx.fillRect(0, 606, W, 52);
  ctx.fillStyle = '#f2e7cd';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.dialogue, 28, 639, W - 56);
  // inventory strip
  ctx.fillStyle = '#131a2c';
  ctx.fillRect(0, 658, W, 62);
  ctx.fillStyle = '#8fa3c4';
  ctx.font = '600 13px Georgia, serif';
  ctx.fillText('INVENTORY', 24, 676);
  const slots = [
    { id: 'key', owned: state.hasKey, x: 24, draw: drawKeyIcon },
    { id: 'oil', owned: state.hasOil, x: 128, draw: drawOilIcon },
  ];
  for (const slot of slots) {
    ctx.fillStyle = state.selected === slot.id ? '#2c3a5c' : '#1b243c';
    rr(slot.x, 680, 92, 32, 7); ctx.fill();
    ctx.strokeStyle = state.selected === slot.id ? '#ffd98a' : '#3a4a6e';
    ctx.lineWidth = 2;
    rr(slot.x, 680, 92, 32, 7); ctx.stroke();
    if (slot.owned) slot.draw(slot.x + 46, 698, 0.72);
    else {
      ctx.fillStyle = '#54658a';
      ctx.font = '15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('-', slot.x + 46, 701);
      ctx.textAlign = 'left';
    }
  }
  ctx.fillStyle = '#8fa3c4';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Click a hotspot, or Tab + Enter. Arrows walk. 1 / 2 pick an item. R restarts.', 250, 701);
  if (state.won) {
    ctx.fillStyle = 'rgba(255,217,138,0.95)';
    ctx.font = '700 17px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('THE LIGHT TURNS AGAIN', W - 24, 701);
    ctx.textAlign = 'left';
  }
}

function paintTitle() {
  ctx.fillStyle = 'rgba(8,11,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '700 58px Georgia, serif';
  ctx.fillText('The Last Lighthouse Key', W / 2, 250);
  ctx.fillStyle = '#d8e2f2';
  ctx.font = 'italic 23px Georgia, serif';
  ctx.fillText('A one-room point-and-click in a storm', W / 2, 296);
  ctx.font = '19px Georgia, serif';
  ctx.fillText('Find the key. Open the drawer. Light the lamp.', W / 2, 348);
  ctx.fillStyle = '#ffd98a';
  ctx.font = '600 21px Georgia, serif';
  ctx.fillText('Click, or press Enter, to begin', W / 2, 420);
  ctx.fillStyle = '#8fa3c4';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Mouse: click hotspots and inventory. Keyboard: Tab, Enter, arrows, 1, 2, R.', W / 2, 456);
  ctx.textAlign = 'left';
}

function paintGrain() {
  rngState = 4242;
  ctx.fillStyle = 'rgba(255,255,255,0.028)';
  for (let i = 0; i < 260; i++) {
    ctx.fillRect(rand() * W, rand() * 606, 2, 2);
  }
  const vig = ctx.createRadialGradient(W / 2, 320, 320, W / 2, 320, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, 606);
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const dx = state.targetX - state.keeperX;
  if (Math.abs(dx) > 3) {
    state.keeperX += Math.sign(dx) * Math.min(Math.abs(dx), 280 * dt);
  } else if (state.pending) {
    const id = state.pending;
    state.pending = null;
    interact(id);
  }
  paintRoom(now);
  paintDesk();
  paintDrawer();
  paintLamp(now);
  paintKeeper(now);
  if (state.started) paintHotspotHints(now);
  paintGrain();
  paintHud();
  if (!state.started) paintTitle();
  requestAnimationFrame(frame);
}

say(state.dialogue);
requestAnimationFrame(frame);
