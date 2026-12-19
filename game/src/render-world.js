// Baylight Rally — the world through the windscreen.
// A hand-rolled perspective camera over a real height field: bay on the
// left, ridge on the right, gorge, harbour, town and one lit strip.

import { RUNWAY, SKY_SCRIPTS } from './config.js';
import { LANDMARKS, boatsOnBay, cellHash, cloudsOverBay, terrainHeight, townHouses } from './terrain.js';

const DEG = Math.PI / 180;
const HOUSES = townHouses();
const BOATS = boatsOnBay();
const CLOUDS = cloudsOverBay();

export function makeCamera(flight, view) {
  const back = view === 'cockpit' ? 0 : 58;
  const up = view === 'cockpit' ? 2.2 : 15;
  const pitch = view === 'cockpit' ? flight.pitch : flight.pitch * 0.55 - 0.045;
  const heading = flight.heading;
  return {
    x: flight.x - Math.sin(heading) * back,
    z: flight.z - Math.cos(heading) * back,
    alt: flight.alt + up,
    heading, pitch,
    roll: view === 'cockpit' ? flight.roll * 0.85 : flight.roll * 0.38,
    fwd: [Math.sin(heading) * Math.cos(pitch), Math.sin(pitch), Math.cos(heading) * Math.cos(pitch)],
    right: [Math.cos(heading), 0, -Math.sin(heading)],
  };
}

export function project(cam, w, h, x, z, alt) {
  const dx = x - cam.x;
  const dy = alt - cam.alt;
  const dz = z - cam.z;
  const cx = dx * cam.right[0] + dz * cam.right[2];
  const cz = dx * cam.fwd[0] + dy * cam.fwd[1] + dz * cam.fwd[2];
  if (cz < 6) return null;
  // up = fwd x right, expanded by hand so the hot path stays allocation-free
  const ux = cam.fwd[1] * cam.right[2] - cam.fwd[2] * cam.right[1];
  const uy = cam.fwd[2] * cam.right[0] - cam.fwd[0] * cam.right[2];
  const uz = cam.fwd[0] * cam.right[1] - cam.fwd[1] * cam.right[0];
  const cy = dx * ux + dy * uy + dz * uz;
  const focal = h * 0.92;
  let sx = w / 2 + (cx / cz) * focal;
  let sy = h * 0.52 - (cy / cz) * focal;
  if (cam.roll) {
    const cos = Math.cos(-cam.roll);
    const sin = Math.sin(-cam.roll);
    const ox = sx - w / 2;
    const oy = sy - h * 0.52;
    sx = w / 2 + ox * cos - oy * sin;
    sy = h * 0.52 + ox * sin + oy * cos;
  }
  return { x: sx, y: sy, depth: cz, scale: focal / cz };
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

export function drawSky(ctx, w, h, flight, mission, time) {
  const sky = SKY_SCRIPTS[mission.timeOfDay];
  const grad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  grad.addColorStop(0, sky.zenith);
  grad.addColorStop(0.62, sky.horizon);
  grad.addColorStop(1, sky.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  // Sun, placed by real azimuth so turning the nose swings it across the glass.
  const rel = ((sky.sunAzimuthDeg - flight.heading / DEG + 540) % 360) - 180;
  if (Math.abs(rel) < 95) {
    const sx = w / 2 + Math.tan(rel * DEG) * h * 0.92;
    const sy = h * 0.52 - Math.tan((sky.sunHeight - flight.pitch) * 0.9) * h * 0.92;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, h * 0.34);
    glow.addColorStop(0, sky.sun);
    glow.addColorStop(0.12, 'rgba(255,240,200,0.75)');
    glow.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - h * 0.34, sy - h * 0.34, h * 0.68, h * 0.68);
    ctx.fillStyle = sky.sun;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(14, h * 0.032), 0, Math.PI * 2);
    ctx.fill();
  }
  if (mission.timeOfDay === 'dusk') {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i++) {
      const sx = cellHash(i, 71) * w;
      const sy = cellHash(i, 73) * h * 0.3;
      ctx.fillRect(sx, sy, 1.6, 1.6);
    }
  }
  return sky;
}

const ROW_DISTANCES = [70, 110, 160, 220, 300, 400, 520, 670, 850, 1060, 1300, 1580, 1900, 2280, 2720, 3250, 3900, 4700, 5700];
const COLS = 34;

