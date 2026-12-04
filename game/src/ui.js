// Game actions and the discovery log: scanning, landing to claim a find,
// relighting a beacon with a full lamp-drive charge, docking for upgrades,
// warping to the next system, and rescue when stranded. Each action writes
// to the log, so the player always sees what was found and what it paid.

import { FIND_TYPES } from './world.js';
import { playBeacon, playChime, playClick, playScan, playThud, playWarp } from './audio.js';

export const UPGRADE_COST = (level) => 80 + level * 90;
export const MAX_UPGRADE = 3;

export function addLog(state, text, good = true) {
  state.log.push({ text, good });
  if (state.log.length > 40) state.log.shift();
}

export function burst(state, x, y, color, n = 26) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 160;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.7 + Math.random() * 0.6, max: 1.3,
      size: 2 + Math.random() * 3, color,
    });
  }
}

export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

export function setToast(state, text) {
  state.toast = text;
  state.toastTime = 3;
}

/** The nearest thing worth acting on, and what E would do there. */
export function contextAction(state) {
  const ship = state.ship;
  const system = state.system;
  const scanRange = 150 + 150 * state.upgrades.scanner;
  let best = null;
  let bestDist = scanRange;
  for (const w of system.worlds) {
    const d = Math.hypot(w.x - ship.x, w.y - ship.y) - w.radius;
    if (d < bestDist) { bestDist = d; best = { kind: 'world', ref: w, dist: d }; }
  }
  // A dark beacon close by wins over a world in scan range: relighting is the point.
  for (const b of system.beacons) {
    const d = Math.hypot(b.x - ship.x, b.y - ship.y);
    if (!b.lit && d < 120) return { kind: 'beacon', ref: b, dist: d };
  }
  if (best) return best;
  // Docking: near Haven Station.
  const sd = Math.hypot(700 - ship.x, -520 - ship.y);
  if (sd < 90) return { kind: 'station', ref: null, dist: sd };
  // Warp: gate open and close.
  if (system.beacons.every((b) => b.lit)) {
    const gd = Math.hypot(-640 - ship.x, 480 - ship.y);
    if (gd < 80) return { kind: 'gate', ref: null, dist: gd };
  }
  return null;
}

/** Prompt line for the bottom of the screen, from the nearest action. */
export function promptFor(state) {
  if (state.screen !== 'play') return '';
  const ship = state.ship;
  const speed = Math.hypot(ship.vx, ship.vy);
  const act = contextAction(state);
  if (!act) {
    if (ship.fuel <= 0) return 'Out of fuel — press R for a rescue tug (50 cr)';
    if (ship.charge < 100) return 'Slingshot the star inside the charge ring to fill your lamp-drive';
    return 'Click a world to fly there — or thrust with WASD';
  }
  if (act.kind === 'world') {
    const w = act.ref;
    if (!w.scanned) return `E — SCAN ${w.name}  (${Math.round(act.dist)} away)`;
    if (!w.claimed) {
      return speed < 120
        ? `E — LAND on ${w.name} and claim: ${FIND_TYPES[w.find].label}`
        : `Slow down to land on ${w.name} — speed ${Math.round(speed)} (need under 120)`;
    }
    return `${w.name} claimed ✓ — find the next world`;
  }
  if (act.kind === 'beacon') {
    const b = act.ref;
    return ship.charge >= 100
      ? `E — RELIGHT ${b.name} (lamp-drive charged!)`
      : `Relight ${b.name} needs a full lamp-drive — charge ${Math.round(ship.charge)}%`;
  }
  if (act.kind === 'station') return 'B — DOCK at Haven Station (upgrades)';
  if (act.kind === 'gate') return 'Fly into the warp gate — or press W';
  return '';
}

/** The E key: scan, land and claim, or relight — whichever the context offers. */
export function doAction(state) {
  const ship = state.ship;
  const act = contextAction(state);
  if (!act) return;
  if (act.kind === 'world') {
    const w = act.ref;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (!w.scanned) {
      w.scanned = true;
      playScan();
      addLog(state, `Scanned ${w.name}: ${FIND_TYPES[w.find].label} — ${w.blurb}`);
      setToast(state, `${w.name}: ${FIND_TYPES[w.find].label} found — land to claim it`);
      burst(state, w.x, w.y, '#7fd4ff', 18);
      return;
    }
    if (!w.claimed && speed < 120) {
      claimFind(state, w);
      return;
    }
    if (!w.claimed) {
      setToast(state, `Too fast to land on ${w.name} — slow below 120`);
      playThud();
    }
    return;
  }
  if (act.kind === 'beacon') {
    const b = act.ref;
    if (ship.charge >= 100) {
      b.lit = true;
      ship.charge = 0;
      state.beaconsLit += 1;
      state.rank = state.rankFor(state.beaconsLit);
      playBeacon();
      burst(state, b.x, b.y, '#ffd66e', 40);
      addLog(state, `Relit ${b.name} in ${state.system.name} — the dark pulls back`);
      setToast(state, `${b.name} BURNS AGAIN — ${state.beaconsLit} of ${state.beaconsTotal} beacons lit`);
      if (state.system.beacons.every((x) => x.lit)) {
        addLog(state, `All beacons lit in ${state.system.name} — warp gate open`);
        setToast(state, 'Warp gate open — fly to the green ring');
      }
    } else {
      setToast(state, `Lamp-drive at ${Math.round(ship.charge)}% — slingshot the star to charge it`);
    }
    return;
  }
  if (act.kind === 'station') {
    state.screen = 'shop';
    playClick();
    return;
  }
  if (act.kind === 'gate') {
    warpToNext(state);
  }
}

