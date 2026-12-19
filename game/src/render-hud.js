// Baylight Rally — heads-up display and the paper that frames a sortie.
// Altitude, speed and heading are never more than a glance away; the
// briefing sells the mission and the debrief settles the argument.

import { CONTROLS_LINE, MISSIONS, RUNWAY } from './config.js';
import { activeRing, bearingToDeg, distanceToRing } from './course.js';
import { groundClearance, headingDegOf } from './flight-model.js';
import { coastXAt } from './terrain.js';

function panel(ctx, x, y, w, h, radius = 14) {
  ctx.fillStyle = 'rgba(8,20,32,0.72)';
  ctx.strokeStyle = 'rgba(150,200,235,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
}

function bigReadout(ctx, x, y, label, value, unit, warn = false) {
  panel(ctx, x, y, 150, 74);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fc6e2';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(label, x + 14, y + 22);
  ctx.fillStyle = warn ? '#ff6b5e' : '#ffffff';
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(value, x + 13, y + 58);
  const vw = ctx.measureText(value).width;
  ctx.fillStyle = '#9fc6e2';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(unit, x + 19 + vw, y + 58);
}

export function drawCompassTape(ctx, w, flight) {
  const tapeW = Math.min(520, w * 0.44);
  const x = (w - tapeW) / 2;
  panel(ctx, x, 14, tapeW, 52, 12);
  const heading = headingDegOf(flight);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 4, 16, tapeW - 8, 48, 10);
  ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -70; d <= 70; d += 5) {
    const deg = Math.round((heading + d) / 5) * 5;
    const offset = ((deg - heading + 540) % 360) - 180;
    const sx = w / 2 + (offset / 70) * (tapeW / 2);
    const shown = ((deg % 360) + 360) % 360;
    const cardinal = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[shown];
    ctx.strokeStyle = cardinal ? '#ffd23e' : 'rgba(200,225,245,0.65)';
    ctx.lineWidth = cardinal ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, 52);
    ctx.lineTo(sx, cardinal ? 38 : 45);
    ctx.stroke();
    if (cardinal || shown % 30 === 0) {
      ctx.fillStyle = cardinal ? '#ffd23e' : '#cfe0ee';
      ctx.font = `800 ${cardinal ? 19 : 14}px system-ui, sans-serif`;
      ctx.fillText(cardinal || String(shown / 10).padStart(2, '0'), sx, 34);
    }
  }
  ctx.restore();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(w / 2, 70);
  ctx.lineTo(w / 2 - 9, 56);
  ctx.lineTo(w / 2 + 9, 56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`HDG ${String(Math.round(heading)).padStart(3, '0')}°`, w / 2, 88);
}

function bar(ctx, x, y, w, label, fraction, colour) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe0ee';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(label, x, y - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 10, 5); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, Math.min(1, fraction)) * w, 10, 5);
  ctx.fill();
}

