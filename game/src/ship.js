// Ship physics: thrust, star gravity, the slingshot charge that powers the
// lamp-drive, heat near the star, and the autopilot that steers to a clicked
// world. The ship is a point with velocity; the star bends its path.

export function createShip() {
  return {
    x: 0, y: -260, vx: 30, vy: 40, angle: Math.PI / 2,
    fuel: 100, charge: 0, heat: 0, hull: 100,
    thrusting: false, autopilot: null, landed: null,
  };
}

const GRAVITY = 52000; // star pull, tuned so a slingshot pass feels like a bend
const THRUST_BASE = 240;
const MAX_SPEED = 420;

export function updateShip(ship, system, input, upgrades, dt) {
  const thrust = THRUST_BASE * (1 + 0.25 * upgrades.engine);
  ship.thrusting = false;
  ship.landed = null;

  // Keyboard thrust: WASD or arrows, in screen directions (camera is fixed north-up).
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;

  // Autopilot: steer toward the clicked world or beacon, cutting thrust on arrival.
  if (ship.autopilot && !input.anyKey) {
    const t = ship.autopilot;
    const dx = t.x - ship.x;
    const dy = t.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (dist < 70 || (t.radius && dist < t.radius + 60 && speed < 90)) {
      ship.autopilot = null;
    } else {
      const want = Math.atan2(dy, dx);
      const steer = Math.sin(want - ship.angle);
      ship.angle += steer * 3.2 * dt;
      ax = Math.cos(ship.angle);
      ay = Math.sin(ship.angle);
      if (speed > 300) { ax = 0; ay = 0; } // coast in, do not overshoot
    }
  }

  const len = Math.hypot(ax, ay);
  if (len > 0 && ship.fuel > 0) {
    ax /= len;
    ay /= len;
    ship.vx += ax * thrust * dt;
    ship.vy += ay * thrust * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.fuel = Math.max(0, ship.fuel - 2.2 * dt);
    ship.thrusting = true;
  }

  // Star gravity: pulls toward the centre, strongest close in.
  const r = Math.hypot(ship.x, ship.y);
  if (r > 1) {
    const g = GRAVITY / (r * r);
    ship.vx += (-ship.x / r) * g * dt;
    ship.vy += (-ship.y / r) * g * dt;
  }

  // Slingshot charge: inside the star's charge ring the lamp-drive drinks light.
  const chargeRing = system.starRadius + 130;
  const shieldFactor = 1 - 0.18 * upgrades.shields;
  if (r < chargeRing && r > system.starRadius + 8) {
    const closeness = 1 - (r - system.starRadius) / (chargeRing - system.starRadius);
    ship.charge = Math.min(100, ship.charge + (26 + 40 * closeness) * dt);
    ship.heat = Math.min(100, ship.heat + (14 * closeness * shieldFactor) * dt);
  } else {
    ship.heat = Math.max(0, ship.heat - 9 * dt);
  }

  // Overheating burns the hull; a dead hull strands the ship.
  if (ship.heat >= 100) {
    ship.hull = Math.max(0, ship.hull - 6 * dt);
    ship.heat = 100;
  }
  if (ship.hull <= 0) {
    ship.hull = 0;
  }

  // Speed cap, then integrate.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Soft edge: the system fades out past 900; push the ship gently back.
  const edge = Math.hypot(ship.x, ship.y);
  if (edge > 900) {
    ship.vx -= (ship.x / edge) * 60 * dt;
    ship.vy -= (ship.y / edge) * 60 * dt;
  }
  return { speed, starDist: r };
}

/** The nearest world or beacon within `reach` of the ship, for landing and relighting. */
export function nearestTarget(ship, system, reach) {
  let best = null;
  let bestDist = reach;
  for (const w of system.worlds) {
    const d = Math.hypot(w.x - ship.x, w.y - ship.y) - w.radius;
    if (d < bestDist) { bestDist = d; best = { kind: 'world', ref: w, dist: d }; }
  }
  for (const b of system.beacons) {
    const d = Math.hypot(b.x - ship.x, b.y - ship.y);
    if (d < bestDist) { bestDist = d; best = { kind: 'beacon', ref: b, dist: d }; }
  }
  return best;
}
