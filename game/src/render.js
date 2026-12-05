// Starlight Surveyor — all canvas drawing: space, planets, ship, HUD, log, screens.
// Everything is drawn with plain canvas shapes and gradients; no image assets.

import { RESOURCE_INFO, SCORE_TARGET, visiblePlanets } from './world.js';

const VIEW_W = 1280;
const VIEW_H = 720;
const PANEL = 'rgba(6, 12, 26, 0.78)';
const PANEL_LINE = 'rgba(120, 180, 255, 0.35)';
const TEXT = '#dfe9ff';
const DIM = '#8fa3c8';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || 'rgba(255,255,255,0.12)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x, y, Math.max(h, w * Math.max(0, Math.min(1, frac))), h, h / 2);
  ctx.fill();
}

function drawPlanet(ctx, p, time) {
  const g = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.1, p.x, p.y, p.r);
  g.addColorStop(0, p.color);
  g.addColorStop(1, p.color2);
  ctx.save();
  ctx.shadowColor = p.color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (const c of p.craters) {
    ctx.beginPath();
    ctx.arc(p.x + c.dx, p.y + c.dy, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.ring) {
    ctx.save();
    ctx.strokeStyle = 'rgba(220, 190, 255, 0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.r * 1.7, p.r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (p.hazard === 'heat') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 110, 60, ' + (0.35 + 0.2 * Math.sin(time * 3)) + ')';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (p.scanned && !p.harvested) {
    ctx.save();
    ctx.strokeStyle = 'rgba(110, 240, 200, 0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 8, time * 0.5, time * 0.5 + Math.PI * 1.5);
    ctx.stroke();
    ctx.restore();
  }
  if (p.harvested) {
    ctx.save();
    ctx.strokeStyle = 'rgba(160, 170, 190, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#9fb2d8';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DEPLETED', p.x, p.y - p.r - 14);
    ctx.restore();
  }
  ctx.fillStyle = TEXT;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(p.name, p.x, p.y + p.r + 18);
  ctx.fillStyle = DIM;
  ctx.font = '11px sans-serif';
  ctx.fillText(p.kind, p.x, p.y + p.r + 33);
}

function drawStation(ctx, s, time) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(time * 0.15);
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, s.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#c9a23a';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * s.r, Math.sin(a) * s.r, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.rotate(-time * 0.15);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = TEXT;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(s.name, s.x, s.y + s.r + 18);
  ctx.fillStyle = DIM;
  ctx.font = '11px sans-serif';
  ctx.fillText('Home — dock to refuel', s.x, s.y + s.r + 33);
}

