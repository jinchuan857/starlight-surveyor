// Starlight Surveyor — game loop, physics, interaction and staged screenshot states.
// Pilot a survey ship through a hand-built star system. Fuel and time are limited,
// so every route is a choice: scan, harvest, refuel at home, or push on for the big find.

import { Input } from './input.js';
import {
  WORLD_W, WORLD_H, MISSION_TIME, MAX_FUEL, SCORE_TARGET,
  createWorld, visiblePlanets, computeScore, addLog,
  scanPlanet, harvestPlanet, RESOURCE_INFO,
} from './world.js';
import { draw } from './render.js';

const VIEW_W = 1280;
const VIEW_H = 720;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const SEED = Number(params.get('seed') || 7) || 7;

function freshState() {
  return {
    ctx, time: 0, elapsed: 0, mode: 'title',
    world: createWorld(SEED),
    ship: { x: 560, y: 900, vx: 0, vy: 0, angle: 0 },
    cam: { x: 0, y: 540 },
    fuel: MAX_FUEL, timeLeft: MISSION_TIME,
    resources: { ore: 0, ice: 0, bio: 0, crystal: 0, gas: 0, relic: 0, data: 0 },
    log: [], stats: { scanned: 0, harvested: 0, discoveries: 0 },
    flags: {}, selected: null, target: null, scanning: null,
    thrusting: false, docked: false, message: '', messageT: 0,
    hint: 'Click or press ENTER to launch your survey.',
    endTitle: '', endLine: '', rank: '', frozen: false,
    lastScrape: 0, harvestCooldown: 0,
  };
}

let state = freshState();

function score() {
  return computeScore(state.resources, state.stats.discoveries);
}

function toast(text) {
  state.message = text;
  state.messageT = 3;
}

function setStatus(text) {
  statusEl.textContent = text;
}

