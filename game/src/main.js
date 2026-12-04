// Beaconlight — boot and main loop. Holds the game state, steps the world,
// answers keys and clicks, and hands every frame to the renderer. A ?shot=N
// query stages a deterministic mid-play frame for screenshots.

import { createShip, updateShip } from './ship.js';
import { buildEndlessSystem, buildSystem, CAMPAIGN_BEACONS, CAMPAIGN_SYSTEMS, CAMPAIGN_WORLDS, rankFor, updateSystem } from './world.js';
import { drawGame, makeStars } from './render.js';
import { createInput, consumeFrame } from './input.js';
import { addLog, buyUpgrade, clickAt, contextAction, doAction, promptFor, rescue, setToast, updateParticles, warpToNext } from './ui.js';
import { applyShot } from './shots.js';
import { hashSeed, mulberry32 } from './rng.js';
import { playClick, startPad, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export function createState() {
  const system = buildSystem(0);
  updateSystem(system, 0);
  return {
    screen: 'title',
    system,
    ship: createShip(),
    credits: 0,
    ore: 0,
    finds: 0,
    beaconsLit: 0,
    beaconsTotal: CAMPAIGN_BEACONS,
    worldsCharted: 0,
    worldsTotal: CAMPAIGN_WORLDS,
    rank: 'Drifter',
    upgrades: { engine: 0, shields: 0, scanner: 0, cargo: 0 },
    log: [],
    particles: [],
    toast: '',
    toastTime: 0,
    prompt: '',
    endlessCount: 0,
    strandedReason: '',
    // Helpers the action layer calls back into.
    rankFor,
    nextSystem(index) {
      let next;
      if (index < CAMPAIGN_SYSTEMS) {
        next = buildSystem(index);
      } else {
        const rng = mulberry32(hashSeed(`drift-${index}`));
        next = buildEndlessSystem(index - CAMPAIGN_SYSTEMS, rng);
        this.worldsTotal += next.worlds.length;
        this.beaconsTotal += next.beacons.length;
        this.endlessCount += 1;
      }
      updateSystem(next, 0);
      return next;
    },
  };
}

const state = createState();
const input = createInput(canvas);
const stars = makeStars(mulberry32(hashSeed('beaconlight-stars')));
// A handle for testing and debugging in the browser console; the game never
// reads it back, so play is unaffected.
window.__beaconlight = state;
let time = 0;
let last = performance.now();

// A staged screenshot frame: deterministic state, rendered once and flagged.
const shotParam = new URLSearchParams(location.search).get('shot');
const shotNum = shotParam ? Number(shotParam) : 0;
if (shotNum >= 1 && shotNum <= 4) {
  applyShot(state, shotNum);
  state.prompt = promptFor(state);
  drawGame(ctx, state, stars, 1.2);
  window.__shotReady = true;
}

function step(dt) {
  time += dt;
  if (state.toastTime > 0) state.toastTime -= dt;
  if (state.screen === 'play') {
    updateSystem(state.system, dt);
    const info = updateShip(state.ship, state.system, input, state.upgrades, dt);
    updateParticles(state, dt);
    state.prompt = promptFor(state);
    // Hull gone or fuel gone far from home: stranded.
    if (state.ship.hull <= 0 && state.screen === 'play') {
      state.screen = 'gameover';
      state.strandedReason = 'The hull gave out in the star’s fire.';
      addLog(state, 'Hull lost — the ship is drifting, dead.');
    } else if (state.ship.fuel <= 0 && info.speed < 8 && state.screen === 'play') {
      const nearStation = Math.hypot(700 - state.ship.x, -520 - state.ship.y) < 120;
      if (!nearStation) {
        state.screen = 'gameover';
        state.strandedReason = 'Out of fuel, adrift between the worlds.';
        addLog(state, 'Fuel spent — adrift, waiting for a tug.');
      }
    }
    // Near a lit gate, flying in warps.
    if (state.system.beacons.every((b) => b.lit)) {
      const gd = Math.hypot(-640 - state.ship.x, 480 - state.ship.y);
      if (gd < 70) warpToNext(state);
    }
  }
}

function handleKeys(pressed) {
  if (pressed.Enter) {
    if (state.screen === 'title') {
      state.screen = 'play';
      playClick();
      startPad();
      setToast(state, 'Fly to a world — click it, or thrust with WASD');
    } else if (state.screen === 'victory') {
      state.screen = 'play';
      warpToNext(state);
    }
  }
  if (pressed.KeyR) {
    if (state.screen === 'gameover') rescue(state);
    else if (state.screen === 'victory') {
      const fresh = createState();
      Object.assign(state, fresh);
    }
  }
  if (pressed.KeyM) {
    const muted = toggleMute();
    setToast(state, muted ? 'Sound off' : 'Sound on');
  }
  if (state.screen !== 'play') return;
  if (pressed.KeyE) doAction(state);
  if (pressed.KeyB) {
    const act = contextAction(state);
    if (act && act.kind === 'station') {
      state.screen = 'shop';
      playClick();
    } else {
      setToast(state, 'Dock at Haven Station to open the outfitter (fly to the blue station)');
    }
  }
  if (pressed.KeyW) {
    const act = contextAction(state);
    if (act && act.kind === 'gate') warpToNext(state);
  }
  if (state.screen === 'shop') {
    if (pressed.Digit1) buyUpgrade(state, 'engine');
    if (pressed.Digit2) buyUpgrade(state, 'shields');
    if (pressed.Digit3) buyUpgrade(state, 'scanner');
    if (pressed.Digit4) buyUpgrade(state, 'cargo');
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const { pressed, click } = consumeFrame(input);
  handleKeys(pressed);
  if (click) {
    if (state.screen === 'title') {
      state.screen = 'play';
      playClick();
      startPad();
    } else {
      clickAt(state, click.x, click.y);
    }
  }
  if (state.screen === 'shop' && pressed.KeyB) state.screen = 'play';
  step(dt);
  drawGame(ctx, state, stars, time);
  requestAnimationFrame(frame);
}

if (!shotNum) requestAnimationFrame(frame);
else requestAnimationFrame(frame);