export function drawTerrain(ctx, w, h, cam, flight, mission, time) {
  const sky = SKY_SCRIPTS[mission.timeOfDay];
  const fwdX = Math.sin(cam.heading);
  const fwdZ = Math.cos(cam.heading);
  const rightX = Math.cos(cam.heading);
  const rightZ = -Math.sin(cam.heading);
  const rows = ROW_DISTANCES.map((dist) => {
    const halfWidth = 240 + dist * 0.95;
    const pts = [];
    for (let c = 0; c <= COLS; c++) {
      const lat = -halfWidth + (2 * halfWidth * c) / COLS;
      const x = flight.x + fwdX * dist + rightX * lat;
      const z = flight.z + fwdZ * dist + rightZ * lat;
      const height = terrainHeight(x, z);
      pts.push({ x, z, height, p: project(cam, w, h, x, z, Math.max(height, 0)) });
    }
    return { dist, pts };
  });

  for (let r = rows.length - 2; r >= 0; r--) {
    const near = rows[r];
    const far = rows[r + 1];
    for (let c = 0; c < COLS; c++) {
      const a = near.pts[c];
      const b = near.pts[c + 1];
      const d = far.pts[c + 1];
      const e = far.pts[c];
      if (!a.p || !b.p || !d.p || !e.p) continue;
      const midH = (a.height + b.height + d.height + e.height) / 4;
      const cell = cellHash(Math.round(a.x / 160), Math.round(a.z / 160));
      let colour;
      if (midH < 1.5) {
        const sparkle = 0.92 + 0.16 * Math.sin(time * 1.7 + a.x * 0.02 + a.z * 0.013) + cell * 0.08;
        colour = shade(sky.sea, sparkle);
      } else if (midH < 7) {
        colour = shade(sky.sand, 0.9 + cell * 0.16);
      } else if (midH > 205) {
        colour = shade(sky.rock, 0.82 + cell * 0.3);
      } else {
        const base = midH > 95 ? sky.grassHigh : sky.grassLow;
        const slope = Math.min(0.34, Math.abs(b.height - a.height) / 130);
        colour = shade(base, 0.86 + cell * 0.24 - slope);
      }
      // Distance haze keeps the far ridge honest instead of neon.
      const hazeMix = Math.min(0.62, near.dist / 6500);
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y);
      ctx.lineTo(b.p.x, b.p.y);
      ctx.lineTo(d.p.x, d.p.y);
      ctx.lineTo(e.p.x, e.p.y);
      ctx.closePath();
      ctx.fill();
      if (hazeMix > 0.04) {
        ctx.fillStyle = sky.haze.replace(/[\d.]+\)$/, `${(hazeMix * 0.55).toFixed(3)})`);
        ctx.fill();
      }
    }
  }
  drawTrees(ctx, w, h, cam, flight, mission);
}

