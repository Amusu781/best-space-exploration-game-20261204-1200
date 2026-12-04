// World generation: the campaign's five star systems, their worlds, beacons
// and finds, plus the endless generator used after the campaign is charted.
// Every name, colour and find is invented for this game.

export const FIND_TYPES = {
  ore: { label: 'Ore vein', credits: 60, ore: 25 },
  relic: { label: 'Old relic', credits: 140, ore: 0 },
  fuel: { label: 'Fuel cache', credits: 30, ore: 0, fuel: 45 },
  data: { label: 'Data core', credits: 110, ore: 10 },
  garden: { label: 'Seed vault', credits: 180, ore: 0 },
};

const SYSTEM_DEFS = [
  {
    name: 'Emberreach', star: 'Ember', starColor: '#ffb347', starRadius: 64,
    worlds: [
      { name: 'Cinderfall', color: '#c96a3b', radius: 26, orbit: 260, speed: 0.045, find: 'ore', blurb: 'Basalt plains, rich in ember-ore.' },
      { name: 'Ashmere', color: '#7fa3b8', radius: 20, orbit: 400, speed: 0.030, find: 'fuel', blurb: 'Frozen lakes hide a fuel cache.' },
    ],
    beacons: [{ name: 'First Light', orbit: 520, angle: 2.4 }],
  },
  {
    name: 'Veyra Deep', star: 'Veyra', starColor: '#7fd4ff', starRadius: 58,
    worlds: [
      { name: 'Veyra-2', color: '#4fae8d', radius: 30, orbit: 280, speed: 0.040, find: 'relic', ring: true, blurb: 'Ringed jewel. A guild relic sleeps here.' },
      { name: 'Tideglass', color: '#8ecae6', radius: 18, orbit: 410, speed: 0.028, find: 'data', blurb: 'Glass tides. A data core drifts in the shallows.' },
      { name: 'Hollowmoon', color: '#9a8fa8', radius: 15, orbit: 500, speed: 0.022, find: 'ore', blurb: 'A hollow moon, veined with ore.' },
    ],
    beacons: [{ name: 'Deep Watch', orbit: 610, angle: 5.1 }],
  },
  {
    name: 'The Pale Reach', star: 'Pale Mother', starColor: '#e8ecff', starRadius: 52,
    worlds: [
      { name: 'Frostbite', color: '#cfe8ff', radius: 24, orbit: 270, speed: 0.042, find: 'fuel', blurb: 'Ice fields. Fuel, frozen but good.' },
      { name: 'Lantern Rock', color: '#d8b25e', radius: 19, orbit: 430, speed: 0.027, find: 'relic', blurb: 'A rock shaped like a lantern. Something glints.' },
    ],
    beacons: [
      { name: 'Pale North', orbit: 540, angle: 1.1 },
      { name: 'Pale South', orbit: 540, angle: 4.3 },
    ],
  },
  {
    name: 'Gallowglass', star: 'Gallow', starColor: '#ff7a6e', starRadius: 70,
    worlds: [
      { name: 'Thornvault', color: '#7a5c8f', radius: 27, orbit: 300, speed: 0.038, find: 'garden', blurb: 'Thorned vaults guard a seed vault.' },
      { name: 'Mire', color: '#5e8a4f', radius: 22, orbit: 420, speed: 0.026, find: 'data', blurb: 'The mire keeps old charts. A data core.' },
      { name: 'Choir', color: '#e0a458', radius: 16, orbit: 520, speed: 0.020, find: 'ore', blurb: 'Choir stones hum. Ore beneath the song.' },
    ],
    beacons: [
      { name: 'Gallow Gate', orbit: 620, angle: 0.4 },
      { name: 'Gallow Stern', orbit: 620, angle: 3.6 },
    ],
  },
  {
    name: 'The Last Light', star: 'Dawn', starColor: '#ffd94d', starRadius: 60,
    worlds: [
      { name: 'Dawnspire', color: '#e8b64c', radius: 28, orbit: 290, speed: 0.036, find: 'garden', blurb: 'The spire holds the last seed vault.' },
      { name: 'Quiet', color: '#6b7f99', radius: 17, orbit: 450, speed: 0.024, find: 'relic', blurb: 'Quiet, but for one relic, waiting.' },
    ],
    beacons: [
      { name: 'Dawnward', orbit: 560, angle: 2.0 },
      { name: 'Homeward', orbit: 560, angle: 5.5 },
    ],
  },
];

