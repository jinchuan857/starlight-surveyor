// Starlight Surveyor — world data and rules.
// A hand-placed star system: seven worlds, one home station, one hidden world.
// Every planet holds one resource, one discovery, and a reason to visit it.

export const WORLD_W = 2600;
export const WORLD_H = 1800;
export const MISSION_TIME = 300;
export const MAX_FUEL = 100;
export const SCORE_TARGET = 100;

export const RESOURCE_INFO = {
  ore:     { name: 'Iron Ore',    color: '#d08a4e', points: 1 },
  ice:     { name: 'Water Ice',   color: '#7fd4ff', points: 1 },
  bio:     { name: 'Bio Samples', color: '#7fe08a', points: 2 },
  crystal: { name: 'Ember Crystal', color: '#ff7a5c', points: 3 },
  gas:     { name: 'Helium Gas',  color: '#c9a7ff', points: 1 },
  relic:   { name: 'Relics',      color: '#ffd76a', points: 10 },
  data:    { name: 'Data Cores',  color: '#6af2e0', points: 15 },
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makePlanet(def) {
  return {
    id: def.id, name: def.name, kind: def.kind,
    x: def.x, y: def.y, r: def.r,
    color: def.color, color2: def.color2,
    res: def.res, amount: def.amount,
    hazard: def.hazard || null, hazardText: def.hazardText || '',
    discovery: def.discovery, hidden: !!def.hidden,
    scanned: false, harvested: false, revealed: !def.hidden,
    craters: [], ring: !!def.ring,
  };
}

export function createWorld(seed) {
  const rand = mulberry32(seed);
  const planets = [
    makePlanet({ id: 'aureline', name: 'Aureline', kind: 'Ice World', x: 1050, y: 420, r: 46,
      color: '#bfe9ff', color2: '#4d8fd1', res: 'ice', amount: 12,
      discovery: 'Aureline: frozen seas. Ice refines into fuel — a lifeline out here.' }),
    makePlanet({ id: 'ferrum', name: 'Ferrum-9', kind: 'Iron World', x: 1500, y: 1050, r: 54,
      color: '#e0a06a', color2: '#7a4a26', res: 'ore', amount: 18,
      discovery: 'Ferrum-9: rust-red plains, rich in iron ore. Easy pickings.' }),
    makePlanet({ id: 'verdant', name: 'Verdant Shard', kind: 'Jungle Moon', x: 2050, y: 500, r: 40,
      color: '#8fe08a', color2: '#2e7a44', res: 'bio', amount: 9,
      discovery: 'Verdant Shard: a breathing jungle moon. Bio samples glow in the dark.' }),
    makePlanet({ id: 'beacon', name: 'The Silent Beacon', kind: 'Derelict', x: 2150, y: 1250, r: 22,
      color: '#e8d27a', color2: '#8a6d1f', res: 'relic', amount: 1,
      discovery: 'The Silent Beacon: an ancient derelict. Its star chart flickers — a hidden world appears on the map!' }),
    makePlanet({ id: 'emberdeep', name: 'Emberdeep', kind: 'Volcanic World', x: 900, y: 1450, r: 48,
      color: '#ff8a5c', color2: '#7a1f0d', res: 'crystal', amount: 8,
      hazard: 'heat', hazardText: 'Heat shimmer: Emberdeep burns fuel twice as fast up close.',
      discovery: 'Emberdeep: rivers of lava, ember crystals in the ash. Hot, rich, dangerous.' }),
    makePlanet({ id: 'hollow', name: 'Hollow Star', kind: 'Gas Giant', x: 2400, y: 900, r: 70,
      color: '#d9b8ff', color2: '#6a4a9e', res: 'gas', amount: 16, ring: true,
      hazard: 'storm', hazardText: 'Storm bands: Hollow Star drags your ship sideways.',
      discovery: 'Hollow Star: a banded giant. Scoop helium from its upper clouds.' }),
    makePlanet({ id: 'nyx', name: 'Nyx Veil', kind: 'Hidden World', x: 400, y: 350, r: 34,
      color: '#6af2e0', color2: '#0f5a52', res: 'data', amount: 2, hidden: true,
      discovery: 'Nyx Veil: a veiled archive world. Its data cores are worth a fortune.' }),
  ];
  for (const p of planets) {
    const n = 5 + Math.floor(rand() * 4);
    for (let i = 0; i < n; i++) {
      p.craters.push({
        dx: (rand() - 0.5) * p.r * 1.2, dy: (rand() - 0.5) * p.r * 1.2,
        r: p.r * (0.08 + rand() * 0.14),
      });
    }
  }
  const stars = [];
  for (let i = 0; i < 240; i++) {
    stars.push({ x: rand() * WORLD_W, y: rand() * WORLD_H, r: 0.5 + rand() * 1.6, tw: rand() * Math.PI * 2 });
  }
  const nebulas = [
    { x: 700, y: 600, r: 520, color: 'rgba(80, 60, 160, 0.20)' },
    { x: 2100, y: 1400, r: 480, color: 'rgba(20, 120, 110, 0.16)' },
    { x: 1400, y: 300, r: 420, color: 'rgba(160, 60, 90, 0.14)' },
  ];
  const asteroids = [];
  for (let i = 0; i < 26; i++) {
    const t = rand();
    asteroids.push({
      x: 300 + t * 2000 + (rand() - 0.5) * 160,
      y: 250 + t * 1300 + (rand() - 0.5) * 160,
      r: 7 + rand() * 12, vx: (rand() - 0.5) * 6, vy: (rand() - 0.5) * 6,
      rot: rand() * Math.PI * 2, vr: (rand() - 0.5) * 0.4,
    });
  }
  return {
    seed, planets, stars, nebulas, asteroids,
    station: { name: 'Hearthgate Station', x: 500, y: 900, r: 26 },
  };
}

export function visiblePlanets(world) {
  return world.planets.filter((p) => p.revealed);
}

export function computeScore(resources, discoveries) {
  let s = 0;
  for (const key of Object.keys(resources)) {
    s += resources[key] * RESOURCE_INFO[key].points;
  }
  return s + discoveries * 5;
}

export function addLog(state, text) {
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60);
  const stamp = String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  state.log.unshift({ t: stamp, text });
  if (state.log.length > 40) state.log.length = 40;
}

