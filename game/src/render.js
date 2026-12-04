// Rendering: everything the player sees, drawn on one canvas — the star
// system, the ship, the HUD with its resource figures and log of finds, and
// the title, shop, victory and game-over screens. Labels sit in the scene,
// next to the thing they name, so a still frame reads at a glance.

const W = 1280;
const H = 720;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function label(ctx, text, x, y, color, size = 13) {
  ctx.font = `bold ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(3,5,12,0.9)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawStarfield(ctx, stars) {
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, W, H);
  for (const s of stars) {
    ctx.globalAlpha = s.a;
    ctx.fillStyle = s.c;
    ctx.fillRect(s.x, s.y, s.s, s.s);
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, system, cam) {
  const sx = -cam.x;
  const sy = -cam.y;
  const r = system.starRadius;
  // Charge ring: the slingshot band where the lamp-drive drinks light.
  ctx.beginPath();
  ctx.arc(sx, sy, r + 130, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 214, 110, 0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, 'CHARGE RING — slingshot here', sx, sy - r - 140, '#ffd66e', 12);

  const glow = ctx.createRadialGradient(sx, sy, r * 0.2, sx, sy, r * 3.2);
  glow.addColorStop(0, system.starColor);
  glow.addColorStop(0.35, system.starColor + '55');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 3.2, 0, Math.PI * 2);
  ctx.fill();

  const body = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, r * 0.1, sx, sy, r);
  body.addColorStop(0, '#fff7d6');
  body.addColorStop(0.6, system.starColor);
  body.addColorStop(1, '#c85a1e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, system.star, sx, sy + r + 20, '#ffe9a8', 14);
}

function drawWorlds(ctx, system, cam) {
  for (const w of system.worlds) {
    const x = w.x - cam.x;
    const y = w.y - cam.y;
    // Orbit path.
    ctx.beginPath();
    ctx.arc(-cam.x, -cam.y, w.orbit, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(140,170,220,0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (w.ring) {
      ctx.beginPath();
      ctx.ellipse(x, y, w.radius * 1.9, w.radius * 0.55, -0.4, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(200,220,255,0.55)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(x - w.radius * 0.35, y - w.radius * 0.35, w.radius * 0.1, x, y, w.radius);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, w.color);
    g.addColorStop(1, '#101426');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, w.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Labels only when the world sits comfortably inside the frame: a name
    // with no planet beside it reads as a mistake.
    if (x < 80 || x > W - 80 || y < 60 || y > H - 60) return;
    const status = w.claimed ? ' ✓' : w.scanned ? ' — scanned' : '';
    label(ctx, `${w.name}${status}`, x, y - w.radius - 10, w.claimed ? '#8fe3a8' : '#eaf2ff', 14);
    if (!w.claimed) {
      label(ctx, w.scanned ? 'find here — land to claim' : 'unscanned', x, y + w.radius + 18, '#ffd66e', 11);
    }
  }
}

function drawBeacons(ctx, system, cam, time) {
  for (const b of system.beacons) {
    const x = b.x - cam.x;
    const y = b.y - cam.y;
    const pulse = 0.6 + 0.4 * Math.sin(time * 3 + b.angle);
    // Labels only when the beacon sits comfortably inside the frame.
    const labelled = !(x < 80 || x > W - 80 || y < 60 || y > H - 60);
    if (b.lit) {
      const glow = ctx.createRadialGradient(x, y, 2, x, y, 46);
      glow.addColorStop(0, 'rgba(255,220,120,0.85)');
      glow.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
      if (labelled) label(ctx, `${b.name} — LIT ✓`, x, y - 18, '#ffe9a8', 13);
    } else {
      ctx.strokeStyle = `rgba(255,180,90,${0.35 + 0.4 * pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 12 + 4 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#8a6a4a';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      if (labelled) label(ctx, `${b.name} — DARK`, x, y - 18, '#ffb45a', 13);
    }
  }
}

function drawStation(ctx, cam) {
  // Home station: the dock, parked on a fixed spot in every system.
  const x = 0 - cam.x + 700;
  const y = 0 - cam.y - 520;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#3a4a6b';
  ctx.fillRect(-26, -8, 52, 16);
  ctx.fillStyle = '#7fa3d8';
  ctx.fillRect(-8, -22, 16, 44);
  ctx.fillStyle = '#ffd66e';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (!(x < 80 || x > W - 80 || y < 60 || y > H - 60)) label(ctx, 'Haven Station — dock (B)', x, y - 32, '#bcd2ff', 12);
}