function drawShip(ctx, ship, thrusting, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (thrusting) {
    const fl = 14 + Math.sin(time * 30) * 5;
    const fg = ctx.createLinearGradient(-10, 0, -10 - fl, 0);
    fg.addColorStop(0, 'rgba(255, 200, 80, 0.95)');
    fg.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-10 - fl, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.shadowColor = '#7fd4ff';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#e8f2ff';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#2f6fb2';
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state, score) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, 12, 10, 560, 54, 10);
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.stroke();
  ctx.fillStyle = TEXT;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FUEL', 26, 30);
  bar(ctx, 78, 19, 150, 14, state.fuel / 100, state.fuel < 25 ? '#ff6a5c' : '#4ec9ff', 'rgba(255,255,255,0.12)');
  ctx.fillText(Math.round(state.fuel) + '%', 236, 30);
  ctx.fillText('TIME', 300, 30);
  const t = Math.max(0, Math.ceil(state.timeLeft));
  ctx.fillStyle = t < 30 ? '#ff8a7a' : TEXT;
  ctx.fillText(String(Math.floor(t / 60)) + ':' + String(t % 60).padStart(2, '0'), 352, 30);
  ctx.fillStyle = TEXT;
  ctx.fillText('SCORE', 430, 30);
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(String(score) + ' / ' + SCORE_TARGET, 492, 30);
  ctx.fillStyle = DIM;
  ctx.font = '11px sans-serif';
  ctx.fillText('Reach ' + SCORE_TARGET + ' survey points, then dock at Hearthgate.', 26, 53);

  // Resources panel (left)
  ctx.fillStyle = PANEL;
  roundRect(ctx, 12, 74, 208, 182, 10);
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.stroke();
  ctx.fillStyle = TEXT;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('RESOURCES', 26, 96);
  let y = 118;
  ctx.font = '13px sans-serif';
  for (const key of Object.keys(RESOURCE_INFO)) {
    const info = RESOURCE_INFO[key];
    ctx.fillStyle = info.color;
    ctx.beginPath();
    ctx.arc(32, y - 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = TEXT;
    ctx.fillText(info.name, 46, y);
    ctx.textAlign = 'right';
    ctx.fillText(String(state.resources[key]), 206, y);
    ctx.textAlign = 'left';
    y += 20;
  }

  // Discovery log (right)
  ctx.fillStyle = PANEL;
  roundRect(ctx, 1012, 74, 256, 300, 10);
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.stroke();
  ctx.fillStyle = TEXT;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('DISCOVERY LOG', 1026, 96);
  ctx.font = '12px sans-serif';
  let ly = 118;
  const shown = state.log.slice(0, 9);
  if (shown.length === 0) {
    ctx.fillStyle = DIM;
    ctx.fillText('No discoveries yet.', 1026, ly);
    ctx.fillText('Fly to a planet and', 1026, ly + 18);
    ctx.fillText('press E to scan it.', 1026, ly + 36);
  }
  for (const entry of shown) {
    ctx.fillStyle = '#6af2e0';
    ctx.fillText(entry.t, 1026, ly);
    ctx.fillStyle = TEXT;
    ly = wrapText(ctx, entry.text, 1072, ly, 182, 15) + 19;
    if (ly > 350) break;
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, 12, VIEW_H - 44, 720, 32, 10);
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.stroke();
  ctx.fillStyle = TEXT;
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.hint, 26, VIEW_H - 23);
  if (state.selected) {
    const p = state.selected;
    ctx.fillStyle = PANEL;
    roundRect(ctx, 744, VIEW_H - 108, 524, 96, 10);
    ctx.fill();
    ctx.strokeStyle = PANEL_LINE;
    ctx.stroke();
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(772, VIEW_H - 78, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = TEXT;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(p.name + ' — ' + p.kind, 798, VIEW_H - 84);
    ctx.fillStyle = DIM;
    ctx.font = '12px sans-serif';
    const status = p.harvested ? 'Depleted' : p.scanned ? 'Scanned — ' + RESOURCE_INFO[p.res].name + ' x' + p.amount : 'Unscanned — fly close and press E';
    ctx.fillText(status, 798, VIEW_H - 64);
    if (p.hazardText) ctx.fillText(p.hazardText, 798, VIEW_H - 46);
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(p.scanned ? (p.harvested ? '' : 'SPACE — Harvest') : 'E — Scan', 798, VIEW_H - 28);
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STARLIGHT SURVEYOR', VIEW_W / 2, 220);
  ctx.fillStyle = TEXT;
  ctx.font = '20px sans-serif';
  ctx.fillText('Chart a new star system. Scan its worlds. Bring the survey home.', VIEW_W / 2, 262);
  ctx.fillStyle = DIM;
  ctx.font = '16px sans-serif';
  ctx.fillText('WASD / Arrows — thrust      Click a planet — autopilot there', VIEW_W / 2, 330);
  ctx.fillText('E — scan a nearby planet      SPACE — harvest      H — return home', VIEW_W / 2, 358);
  ctx.fillText('Fuel and time are limited. Ice refines into fuel. Dock at Hearthgate to refuel.', VIEW_W / 2, 386);
  ctx.fillStyle = '#6af2e0';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Click or press ENTER to launch', VIEW_W / 2, 450);
  ctx.fillStyle = DIM;
  ctx.font = '13px sans-serif';
  ctx.fillText('Goal: ' + SCORE_TARGET + ' survey points before the mission clock runs out.', VIEW_W / 2, 490);
}

function drawEnd(ctx, state, score) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.endTitle, VIEW_W / 2, 180);
  ctx.fillStyle = TEXT;
  ctx.font = '19px sans-serif';
  ctx.fillText(state.endLine, VIEW_W / 2, 224);
  ctx.fillStyle = DIM;
  ctx.font = '16px sans-serif';
  ctx.fillText('Planets scanned: ' + state.stats.scanned + '    Harvested: ' + state.stats.harvested + '    Discoveries: ' + state.stats.discoveries, VIEW_W / 2, 280);
  let y = 322;
  ctx.font = '16px sans-serif';
  for (const key of Object.keys(RESOURCE_INFO)) {
    if (state.resources[key] <= 0) continue;
    ctx.fillStyle = RESOURCE_INFO[key].color;
    ctx.fillText('●', VIEW_W / 2 - 130, y);
    ctx.fillStyle = TEXT;
    ctx.textAlign = 'left';
    ctx.fillText(RESOURCE_INFO[key].name + '  x' + state.resources[key], VIEW_W / 2 - 110, y);
    ctx.textAlign = 'center';
    y += 26;
  }
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Final score: ' + score + '  —  ' + state.rank, VIEW_W / 2, y + 22);
  ctx.fillStyle = '#6af2e0';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Press R to fly again', VIEW_W / 2, y + 66);
}