const ENDLESS_NAMES = ['Wren', 'Kestrel', 'Tallow', 'Brine', 'Sable', 'Moth', 'Copper', 'Vigil', 'Hearth', 'Sorrow'];
const ENDLESS_WORLDS = ['Drift', 'Hollow', 'Fell', 'Mere', 'Crag', 'Vale', 'Shore', 'Deep', 'Rise', 'Fall'];
const ENDLESS_COLORS = ['#b5764f', '#6fae9a', '#8fa8c8', '#c8a25e', '#9a7fb8', '#7fb88a'];

/** Build a live system object from a definition: planets on their orbits, beacons dark, one find per world. */
export function buildSystem(index) {
  const def = SYSTEM_DEFS[index];
  const worlds = def.worlds.map((w, i) => ({
    ...w,
    angle: 0.6 + i * 2.1,
    scanned: false,
    claimed: false,
    x: 0,
    y: 0,
  }));
  const beacons = def.beacons.map((b) => ({ ...b, lit: false, x: 0, y: 0 }));
  return {
    index,
    name: def.name,
    star: def.star,
    starColor: def.starColor,
    starRadius: def.starRadius,
    worlds,
    beacons,
    endless: false,
  };
}

/** Generate an endless system after the campaign: seeded names, 2–3 worlds, 1–2 beacons. */
export function buildEndlessSystem(number, rng) {
  const starName = ENDLESS_NAMES[number % ENDLESS_NAMES.length];
  const worldCount = 2 + Math.floor(rng() * 2);
  const worlds = [];
  for (let i = 0; i < worldCount; i++) {
    const findKeys = Object.keys(FIND_TYPES);
    worlds.push({
      name: `${starName}-${ENDLESS_WORLDS[(number * 3 + i) % ENDLESS_WORLDS.length]}`,
      color: ENDLESS_COLORS[Math.floor(rng() * ENDLESS_COLORS.length)],
      radius: 16 + Math.floor(rng() * 14),
      orbit: 260 + i * 130,
      speed: 0.02 + rng() * 0.025,
      find: findKeys[Math.floor(rng() * findKeys.length)],
      angle: rng() * Math.PI * 2,
      scanned: false,
      claimed: false,
      x: 0,
      y: 0,
      blurb: 'Uncharted ground. Something is here.',
    });
  }
  const beaconCount = 1 + Math.floor(rng() * 2);
  const beacons = [];
  for (let i = 0; i < beaconCount; i++) {
    beacons.push({ name: `Drift Beacon ${number}-${i + 1}`, orbit: 540 + i * 60, angle: rng() * Math.PI * 2, lit: false, x: 0, y: 0 });
  }
  return {
    index: 5 + number,
    name: `Drift ${number}`,
    star: starName,
    starColor: '#ffc46b',
    starRadius: 55,
    worlds,
    beacons,
    endless: true,
  };
}

export const CAMPAIGN_SYSTEMS = SYSTEM_DEFS.length;
export const CAMPAIGN_WORLDS = SYSTEM_DEFS.reduce((n, s) => n + s.worlds.length, 0);
export const CAMPAIGN_BEACONS = SYSTEM_DEFS.reduce((n, s) => n + s.beacons.length, 0);

export const RANKS = [
  { beacons: 0, name: 'Drifter' },
  { beacons: 1, name: 'Scout' },
  { beacons: 3, name: 'Chartmaker' },
  { beacons: 5, name: 'Beaconkeeper' },
  { beacons: 7, name: 'Keeper of the Light' },
];

export function rankFor(beaconsLit) {
  let rank = RANKS[0];
  for (const r of RANKS) if (beaconsLit >= r.beacons) rank = r;
  return rank.name;
}

/** Advance planet and beacon positions along their orbits. */
export function updateSystem(system, dt) {
  for (const w of system.worlds) {
    w.angle += w.speed * dt;
    w.x = Math.cos(w.angle) * w.orbit;
    w.y = Math.sin(w.angle) * w.orbit;
  }
  for (const b of system.beacons) {
    b.x = Math.cos(b.angle) * b.orbit;
    b.y = Math.sin(b.angle) * b.orbit;
  }
}