function drawWarpGate(ctx, system, cam, time) {
  if (!system.beacons.every((b) => b.lit)) return;
  const x = 0 - cam.x - 640;
  const y = 0 - cam.y + 480;
  const pulse = 0.7 + 0.3 * Math.sin(time * 4);
  ctx.strokeStyle = `rgba(140,255,200,${pulse})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(x, y, 34, 52, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = `rgba(140,255,200,${0.15 * pulse})`;
  ctx.fill();
  label(ctx, 'WARP GATE — fly in to jump', x, y - 64, '#8cffcf', 13);
}

function drawShip(ctx, ship, cam, screen) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const fl = 14 + Math.random() * 8;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-12 - fl, -5);
    ctx.lineTo(-12 - fl, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8eefc';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd66e';
  ctx.beginPath();
  ctx.arc(2, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // No name tag on the title screen: the ship sits behind the title text.
  if (screen !== 'title') label(ctx, 'SS Lantern — you', x, y - 26, '#ffffff', 12);
}

function drawParticles(ctx, particles, cam) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function bar(ctx, x, y, w, h, frac, fill, labelText, valueText) {
  ctx.fillStyle = 'rgba(10,16,34,0.85)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  const inner = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (inner > 0) {
    roundRect(ctx, x + 2, y + 2, inner, h - 4, 3);
    ctx.fill();
  }
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#dfe8ff';
  ctx.fillText(labelText, x + 6, y + h / 2 + 4);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 6, y + h / 2 + 4);
}

function drawHud(ctx, state) {
  // Top bar.
  ctx.fillStyle = 'rgba(5,8,20,0.82)';
  ctx.fillRect(0, 0, W, 46);
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd66e';
  ctx.fillText('BEACONLIGHT', 14, 29);
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#bcd2ff';
  ctx.fillText(`${state.system.name}  ·  ${state.rank}  ·  ${state.worldsCharted}/${state.worldsTotal} worlds  ·  ${state.beaconsLit}/${state.beaconsTotal} beacons lit`, 170, 29);
  bar(ctx, 700, 10, 150, 26, state.ship.fuel / 100, '#4fae8d', 'FUEL', `${Math.round(state.ship.fuel)}`);
  bar(ctx, 862, 10, 150, 26, state.ship.charge / 100, '#ffd66e', 'CHARGE', `${Math.round(state.ship.charge)}%`);
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`◈ ${state.credits} cr`, 1024, 29);
  ctx.fillStyle = '#c8a25e';
  ctx.fillText(`⬢ ${state.ore} ore`, 1120, 29);

  // Hull + heat strip under the top bar.
  bar(ctx, 14, 54, 170, 18, state.ship.hull / 100, '#7fa3d8', 'HULL', `${Math.round(state.ship.hull)}%`);
  if (state.ship.heat > 1) bar(ctx, 196, 54, 150, 18, state.ship.heat / 100, '#ff7a6e', 'HEAT', `${Math.round(state.ship.heat)}%`);

  // Log of finds, right side.
  const lx = W - 300;
  const ly = 84;
  ctx.fillStyle = 'rgba(5,8,20,0.78)';
  roundRect(ctx, lx, ly, 286, 252, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,110,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd66e';
  ctx.fillText('LOG OF FINDS', lx + 12, ly + 22);
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  const entries = state.log.slice(-9);
  if (entries.length === 0) {
    ctx.fillStyle = '#8fa3c8';
    ctx.fillText('Nothing found yet.', lx + 12, ly + 48);
    ctx.fillText('Scan a world, land, claim.', lx + 12, ly + 66);
    ctx.fillText('Slingshot the star to charge.', lx + 12, ly + 84);
  } else {
    entries.forEach((e, i) => {
      ctx.fillStyle = e.good ? '#b8e6c8' : '#dfe8ff';
      ctx.fillText(e.text, lx + 12, ly + 48 + i * 22, 262);
    });
  }

  // Minimap, bottom left: the whole system at a glance.
  const mx = 14;
  const my = H - 158;
  ctx.fillStyle = 'rgba(5,8,20,0.78)';
  roundRect(ctx, mx, my, 170, 144, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,170,220,0.4)';
  ctx.stroke();
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#bcd2ff';
  ctx.fillText('SYSTEM MAP', mx + 8, my + 15);
  const scale = 64 / 900;
  const cx = mx + 85;
  const cy = my + 82;
  ctx.fillStyle = state.system.starColor;
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const w of state.system.worlds) {
    ctx.fillStyle = w.claimed ? '#8fe3a8' : w.color;
    ctx.beginPath();
    ctx.arc(cx + w.x * scale, cy + w.y * scale, w.claimed ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const b of state.system.beacons) {
    ctx.fillStyle = b.lit ? '#ffe9a8' : '#ff7a6e';
    ctx.beginPath();
    ctx.arc(cx + b.x * scale, cy + b.y * scale, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx + state.ship.x * scale, cy + state.ship.y * scale, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Context prompt, bottom centre.
  if (state.prompt) {
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    const tw = ctx.measureText(state.prompt).width;
    ctx.fillStyle = 'rgba(5,8,20,0.85)';
    roundRect(ctx, (W - tw) / 2 - 14, H - 44, tw + 28, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(state.prompt, W / 2, H - 23);
  }

  // Toast message, centre top.
  if (state.toast && state.toastTime > 0) {
    ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
    const tw = ctx.measureText(state.toast).width;
    ctx.fillStyle = 'rgba(5,8,20,0.85)';
    roundRect(ctx, (W - tw) / 2 - 16, 60, tw + 32, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#8cffcf';
    ctx.textAlign = 'center';
    ctx.fillText(state.toast, W / 2, 84);
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(3,5,12,0.86)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('BEACONLIGHT', W / 2, 210);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Slingshot past stars to relight the dark', W / 2, 258);
  ctx.fillStyle = '#bcd2ff';
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('5 systems  ·  12 worlds  ·  8 beacons  ·  4 upgrades  ·  endless drift', W / 2, 296);
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('You are the last Beaconkeeper. Charge your lamp-drive in a star’s fire,', W / 2, 350);
  ctx.fillText('scan each world, land to claim what it hides, and relight every beacon.', W / 2, 374);
  ctx.fillText('Relight a system to open its warp gate. Chart all 12 worlds to win.', W / 2, 398);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Click or press Enter to launch', W / 2, 470);
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WASD / arrows — thrust · click a world — autopilot · E — scan / land / relight · B — dock & upgrades · M — sound', W / 2, 520);
}

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(3,5,12,0.78)';
  ctx.fillRect(0, 0, W, H);
  const px = 330;
  const py = 110;
  const pw = 620;
  const ph = 500;
  ctx.fillStyle = '#0b1226';
  roundRect(ctx, px, py, pw, ph, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,110,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('HAVEN STATION — OUTFITTER', px + 24, py + 40);
  ctx.fillStyle = '#bcd2ff';
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Your credits: ${state.credits} cr`, px + 24, py + 68);
  const defs = [
    { key: 'engine', name: 'Engine Mk', desc: 'More thrust, faster runs between worlds.' },
    { key: 'shields', name: 'Heat Plating', desc: 'Slower heating inside the charge ring.' },
    { key: 'scanner', name: 'Long Scanner', desc: 'Scan worlds from twice as far away.' },
    { key: 'cargo', name: 'Cargo Hold', desc: '+25 ore capacity per level, more per claim.' },
  ];
  defs.forEach((d, i) => {
    const y = py + 108 + i * 92;
    const level = state.upgrades[d.key];
    const cost = 80 + level * 90;
    const maxed = level >= 3;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    roundRect(ctx, px + 24, y, pw - 48, 78, 8);
    ctx.fill();
    ctx.fillStyle = '#eaf2ff';
    ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${d.name} ${'I'.repeat(level + 1)}`, px + 40, y + 30);
    ctx.fillStyle = '#8fa3c8';
    ctx.font = '14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(d.desc, px + 40, y + 54);
    ctx.textAlign = 'right';
    ctx.fillStyle = maxed ? '#8fe3a8' : '#ffe9a8';
    ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(maxed ? 'MAXED' : `${cost} cr  [click to buy]`, px + pw - 40, y + 34);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press B or click outside the panel to undock and fly on.', px + 24, py + ph - 22);
}

function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(3,5,12,0.8)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  if (state.screen === 'victory') {
    ctx.fillStyle = '#ffd66e';
    ctx.font = 'bold 52px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('THE LIGHTS ARE BACK', W / 2, 260);
    ctx.fillStyle = '#eaf2ff';
    ctx.font = '22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`All 12 worlds charted. All 8 beacons burning. Rank: ${state.rank}.`, W / 2, 312);
    ctx.fillStyle = '#8fa3c8';
    ctx.font = '17px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('The drift goes on — press Enter for endless systems, or R to fly it all again.', W / 2, 352);
  } else {
    ctx.fillStyle = '#ff7a6e';
    ctx.font = 'bold 52px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('STRANDED', W / 2, 260);
    ctx.fillStyle = '#eaf2ff';
    ctx.font = '22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(state.strandedReason || 'Out of fuel, out of luck.', W / 2, 312);
    ctx.fillStyle = '#8fa3c8';
    ctx.font = '17px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press R to call a rescue tug (50 cr) and try again.', W / 2, 352);
  }
  ctx.fillStyle = '#bcd2ff';
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Worlds charted ${state.worldsCharted}/${state.worldsTotal} · Beacons lit ${state.beaconsLit} · Finds ${state.finds}`, W / 2, 420);
}

/** Draw one frame. `state` carries the world, ship, HUD figures and screen. */
export function drawGame(ctx, state, stars, time) {
  const cam = { x: state.ship.x - W / 2, y: state.ship.y - H / 2 };
  drawStarfield(ctx, stars);
  // World space is centred on the star; each draw helper turns a world
  // position into a screen position by subtracting the camera.
  drawStar(ctx, state.system, cam);
  drawWorlds(ctx, state.system, cam);
  drawBeacons(ctx, state.system, cam, time);
  drawStation(ctx, cam);
  drawWarpGate(ctx, state.system, cam, time);
  drawParticles(ctx, state.particles, cam);
  drawShip(ctx, state.ship, cam, state.screen);
  drawHud(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'shop') drawShop(ctx, state);
  if (state.screen === 'gameover' || state.screen === 'victory') drawEnd(ctx, state);
}

/** A fixed starfield, generated once per page load. */
export function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < 220; i++) {
    stars.push({
      x: rng() * W,
      y: rng() * H,
      s: rng() < 0.85 ? 1 : 2,
      a: 0.25 + rng() * 0.65,
      c: rng() < 0.8 ? '#cfe0ff' : '#ffe9a8',
    });
  }
  return stars;
}