function nearestPlanet(x, y, maxDist) {
  let best = null, bestD = maxDist;
  for (const p of visiblePlanets(state.world)) {
    const d = Math.hypot(p.x - x, p.y - y) - p.r;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function startMission() {
  state.mode = 'playing';
  state.hint = 'WASD — thrust. Click a planet to fly there. E — scan. SPACE — harvest.';
  addLog(state, 'Survey launched from Hearthgate Station. ' + MISSION_TIME / 60 + ' minutes on the clock.');
  addLog(state, 'Objective: reach ' + SCORE_TARGET + ' survey points, then dock home.');
  setStatus('Survey launched. Scan planets, gather resources, watch your fuel.');
}

function endMission(title, line) {
  state.mode = 'over';
  state.scanning = null;
  state.target = null;
  const s = score();
  state.endTitle = title;
  state.endLine = line;
  state.rank = s >= 120 ? 'Master Cartographer' : s >= 60 ? 'Seasoned Surveyor' : s >= 30 ? 'Junior Surveyor' : 'Rookie Pilot';
  setStatus(title + ' Final score ' + s + '. ' + state.rank + '. Press R to fly again.');
}

function update(dt) {
  if (state.frozen) return;
  state.time += dt;
  if (state.messageT > 0) {
    state.messageT -= dt;
    if (state.messageT <= 0) state.message = '';
  }
  if (state.mode !== 'playing') return;
  state.elapsed += dt;
  state.timeLeft -= dt;
  if (state.harvestCooldown > 0) state.harvestCooldown -= dt;

  const ship = state.ship;
  const input = state.input;
  const t = input.thrust();
  let ax = t.x, ay = t.y;
  let thrusting = ax !== 0 || ay !== 0;

  // Autopilot: steer toward the clicked target.
  if (state.target && !thrusting) {
    const dx = state.target.x - ship.x, dy = state.target.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 14) {
      state.target = null;
    } else {
      ax = dx / d; ay = dy / d;
      thrusting = true;
    }
  }
  if (thrusting && state.fuel > 0) {
    const mag = Math.hypot(ax, ay) || 1;
    const heat = nearHazard(ship, 'heat');
    const drain = (heat ? 7 : 3.5) * dt;
    ship.vx += (ax / mag) * 240 * dt;
    ship.vy += (ay / mag) * 240 * dt;
    state.fuel = Math.max(0, state.fuel - drain);
    state.thrusting = true;
  } else {
    state.thrusting = false;
  }
  // Storm drag near Hollow Star.
  if (nearHazard(ship, 'storm')) {
    ship.vx += (Math.sin(state.time * 1.3) * 40) * dt;
    ship.vy += (Math.cos(state.time * 1.1) * 40) * dt;
  }
  ship.vx *= Math.pow(0.35, dt);
  ship.vy *= Math.pow(0.35, dt);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(30, Math.min(WORLD_W - 30, ship.x));
  ship.y = Math.max(30, Math.min(WORLD_H - 30, ship.y));
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 8) ship.angle = Math.atan2(ship.vy, ship.vx);

  // Asteroid collisions.
  for (const a of state.world.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.vr * dt;
    if (a.x < 0 || a.x > WORLD_W) a.vx *= -1;
    if (a.y < 0 || a.y > WORLD_H) a.vy *= -1;
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < a.r + 12 && state.time - state.lastScrape > 4) {
      state.lastScrape = state.time;
      state.fuel = Math.max(0, state.fuel - 4);
      ship.vx = (ship.x - a.x) * 6;
      ship.vy = (ship.y - a.y) * 6;
      addLog(state, 'Hull scrape in the asteroid belt! -4 fuel.');
      toast('Hull scrape! -4 fuel');
    }
  }

  // Docking at Hearthgate refuels.
  const st = state.world.station;
  const dockD = Math.hypot(ship.x - st.x, ship.y - st.y);
  state.docked = dockD < st.r + 70;
  if (state.docked) {
    if (state.fuel < MAX_FUEL) {
      state.fuel = Math.min(MAX_FUEL, state.fuel + 25 * dt);
      if (Math.floor(state.time * 2) !== Math.floor((state.time - dt) * 2)) {
        state.hint = 'Docked at Hearthgate — refuelling…';
      }
    } else {
      state.hint = 'Tanks full. Pick your next world — click a planet to fly there.';
    }
  }

  // Scanning progress.
  if (state.scanning) {
    const p = state.scanning.planet;
    const d = Math.hypot(ship.x - p.x, ship.y - p.y);
    if (d > p.r + 110) {
      state.scanning = null;
      toast('Scan interrupted — you drifted away.');
    } else {
      state.scanning.progress += dt / 1.4;
      if (state.scanning.progress >= 1) {
        state.scanning = null;
        state.fuel = Math.max(0, state.fuel - 3);
        scanPlanet(state, p);
        toast('Scanned ' + p.name + ' — ' + RESOURCE_INFO[p.res].name + ' x' + p.amount);
      }
    }
  }

  // Context hint.
  if (!state.docked && !state.scanning) {
    const near = nearestPlanet(ship.x, ship.y, 130);
    if (near && !near.scanned) state.hint = 'In range of ' + near.name + ' — press E to scan.';
    else if (near && near.scanned && !near.harvested) state.hint = near.name + ' scanned — press SPACE to harvest ' + RESOURCE_INFO[near.res].name + ' x' + near.amount + '.';
    else if (near && near.harvested) state.hint = near.name + ' is depleted. Find the next world.';
    else if (state.selected) state.hint = 'Flying to ' + state.selected.name + '. E scans, SPACE harvests, H returns home.';
    else state.hint = 'WASD — thrust. Click a planet to fly there. E — scan. SPACE — harvest.';
  }

  // Camera follows the ship.
  state.cam.x = Math.max(0, Math.min(WORLD_W - VIEW_W, ship.x - VIEW_W / 2));
  state.cam.y = Math.max(0, Math.min(WORLD_H - VIEW_H, ship.y - VIEW_H / 2));

  if (state.timeLeft <= 0) {
    endMission('MISSION COMPLETE', 'The survey clock ran out. You charted ' + state.stats.scanned + ' worlds.');
  } else if (state.fuel <= 0) {
    endMission('OUT OF FUEL', 'A rescue tug towed you back to Hearthgate. Your survey stands as logged.');
  }
}