export function drawHud(ctx, w, h, flight, sortie, view, time) {
  const altFt = Math.round(flight.alt * 3.281);
  bigReadout(ctx, 16, 14, 'ALTITUDE', String(altFt), 'FT');
  bigReadout(ctx, w - 166, 14, 'AIRSPEED', String(Math.round(flight.speedKnots)), 'KT', flight.stalled);
  drawCompassTape(ctx, w, flight);

  // Objective card: what, where, how far — the whole mission in one glance.
  const ring = activeRing(sortie);
  panel(ctx, 16, 100, 252, 104);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(sortie.mission.title, 30, 126);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 16px system-ui, sans-serif';
  if (ring) {
    const dist = Math.round(distanceToRing(flight, ring));
    const bearing = Math.round(bearingToDeg(flight, ring.x, ring.z));
    ctx.fillText(`➤ Ring ${sortie.ringIndex + 1} of ${sortie.rings.length}`, 30, 152);
    ctx.fillStyle = '#cfe0ee';
    ctx.font = '600 14.5px system-ui, sans-serif';
    ctx.fillText(`${dist} m · steer ${String(bearing).padStart(3, '0')}° · ${Math.round(ring.alt * 3.281)} ft`, 30, 174);
    // Off-screen direction arrow, relative to the nose.
    const rel = ((bearing - headingDegOf(flight) + 540) % 360) - 180;
    ctx.save();
    ctx.translate(238, 146);
    ctx.rotate(rel * Math.PI / 180);
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(0, -15); ctx.lineTo(9, 10); ctx.lineTo(0, 4); ctx.lineTo(-9, 10);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  } else {
    const dist = Math.round(Math.hypot(flight.x - RUNWAY.centreX, flight.z - RUNWAY.centreZ));
    ctx.fillText('➤ Land on Strip 36', 30, 152);
    ctx.fillStyle = '#cfe0ee';
    ctx.font = '600 14.5px system-ui, sans-serif';
    ctx.fillText(`${dist} m · gear G · flaps F · 72 kt`, 30, 174);
  }
  ctx.fillStyle = '#9fc6e2';
  ctx.font = '700 13px system-ui, sans-serif';
  const mins = Math.floor(sortie.elapsed / 60);
  const secs = Math.floor(sortie.elapsed % 60);
  ctx.fillText(`SCORE ${sortie.score} · COMBO ×${Math.max(1, sortie.combo)} · ${mins}:${String(secs).padStart(2, '0')}`, 30, 196);

  // Systems card bottom-left: throttle, fuel, damage, configuration.
  const sy = h - 132;
  panel(ctx, 16, sy, 224, 116);
  bar(ctx, 30, sy + 26, 196, `THROTTLE ${Math.round(flight.throttle * 100)}%`, flight.throttle, '#ffd23e');
  bar(ctx, 30, sy + 58, 196, `FUEL ${Math.round(flight.fuel)}%`, flight.fuel / 100, flight.fuel < 18 ? '#ff5147' : '#5eeaa0');
  bar(ctx, 30, sy + 90, 196, `DAMAGE ${Math.round(flight.damage)}%`, flight.damage / 100, flight.damage > 55 ? '#ff5147' : '#ffab4a');
  ctx.fillStyle = '#cfe0ee';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(
    `${flight.gearDown ? 'GEAR ▼' : 'GEAR ▲'} · FLAPS ${flight.flaps ? 'DOWN' : 'UP'} · ${view.toUpperCase()} CAM (C)`,
    30, sy + 112,
  );

  drawMinimap(ctx, w, h, flight, sortie);

  // Warnings that earn their screen space.
  const warnings = [];
  if (flight.stalled) warnings.push(['STALL — nose down, power on', '#ff5147']);
  else if (groundClearance(flight) < 55 && flight.verticalSpeed < -4) warnings.push(['TERRAIN — pull up', '#ff5147']);
  if (flight.fuel < 14 && flight.fuel > 0) warnings.push(['LOW FUEL — the strip is that way', '#ffab4a']);
  if (flight.fuel <= 0) warnings.push(['ENGINE STARVED — glide her home', '#ff5147']);
  if (flight.speedKnots > 190) warnings.push(['OVERSPEED — she is complaining', '#ffab4a']);
  warnings.forEach(([text, colour], i) => {
    if (Math.sin(time * 6) < -0.55 && i === 0) return;
    ctx.font = '800 21px system-ui, sans-serif';
    const tw = ctx.measureText(text).width;
    panel(ctx, (w - tw) / 2 - 16, 104 + i * 44, tw + 32, 38, 10);
    ctx.fillStyle = colour;
    ctx.textAlign = 'center';
    ctx.fillText(text, w / 2, 130 + i * 44);
  });

  if (sortie.message && time < sortie.messageUntil) {
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(8,20,32,0.55)';
    const tw = ctx.measureText(sortie.message).width;
    ctx.beginPath(); ctx.roundRect((w - tw) / 2 - 22, h * 0.30 - 44, tw + 44, 62, 16); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(sortie.message, w / 2, h * 0.30);
  }
  ctx.fillStyle = 'rgba(230,242,250,0.85)';
  ctx.font = '600 13.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(CONTROLS_LINE, w / 2, h - 14);
}