export function scanPlanet(state, planet) {
  planet.scanned = true;
  state.stats.scanned += 1;
  state.stats.discoveries += 1;
  addLog(state, 'Scanned ' + planet.name + ': ' + RESOURCE_INFO[planet.res].name + ' x' + planet.amount + '.');
  addLog(state, planet.discovery);
  if (planet.id === 'beacon') {
    const nyx = state.world.planets.find((p) => p.id === 'nyx');
    if (nyx && !nyx.revealed) {
      nyx.revealed = true;
      addLog(state, 'New contact: Nyx Veil revealed at the far edge of the map.');
    }
  }
  if (planet.hazard === 'heat') addLog(state, 'Warning: ' + planet.hazardText);
  if (planet.hazard === 'storm') addLog(state, 'Warning: ' + planet.hazardText);
}

export function harvestPlanet(state, planet) {
  planet.harvested = true;
  state.stats.harvested += 1;
  state.resources[planet.res] += planet.amount;
  if (planet.res === 'ice') {
    state.fuel = Math.min(MAX_FUEL, state.fuel + 20);
    addLog(state, 'Harvested ' + planet.name + ': Water Ice x' + planet.amount + ' (+20 fuel refined).');
  } else {
    addLog(state, 'Harvested ' + planet.name + ': ' + RESOURCE_INFO[planet.res].name + ' x' + planet.amount + '.');
  }
  const types = Object.keys(state.resources).filter((k) => state.resources[k] > 0).length;
  if (types === 3 && !state.flags.tradeRoute) {
    state.flags.tradeRoute = true;
    addLog(state, 'Survey note: three resource types logged — a trade route is forming.');
  }
}