export function draw(state, score) {
  const ctx = state.ctx;
  const time = state.time;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, '#070b1d');
  bg.addColorStop(1, '#0a1030');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(-state.cam.x, -state.cam.y);
  for (const n of state.world.nebulas) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of state.world.stars) {
    const a = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.8 + s.tw));
    ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Asteroid belt
  ctx.fillStyle = '#8a7a68';
  for (const a of state.world.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot);
    ctx.beginPath();
    ctx.moveTo(-a.r, -a.r * 0.4);
    ctx.lineTo(-a.r * 0.3, -a.r);
    ctx.lineTo(a.r, -a.r * 0.5);
    ctx.lineTo(a.r * 0.7, a.r * 0.7);
    ctx.lineTo(-a.r * 0.6, a.r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  drawStation(ctx, state.world.station, time);
  for (const p of visiblePlanets(state.world)) drawPlanet(ctx, p, time);
  // Autopilot path
  if (state.target && state.mode === 'playing') {
    ctx.save();
    ctx.strokeStyle = 'rgba(110, 240, 200, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(state.ship.x, state.ship.y);
    ctx.lineTo(state.target.x, state.target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#6af2e0';
    ctx.beginPath();
    ctx.arc(state.target.x, state.target.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Scan ring
  if (state.scanning) {
    const p = state.scanning.planet;
    const prog = state.scanning.progress;
    ctx.save();
    ctx.strokeStyle = 'rgba(110, 240, 200, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 10 + prog * 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#6af2e0';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SCANNING ' + Math.round(prog * 100) + '%', p.x, p.y - p.r - 26);
    ctx.restore();
  }
  drawShip(ctx, state.ship, state.thrusting, time);
  // Docked glow
  if (state.docked) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 215, 106, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(state.world.station.x, state.world.station.y, state.world.station.r + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  drawHud(ctx, state, score);
  drawBottomBar(ctx, state);
  if (state.message) {
    ctx.fillStyle = 'rgba(6, 12, 26, 0.85)';
    roundRect(ctx, VIEW_W / 2 - 260, 84, 520, 34, 8);
    ctx.fill();
    ctx.strokeStyle = PANEL_LINE;
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW_W / 2, 106);
  }
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'paused') {
    ctx.fillStyle = 'rgba(3, 6, 16, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = TEXT;
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to resume', VIEW_W / 2, VIEW_H / 2);
  }
  if (state.mode === 'over') drawEnd(ctx, state, score);
}