function claimFind(state, w) {
  const find = FIND_TYPES[w.find];
  w.claimed = true;
  state.finds += 1;
  state.worldsCharted += 1;
  const cargoBonus = state.upgrades.cargo * 10;
  state.credits += find.credits;
  state.ore += find.ore + cargoBonus;
  if (find.fuel) state.ship.fuel = Math.min(100, state.ship.fuel + find.fuel);
  playChime();
  burst(state, w.x, w.y, '#8fe3a8', 34);
  addLog(state, `Claimed ${find.label} on ${w.name} — +${find.credits} cr${find.ore ? `, +${find.ore + cargoBonus} ore` : ''}${find.fuel ? `, +${find.fuel} fuel` : ''}`);
  setToast(state, `${find.label} claimed on ${w.name}! +${find.credits} credits`);
  if (state.worldsCharted >= state.worldsTotal && state.system.index >= 4 && !state.system.endless) {
    state.screen = 'victory';
  }
}

/** Buy one level of an upgrade, if the player can afford it. */
export function buyUpgrade(state, key) {
  const level = state.upgrades[key];
  if (level >= MAX_UPGRADE) return false;
  const cost = UPGRADE_COST(level);
  if (state.credits < cost) {
    setToast(state, `Need ${cost} cr for that — you have ${state.credits}`);
    return false;
  }
  state.credits -= cost;
  state.upgrades[key] = level + 1;
  playChime();
  addLog(state, `Bought ${key} level ${level + 1} — ${cost} cr`);
  return true;
}

/** Jump to the next system: campaign order, then endless drift. */
export function warpToNext(state) {
  playWarp();
  const nextIndex = state.system.index + 1;
  state.system = state.nextSystem(nextIndex);
  state.ship.x = 0;
  state.ship.y = -260;
  state.ship.vx = 30;
  state.ship.vy = 40;
  state.ship.autopilot = null;
  addLog(state, `Warped to ${state.system.name} — ${state.system.worlds.length} worlds to chart`);
  setToast(state, `Welcome to ${state.system.name}`);
}

/** Rescue tug: costs credits, refuels the ship at the station. */
export function rescue(state) {
  if (state.credits < 50) {
    state.strandedReason = 'Out of fuel and out of credits. The guild will remember you.';
    return false;
  }
  state.credits -= 50;
  state.ship.fuel = 100;
  state.ship.hull = 100;
  state.ship.x = 700;
  state.ship.y = -520;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.screen = 'play';
  addLog(state, 'Rescue tug hauled you home — 50 cr');
  setToast(state, 'Tug hauled you to Haven Station — 50 cr');
  return true;
}

/** Click handling: shop buttons, or autopilot to a clicked world/beacon. */
export function clickAt(state, screenX, screenY) {
  if (state.screen === 'shop') {
    const px = 330;
    const py = 110;
    const pw = 620;
    const keys = ['engine', 'shields', 'scanner', 'cargo'];
    for (let i = 0; i < 4; i++) {
      const y = py + 108 + i * 92;
      if (screenX >= px + 24 && screenX <= px + pw - 24 && screenY >= y && screenY <= y + 78) {
        buyUpgrade(state, keys[i]);
        return;
      }
    }
    // Click outside the panel undocks.
    if (screenX < px || screenX > px + pw || screenY < py || screenY > py + 500) {
      state.screen = 'play';
      playClick();
    }
    return;
  }
  if (state.screen !== 'play') return;
  // Convert the click to world coordinates (camera centred on the ship).
  const wx = screenX - 640 + state.ship.x;
  const wy = screenY - 360 + state.ship.y;
  let best = null;
  let bestDist = 60;
  for (const w of state.system.worlds) {
    const d = Math.hypot(w.x - wx, w.y - wy);
    if (d < bestDist + w.radius) { bestDist = d; best = w; }
  }
  for (const b of state.system.beacons) {
    const d = Math.hypot(b.x - wx, b.y - wy);
    if (!b.lit && d < 60) { best = b; bestDist = d; }
  }
  if (best) {
    state.ship.autopilot = { x: best.x, y: best.y, radius: best.radius || 0 };
    setToast(state, `Autopilot set — flying to ${best.name}`);
  }
}