function drawTrees(ctx, w, h, cam, flight, mission) {
  const step = 150;
  const baseIx = Math.round(flight.x / step);
  const baseIz = Math.round(flight.z / step);
  const trees = [];
  for (let ix = baseIx - 9; ix <= baseIx + 9; ix++) {
    for (let iz = baseIz - 9; iz <= baseIz + 9; iz++) {
      if (cellHash(ix, iz) < 0.52) continue;
      const x = ix * step + cellHash(ix, iz + 40) * 90;
      const z = iz * step + cellHash(ix + 40, iz) * 90;
      const height = terrainHeight(x, z);
      if (height < 8 || height > 190) continue;
      const p = project(cam, w, h, x, z, height);
      if (p && p.depth > 90 && p.depth < 2400) trees.push({ p, height });
    }
  }
  trees.sort((a, b) => b.p.depth - a.p.depth);
  const dark = mission.timeOfDay === 'dusk' ? '#1e4630' : '#2c6b3c';
  for (const { p } of trees) {
    const s = Math.max(2, Math.min(26, p.scale * 13));
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - s * 1.7);
    ctx.lineTo(p.x - s * 0.55, p.y);
    ctx.lineTo(p.x + s * 0.55, p.y);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawRunway(ctx, w, h, cam, mission, time) {
  const hw = RUNWAY.widthMetres / 2;
  const hl = RUNWAY.lengthMetres / 2;
  const corners = [
    [RUNWAY.centreX - hw, RUNWAY.centreZ - hl], [RUNWAY.centreX + hw, RUNWAY.centreZ - hl],
    [RUNWAY.centreX + hw, RUNWAY.centreZ + hl], [RUNWAY.centreX - hw, RUNWAY.centreZ + hl],
  ].map(([x, z]) => project(cam, w, h, x, z, RUNWAY.elevationMetres + 0.4));
  if (corners.some((p) => !p)) return;
  const depth = corners[0].depth;
  if (depth > 6500) return;
  ctx.fillStyle = mission.timeOfDay === 'dusk' ? '#2b2f38' : '#3a4048';
  ctx.beginPath();
  corners.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  // Centreline dashes, threshold piano keys and edge lights that wake at dusk.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = Math.max(1, Math.min(7, corners[0].scale * 1.4));
  for (let i = 0; i < 12; i++) {
    const z0 = RUNWAY.centreZ - hl + 70 + i * 78;
    const a = project(cam, w, h, RUNWAY.centreX, z0, RUNWAY.elevationMetres + 0.7);
    const b = project(cam, w, h, RUNWAY.centreX, z0 + 38, RUNWAY.elevationMetres + 0.7);
    if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  for (let i = -3; i <= 3; i++) {
    if (!i) continue;
    const a = project(cam, w, h, RUNWAY.centreX + i * 6, RUNWAY.centreZ - hl + 12, RUNWAY.elevationMetres + 0.7);
    const b = project(cam, w, h, RUNWAY.centreX + i * 6, RUNWAY.centreZ - hl + 58, RUNWAY.elevationMetres + 0.7);
    if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  const lit = mission.timeOfDay === 'dusk';
  for (let i = 0; i <= 16; i++) {
    const z = RUNWAY.centreZ - hl + (RUNWAY.lengthMetres * i) / 16;
    for (const side of [-1, 1]) {
      const p = project(cam, w, h, RUNWAY.centreX + side * (hw + 3), z, RUNWAY.elevationMetres + 1.4);
      if (!p) continue;
      ctx.fillStyle = lit ? '#ffd27a' : '#f4f7f9';
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.2, Math.min(6, p.scale * 1.5)), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // PAPI-style approach lights: two white, two red when you are on the slope.
  for (let i = 0; i < 4; i++) {
    const p = project(cam, w, h, RUNWAY.centreX - hw - 14 - i * 7, RUNWAY.centreZ - hl + 120, RUNWAY.elevationMetres + 2);
    if (!p) continue;
    ctx.fillStyle = i < 2 ? '#ffffff' : '#ff4b3e';
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1.6, Math.min(7, p.scale * 1.8)), 0, Math.PI * 2);
    ctx.fill();
  }
  void time;
}

export function drawRings(ctx, w, h, cam, sortie, time) {
  const ordered = sortie.rings
    .map((ring, i) => ({ ring, i, p: project(cam, w, h, ring.x, ring.z, ring.alt) }))
    .filter((e) => e.p && e.p.depth < 5200 && (e.ring.state === 'waiting' || e.p.depth > 380))
    .sort((a, b) => b.p.depth - a.p.depth);
  for (const { ring, i, p } of ordered) {
    const active = i === sortie.ringIndex;
    const done = ring.state === 'threaded';
    const missed = ring.state === 'missed';
    const pulse = active ? 1 + Math.sin(time * 4.2) * 0.035 : 1;
    const rightX = Math.cos(ring.heading);
    const rightZ = -Math.sin(ring.heading);
    ctx.beginPath();
    let started = false;
    for (let s = 0; s <= 40; s++) {
      const a = (s / 40) * Math.PI * 2;
      const x = ring.x + rightX * Math.cos(a) * ring.radius * pulse;
      const z = ring.z + rightZ * Math.cos(a) * ring.radius * pulse;
      const alt = ring.alt + Math.sin(a) * ring.radius * pulse;
      const q = project(cam, w, h, x, z, alt);
      if (!q) { started = false; continue; }
      if (!started) { ctx.moveTo(q.x, q.y); started = true; } else ctx.lineTo(q.x, q.y);
    }
    ctx.strokeStyle = done ? 'rgba(94,234,160,0.85)' : missed ? 'rgba(160,170,180,0.45)' : active ? '#ffd23e' : 'rgba(255,210,62,0.55)';
    ctx.lineWidth = Math.max(2, Math.min(15, p.scale * (active ? 3.4 : 2.2)));
    ctx.shadowColor = active ? 'rgba(255,190,40,0.9)' : 'transparent';
    ctx.shadowBlur = active ? 18 : 0;
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (active && p.depth < 2600) {
      // Centre jewel + number flag: the target reads at a glance, even shrunk.
      ctx.fillStyle = '#fff7d6';
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(2.5, Math.min(9, p.scale * 2)), 0, Math.PI * 2);
      ctx.fill();
      const flagY = p.y - ring.radius * p.scale - 16;
      ctx.fillStyle = 'rgba(10,24,38,0.82)';
      const label = `RING ${i + 1}/${sortie.rings.length}`;
      ctx.font = `700 ${Math.max(12, Math.min(22, p.scale * 7))}px system-ui, sans-serif`;
      const tw = ctx.measureText(label).width;
      ctx.fillRect(p.x - tw / 2 - 9, flagY - 17, tw + 18, 25);
      ctx.fillStyle = '#ffd23e';
      ctx.textAlign = 'center';
      ctx.fillText(label, p.x, flagY);
    }
  }
}

export function drawLandmarks(ctx, w, h, cam, mission, time) {
  const items = [];
  for (const mark of LANDMARKS) {
    const base = Math.max(terrainHeight(mark.x, mark.z), 0);
    const p = project(cam, w, h, mark.x, mark.z, base);
    if (p && p.depth < 5200) items.push({ mark, p, base });
  }
  for (const house of HOUSES) {
    const base = terrainHeight(house.x, house.z);
    const p = project(cam, w, h, house.x, house.z, base);
    if (p && p.depth > 120 && p.depth < 3400) items.push({ mark: { kind: 'house', ...house }, p, base });
  }
  for (const boat of BOATS) {
    const p = project(cam, w, h, boat.x, boat.z, 0);
    if (p && p.depth > 160 && p.depth < 4200) items.push({ mark: { kind: 'boat', ...boat }, p, base: 0 });
  }
  items.sort((a, b) => b.p.depth - a.p.depth);
  for (const { mark, p, base } of items) {
    const s = p.scale;
    if (mark.kind === 'lighthouse') {
      const towerH = 42 * s;
      ctx.fillStyle = '#f2f4f6';
      ctx.fillRect(p.x - 3.2 * s, p.y - towerH, 6.4 * s, towerH);
      ctx.fillStyle = '#d8433a';
      ctx.fillRect(p.x - 3.2 * s, p.y - towerH * 0.72, 6.4 * s, towerH * 0.18);
      ctx.fillRect(p.x - 3.2 * s, p.y - towerH * 0.38, 6.4 * s, towerH * 0.18);
      const lampY = p.y - towerH - 3 * s;
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath(); ctx.arc(p.x, lampY, Math.max(2, 3.4 * s), 0, Math.PI * 2); ctx.fill();
      if (mission.timeOfDay === 'dusk') {
        const sweep = Math.sin(time * 0.9 + mark.z) * 130 * s;
        const beam = ctx.createLinearGradient(p.x, lampY, p.x + sweep, lampY + 16 * s);
        beam.addColorStop(0, 'rgba(255,220,120,0.5)');
        beam.addColorStop(1, 'rgba(255,220,120,0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(p.x, lampY);
        ctx.lineTo(p.x + sweep, lampY + 6 * s);
        ctx.lineTo(p.x + sweep, lampY + 26 * s);
        ctx.closePath(); ctx.fill();
      }
    } else if (mark.kind === 'turbine') {
      const mastH = 58 * s;
      ctx.strokeStyle = '#eef3f6';
      ctx.lineWidth = Math.max(1, 2.2 * s);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - mastH); ctx.stroke();
      const hubY = p.y - mastH;
      for (let b = 0; b < 3; b++) {
        const a = time * 1.6 + (b * Math.PI * 2) / 3 + mark.x;
        ctx.beginPath();
        ctx.moveTo(p.x, hubY);
        ctx.lineTo(p.x + Math.cos(a) * 26 * s, hubY + Math.sin(a) * 26 * s);
        ctx.stroke();
      }
    } else if (mark.kind === 'house') {
      const bw = mark.w * s;
      const bh = bw * 0.62;
      ctx.fillStyle = mark.tone > 0.5 ? '#e8ddc8' : '#d8c9ae';
      ctx.fillRect(p.x - bw / 2, p.y - bh, bw, bh);
      ctx.fillStyle = mark.tone > 0.35 ? '#a8503c' : '#7a5a44';
      ctx.beginPath();
      ctx.moveTo(p.x - bw * 0.58, p.y - bh);
      ctx.lineTo(p.x, p.y - bh - bw * 0.42);
      ctx.lineTo(p.x + bw * 0.58, p.y - bh);
      ctx.closePath(); ctx.fill();
      if (mission.timeOfDay === 'dusk' && bw > 7) {
        ctx.fillStyle = '#ffd98a';
        ctx.fillRect(p.x - bw * 0.28, p.y - bh * 0.62, bw * 0.18, bh * 0.3);
        ctx.fillRect(p.x + bw * 0.12, p.y - bh * 0.62, bw * 0.18, bh * 0.3);
      }
    } else if (mark.kind === 'boat') {
      const bw = 26 * s;
      ctx.fillStyle = '#274b63';
      ctx.beginPath();
      ctx.moveTo(p.x - bw / 2, p.y);
      ctx.lineTo(p.x + bw / 2, p.y);
      ctx.lineTo(p.x + bw * 0.32, p.y + bw * 0.2);
      ctx.lineTo(p.x - bw * 0.32, p.y + bw * 0.2);
      ctx.closePath(); ctx.fill();
      if (mark.sail) {
        ctx.fillStyle = 'rgba(255,255,255,0.94)';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - bw * 0.95);
        ctx.lineTo(p.x, p.y - bw * 0.08);
        ctx.lineTo(p.x + bw * 0.52, p.y - bw * 0.08);
        ctx.closePath(); ctx.fill();
      }
    } else if (mark.kind === 'bridge') {
      const deckY = p.y - 34 * s;
      ctx.strokeStyle = '#dfe7ec';
      ctx.lineWidth = Math.max(1.4, 3 * s);
      ctx.beginPath(); ctx.moveTo(p.x - 260 * s, deckY + 22 * s); ctx.lineTo(p.x + 260 * s, deckY - 8 * s); ctx.stroke();
      for (const off of [-150, 0, 150]) {
        ctx.beginPath();
        ctx.moveTo(p.x + off * s, p.y);
        ctx.lineTo(p.x + off * s, deckY - 44 * s);
        ctx.stroke();
      }
    }
    void base;
  }
}