export function drawMinimap(ctx, w, h, flight, sortie) {
  const size = 168;
  const x = w - size - 16;
  const y = h - size - 44;
  panel(ctx, x, y, size, size, 14);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 3, y + 3, size - 6, size - 6, 12); ctx.clip();
  const scale = size / 8200;
  const toMap = (wx, wz) => [x + size / 2 + (wx - 150) * scale, y + size - 14 - (wz + 500) * scale];
  // Bay and shore.
  ctx.fillStyle = '#175a7d';
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = '#3f7d4a';
  ctx.beginPath();
  ctx.moveTo(x + size, y);
  for (let wz = 7600; wz >= -600; wz -= 300) {
    const [mx, my] = toMap(coastXAt(wz), wz);
    ctx.lineTo(mx, my);
  }
  ctx.lineTo(x + size, y + size);
  ctx.closePath(); ctx.fill();
  // Course line and rings.
  ctx.strokeStyle = 'rgba(255,210,62,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  sortie.rings.forEach((ring, i) => {
    const [mx, my] = toMap(ring.x, ring.z);
    if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
  });
  const [rx, ry] = toMap(RUNWAY.centreX, RUNWAY.centreZ);
  ctx.lineTo(rx, ry);
  ctx.stroke();
  sortie.rings.forEach((ring, i) => {
    const [mx, my] = toMap(ring.x, ring.z);
    ctx.fillStyle = ring.state === 'threaded' ? '#5eeaa0' : ring.state === 'missed' ? '#8fa6ba' : i === sortie.ringIndex ? '#ffd23e' : '#fff3c4';
    ctx.beginPath(); ctx.arc(mx, my, i === sortie.ringIndex ? 5 : 3.4, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(rx - 3, ry - 10, 6, 20);
  ctx.fillStyle = '#ffd23e';
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('36', rx + 6, ry + 4);
  // Own ship, pointing where the nose points.
  const [px, py] = toMap(flight.x, flight.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(flight.heading);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#c33d31';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = '#9fc6e2';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BAYLIGHT CHART', x + 10, y + 18);
}

export function drawBriefing(ctx, w, h, selected, best) {
  ctx.fillStyle = 'rgba(6,16,26,0.42)';
  ctx.fillRect(0, 0, w, h);
  const cardW = Math.min(860, w * 0.92);
  const cardX = (w - cardW) / 2;
  const cardY = h * 0.10;
  panel(ctx, cardX, cardY, cardW, h * 0.80, 22);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = `900 ${Math.min(58, w * 0.055)}px system-ui, sans-serif`;
  ctx.fillText('BAYLIGHT RALLY', w / 2, cardY + 66);
  ctx.fillStyle = '#eaf4fb';
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText('Thread the rings over the bay. Bring the Kestrel home to Strip 36.', w / 2, cardY + 98);
  ctx.fillStyle = '#9fc6e2';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('Centre hits build combo · fuel and damage make it a decision · landing pays best', w / 2, cardY + 124);

  MISSIONS.forEach((mission, i) => {
    const y = cardY + 148 + i * 104;
    const active = i === selected;
    ctx.fillStyle = active ? 'rgba(255,210,62,0.16)' : 'rgba(255,255,255,0.05)';
    ctx.strokeStyle = active ? '#ffd23e' : 'rgba(150,200,235,0.35)';
    ctx.lineWidth = active ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.roundRect(cardX + 34, y, cardW - 68, 90, 14);
    ctx.fill(); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = active ? '#ffd23e' : '#ffffff';
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.fillText(mission.title, cardX + 56, y + 32);
    ctx.fillStyle = '#eaf4fb';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(mission.brief, cardX + 56, y + 57);
    ctx.fillStyle = '#9fc6e2';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(`${mission.detail}  Wind ${mission.windKnots} kt · par ${mission.parSeconds}s${best[mission.id] ? ` · best ${best[mission.id]}` : ''}`, cardX + 56, y + 79);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText('Press 1 · 2 · 3 to choose — ENTER to fly', w / 2, cardY + h * 0.80 - 52);
  ctx.fillStyle = '#9fc6e2';
  ctx.font = '600 14.5px system-ui, sans-serif';
  ctx.fillText(CONTROLS_LINE + ' · P pause · R restart · M sound', w / 2, cardY + h * 0.80 - 24);
}

export function drawDebrief(ctx, w, h, flight, sortie, outcome) {
  ctx.fillStyle = 'rgba(6,16,26,0.45)';
  ctx.fillRect(0, 0, w, h);
  const cardW = Math.min(640, w * 0.92);
  const cardX = (w - cardW) / 2;
  const cardY = h * 0.16;
  panel(ctx, cardX, cardY, cardW, h * 0.68, 22);
  ctx.textAlign = 'center';
  ctx.fillStyle = outcome.outcome === 'landed' ? '#5eeaa0' : outcome.outcome === 'rough' ? '#ffab4a' : '#ff6b5e';
  ctx.font = `900 ${Math.min(44, w * 0.045)}px system-ui, sans-serif`;
  ctx.fillText(
    { landed: 'TOUCHDOWN — SHE IS HOME', rough: 'DOWN, WITH COMMENTARY', crashed: 'THE BAY WINS THIS ONE', ditched: 'SPLASHDOWN' }[outcome.outcome],
    w / 2, cardY + 62,
  );
  ctx.fillStyle = '#eaf4fb';
  ctx.font = '600 17px system-ui, sans-serif';
  wrapText(ctx, outcome.reason, w / 2, cardY + 96, cardW - 90, 24);
  ctx.fillStyle = '#ffd23e';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(sortie.grade, w / 2, cardY + 168);
  const ledger = sortie.ledger || { parBonus: 0, fuelBonus: 0, landingBonus: 0, damagePenalty: 0 };
  const rows = [
    [`Rings threaded`, `${sortie.threaded}/${sortie.rings.length} · ${sortie.centres} centre · best combo ×${Math.max(1, sortie.bestCombo)}`],
    [`Time`, `${sortie.elapsed.toFixed(1)}s (par ${sortie.mission.parSeconds}s) · bonus +${ledger.parBonus}`],
    [`Fuel left`, `${Math.round(flight.fuel)}% · bonus +${ledger.fuelBonus}`],
    [`Landing`, `+${ledger.landingBonus}`],
    [`Damage`, `${Math.round(flight.damage)}% · penalty −${ledger.damagePenalty}`],
  ];
  ctx.font = '600 17px system-ui, sans-serif';
  rows.forEach(([label, value], i) => {
    const y = cardY + 212 + i * 34;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fc6e2';
    ctx.fillText(label, cardX + 56, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(value, cardX + cardW - 56, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.fillText(`SCORE ${sortie.score}`, w / 2, cardY + h * 0.68 - 74);
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText('ENTER fly again · B briefing · 1 · 2 · 3 change mission', w / 2, cardY + h * 0.68 - 34);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      yy += lineHeight;
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}