function nearHazard(ship, kind) {
  for (const p of visiblePlanets(state.world)) {
    if (p.hazard !== kind) continue;
    if (Math.hypot(ship.x - p.x, ship.y - p.y) < p.r + 120) return true;
  }
  return false;
}

function onKey(key) {
  if (state.mode === 'title' && (key === 'Enter' || key === ' ')) { startMission(); return; }
  if (state.mode === 'over' && (key === 'r' || key === 'R')) { state = freshState(); state.input = input; applyShot(); return; }
  if (key === 'p' || key === 'P') {
    if (state.mode === 'playing') { state.mode = 'paused'; setStatus('Paused.'); }
    else if (state.mode === 'paused') { state.mode = 'playing'; setStatus('Resumed.'); }
    return;
  }
  if (state.mode !== 'playing') return;
  if (key === 'e' || key === 'E') {
    const near = nearestPlanet(state.ship.x, state.ship.y, 130);
    if (near && !near.scanned && !state.scanning) {
      state.scanning = { planet: near, progress: 0 };
    } else if (near && near.scanned) {
      toast(near.name + ' is already scanned.');
    } else {
      toast('No unscanned world in range — fly closer.');
    }
  }
  if (key === ' ') {
    const near = nearestPlanet(state.ship.x, state.ship.y, 110);
    if (near && near.scanned && !near.harvested && state.harvestCooldown <= 0) {
      state.harvestCooldown = 1;
      state.fuel = Math.max(0, state.fuel - 2);
      harvestPlanet(state, near);
      toast('Harvested ' + near.name + '!');
    } else if (near && !near.scanned) {
      toast('Scan ' + near.name + ' first (E).');
    }
  }
  if (key === 'h' || key === 'H') {
    const st = state.world.station;
    state.target = { x: st.x + 60, y: st.y };
    state.selected = null;
    toast('Autopilot: returning to Hearthgate.');
  }
}

function onClicks() {
  for (const c of state.input.consumeClicks()) {
    if (state.mode === 'title') { startMission(); return; }
    if (state.mode === 'over') return;
    if (state.mode !== 'playing') return;
    const wx = c.x + state.cam.x, wy = c.y + state.cam.y;
    const p = nearestPlanet(wx, wy, 90);
    if (p) {
      state.selected = p;
      state.target = { x: p.x, y: p.y - p.r - 70 };
      toast('Autopilot: flying to ' + p.name + '.');
      return;
    }
    const st = state.world.station;
    if (Math.hypot(wx - st.x, wy - st.y) < st.r + 40) {
      state.target = { x: st.x + 60, y: st.y };
      state.selected = null;
      toast('Autopilot: returning to Hearthgate.');
      return;
    }
    state.target = { x: wx, y: wy };
    state.selected = null;
  }
}

const input = new Input(canvas);
state.input = input;
input.onKey = onKey;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  onClicks();
  update(dt);
  draw(state, score());
  requestAnimationFrame(frame);
}

