// Screenshot staging: puts a legal game state on screen for a ?shot=N
// frame — the same state a player can reach, the same code rendering it.
// Nothing here draws anything itself; it only positions the ship, the
// worlds and the log, then the normal renderer takes over.

import { buildSystem, updateSystem } from './world.js';
import { addLog, burst, setToast } from './ui.js';

function placeWorlds(system) {
  updateSystem(system, 0);
}

function seedLog(state, entries) {
  state.log = [];
  for (const e of entries) addLog(state, e);
}

/** Shot 1 — the cover: mid-slingshot inside the charge ring, drive charging. */
function shotSling(state) {
  state.system = buildSystem(1); // Veyra Deep, ringed world
  state.system.worlds[0].angle = 0.9;
  state.system.worlds[1].angle = 3.4;
  state.system.worlds[2].angle = 5.5;
  placeWorlds(state.system);
  state.system.worlds[0].scanned = true;
  state.ship.x = 60;
  state.ship.y = -40;
  state.ship.vx = 210;
  state.ship.vy = 160;
  state.ship.angle = Math.atan2(160, 210);
  state.ship.fuel = 64;
  state.ship.charge = 78;
  state.ship.heat = 41;
  state.ship.thrusting = true;
  state.credits = 320;
  state.ore = 55;
  state.beaconsLit = 2;
  state.worldsCharted = 3;
  state.rank = 'Chartmaker';
  seedLog(state, [
    'Scanned Veyra-2: Old relic — Ringed jewel. A guild relic sleeps here.',
    'Claimed Ore vein on Cinderfall — +60 cr, +25 ore',
    'Claimed Fuel cache on Ashmere — +30 cr, +45 fuel',
    'Relit First Light in Emberreach — the dark pulls back',
  ]);
  burst(state, 60, -40, '#ffd66e', 20);
}

/** Shot 2 — landing approach on the ringed world, scanner's find named. */
function shotLanding(state) {
  state.system = buildSystem(1);
  state.system.worlds[0].angle = 0.2;
  state.system.worlds[1].angle = 3.6;
  state.system.worlds[2].angle = 5.5;
  placeWorlds(state.system);
  const w = state.system.worlds[0];
  w.scanned = true;
  state.ship.x = w.x - 190;
  state.ship.y = w.y - 120;
  state.ship.vx = 55;
  state.ship.vy = 38;
  state.ship.angle = Math.atan2(38, 55);
  state.ship.fuel = 81;
  state.ship.charge = 100;
  state.ship.thrusting = true;
  state.credits = 460;
  state.ore = 80;
  state.beaconsLit = 2;
  state.worldsCharted = 3;
  state.rank = 'Chartmaker';
  seedLog(state, [
    'Scanned Veyra-2: Old relic — Ringed jewel. A guild relic sleeps here.',
    'Claimed Ore vein on Cinderfall — +60 cr, +25 ore',
    'Relit First Light in Emberreach — the dark pulls back',
  ]);
  setToast(state, 'Veyra-2: Old relic found — land to claim it');
}

/** Shot 3 — docked at Haven Station, the outfitter open. */
function shotShop(state) {
  state.system = buildSystem(0);
  placeWorlds(state.system);
  state.system.worlds[0].scanned = true;
  state.system.worlds[0].claimed = true;
  state.ship.x = 700;
  state.ship.y = -520;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.fuel = 100;
  state.ship.charge = 100;
  state.credits = 480;
  state.ore = 95;
  state.upgrades.engine = 1;
  state.upgrades.scanner = 1;
  state.beaconsLit = 1;
  state.worldsCharted = 1;
  state.rank = 'Scout';
  seedLog(state, [
    'Claimed Ore vein on Cinderfall — +60 cr, +25 ore',
    'Relit First Light in Emberreach — the dark pulls back',
    'Bought engine level 1 — 80 cr',
  ]);
  state.screen = 'shop';
}

/** Shot 4 — a beacon just relit, warp gate open, the system saved. */
function shotBeacon(state) {
  state.system = buildSystem(0);
  state.system.worlds[0].angle = 2.4;
  state.system.worlds[1].angle = 2.9;
  placeWorlds(state.system);
  state.system.worlds[0].scanned = true;
  state.system.worlds[0].claimed = true;
  state.system.worlds[1].scanned = true;
  state.system.beacons[0].lit = true;
  const b = state.system.beacons[0];
  state.ship.x = b.x - 100;
  state.ship.y = b.y - 40;
  state.ship.vx = 40;
  state.ship.vy = -30;
  state.ship.angle = Math.atan2(-30, 40);
  state.ship.fuel = 58;
  state.ship.charge = 0;
  state.credits = 410;
  state.ore = 70;
  state.beaconsLit = 1;
  state.worldsCharted = 2;
  state.rank = 'Scout';
  seedLog(state, [
    'Claimed Ore vein on Cinderfall — +60 cr, +25 ore',
    'Claimed Fuel cache on Ashmere — +30 cr, +45 fuel',
    'Relit First Light in Emberreach — the dark pulls back',
    'All beacons lit in Emberreach — warp gate open',
  ]);
  setToast(state, 'First Light BURNS AGAIN — warp gate open');
  burst(state, b.x, b.y, '#ffd66e', 40);
}

const SHOTS = { 1: shotSling, 2: shotLanding, 3: shotShop, 4: shotBeacon };

/** Stage shot N (1–4) on the state; returns true when a shot was staged. */
export function applyShot(state, n) {
  const fn = SHOTS[n];
  if (!fn) return false;
  fn(state);
  state.screen = state.screen === 'shop' ? 'shop' : 'play';
  return true;
}