export function drawClouds(ctx, w, h, cam, mission) {
  const sorted = CLOUDS
    .map((cloud) => ({ cloud, p: project(cam, w, h, cloud.x, cloud.z, cloud.alt) }))
    .filter((e) => e.p && e.p.depth > 500 && e.p.depth < 7000)
    .sort((a, b) => b.p.depth - a.p.depth);
  for (const { cloud, p } of sorted) {
    const r = cloud.size * p.scale * 0.5;
    if (r < 8) continue;
    ctx.fillStyle = mission.timeOfDay === 'dusk' ? 'rgba(255,183,140,0.5)' : 'rgba(255,255,255,0.78)';
    for (const [ox, oy, rr] of [[-0.7, 0.12, 0.62], [0, -0.14, 0.9], [0.72, 0.1, 0.66], [0.25, 0.22, 0.7]]) {
      ctx.beginPath();
      ctx.ellipse(p.x + ox * r, p.y + oy * r * 0.5, rr * r, rr * r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawAircraftShadow(ctx, w, h, cam, flight) {
  const ground = Math.max(terrainHeight(flight.x, flight.z), 0);
  const p = project(cam, w, h, flight.x, flight.z, ground + 0.5);
  if (!p || p.depth > 900) return;
  const clearance = Math.max(0, flight.alt - ground);
  const alpha = Math.max(0, 0.4 - clearance / 900);
  if (alpha <= 0.01) return;
  const s = p.scale * 11;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(-flight.roll * 0.4);
  ctx.fillStyle = `rgba(8,20,28,${alpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 1.9, s * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