// ---- Staged states for screenshots: real renders of this same code. ----
function applyShot() {
  const shot = params.get('shot');
  if (!shot) return;
  // Staged states are frozen: the screenshot shows exactly the staged frame.
  if (shot === 'play' || shot === 'scan') state.frozen = true;
  const w = state.world;
  const byId = (id) => w.planets.find((p) => p.id === id);
  if (shot === 'start') {
    state.mode = 'title';
    state.cam = { x: 400, y: 600 };
  } else if (shot === 'play') {
    state.mode = 'playing';
    state.elapsed = 158; state.timeLeft = 142; state.fuel = 62;
    state.resources = { ore: 18, ice: 12, bio: 9, crystal: 0, gas: 16, relic: 0, data: 0 };
    const a = byId('aureline'), f = byId('ferrum'), v = byId('verdant'), h = byId('hollow');
    a.scanned = true; a.harvested = true;
    f.scanned = true; f.harvested = true;
    v.scanned = true;
    h.scanned = true;
    state.stats = { scanned: 4, harvested: 2, discoveries: 4 };
    state.ship = { x: 1300, y: 800, vx: 60, vy: -30, angle: -0.4 };
    state.selected = v;
    state.target = { x: v.x, y: v.y - v.r - 70 };
    state.log = [
      { t: '02:31', text: 'Scanned Hollow Star: Helium Gas x16.' },
      { t: '02:31', text: 'Hollow Star: a banded giant. Scoop helium from its upper clouds.' },
      { t: '01:48', text: 'Harvested Ferrum-9: Iron Ore x18.' },
      { t: '01:12', text: 'Scanned Verdant Shard: Bio Samples x9.' },
      { t: '00:34', text: 'Harvested Aureline: Water Ice x12 (+20 fuel refined).' },
      { t: '00:02', text: 'Survey launched from Hearthgate Station. 5 minutes on the clock.' },
    ];
    state.hint = 'Flying to Verdant Shard. E scans, SPACE harvests, H returns home.';
    state.cam = { x: 700, y: 260 };
  } else if (shot === 'scan') {
    state.mode = 'playing';
    state.elapsed = 96; state.timeLeft = 204; state.fuel = 78;
    state.resources = { ore: 0, ice: 0, bio: 0, crystal: 0, gas: 0, relic: 0, data: 0 };
    const a = byId('aureline'), f = byId('ferrum');
    f.scanned = true;
    state.stats = { scanned: 1, harvested: 0, discoveries: 1 };
    state.ship = { x: 1050, y: 540, vx: 0, vy: 0, angle: -Math.PI / 2 };
    state.selected = a;
    state.scanning = { planet: a, progress: 0.55 };
    state.log = [
      { t: '01:36', text: 'Scanned Ferrum-9: Iron Ore x18.' },
      { t: '01:36', text: 'Ferrum-9: rust-red plains, rich in iron ore. Easy pickings.' },
      { t: '00:02', text: 'Survey launched from Hearthgate Station. 5 minutes on the clock.' },
    ];
    state.hint = 'Scanning Aureline… hold position.';
    state.cam = { x: 420, y: 180 };
  } else if (shot === 'end') {
    state.mode = 'over';
    state.elapsed = 300; state.timeLeft = 0; state.fuel = 41;
    state.resources = { ore: 18, ice: 12, bio: 9, crystal: 8, gas: 16, relic: 1, data: 2 };
    for (const p of w.planets) { p.scanned = true; p.revealed = true; }
    byId('aureline').harvested = true;
    byId('ferrum').harvested = true;
    byId('verdant').harvested = true;
    byId('emberdeep').harvested = true;
    byId('hollow').harvested = true;
    state.stats = { scanned: 7, harvested: 5, discoveries: 7 };
    state.endTitle = 'MISSION COMPLETE';
    state.endLine = 'The survey clock ran out. You charted 7 worlds.';
    state.rank = 'Master Cartographer';
    state.log = [
      { t: '04:41', text: 'Nyx Veil: a veiled archive world. Its data cores are worth a fortune.' },
      { t: '03:58', text: 'The Silent Beacon: an ancient derelict. Its star chart flickers — a hidden world appears!' },
      { t: '03:58', text: 'New contact: Nyx Veil revealed at the far edge of the map.' },
    ];
    state.cam = { x: 660, y: 540 };
  }
}

applyShot();
draw(state, score());
setStatus('Starlight Surveyor loaded. Click or press Enter to launch.');
requestAnimationFrame(frame);
