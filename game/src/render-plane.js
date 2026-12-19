// Baylight Rally — the Kestrel herself, chase view and cockpit.
// Built, not stickered: tapered wing, lit tips, spinning prop, gear that
// drops, flaps that bite, and a panel of instruments that tell the truth.

import { AIRCRAFT } from './config.js';
import { headingDegOf } from './flight-model.js';

export function drawChaseAircraft(ctx, w, h, flight, time) {
  const cx = w / 2;
  const cy = h * 0.635 - flight.pitch * h * 0.16;
  const unit = Math.min(w, h) / 19;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(flight.roll * 0.92);
  const bankSquash = 1 - Math.abs(Math.sin(flight.roll)) * 0.16;
  ctx.scale(bankSquash, 1);

  // Tailplane and fin, behind everything.
  ctx.fillStyle = '#c33d31';
  ctx.beginPath();
  ctx.moveTo(-unit * 1.55, unit * 0.62);
  ctx.lineTo(-unit * 0.28, unit * 0.34);
  ctx.lineTo(unit * 0.28, unit * 0.34);
  ctx.lineTo(unit * 1.55, unit * 0.62);
  ctx.lineTo(unit * 1.35, unit * 0.92);
  ctx.lineTo(-unit * 1.35, unit * 0.92);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e04a3a';
  ctx.beginPath();
  ctx.moveTo(-unit * 0.16, unit * 0.55);
  ctx.lineTo(0, -unit * 1.28);
  ctx.lineTo(unit * 0.34, unit * 0.5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(-unit * 0.05, -unit * 0.92);
  ctx.lineTo(unit * 0.02, -unit * 1.28);
  ctx.lineTo(unit * 0.18, -unit * 0.55);
  ctx.closePath(); ctx.fill();

  // Main wing: tapered, striped, with flap surfaces that droop on command.
  const flapDrop = flight.flaps * unit * 0.16;
  for (const side of [-1, 1]) {
    const grad = ctx.createLinearGradient(0, 0, side * unit * 4.6, 0);
    grad.addColorStop(0, '#f4f6f8');
    grad.addColorStop(0.72, '#dfe6ec');
    grad.addColorStop(1, '#c33d31');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * unit * 0.42, -unit * 0.34);
    ctx.lineTo(side * unit * 4.65, unit * 0.30);
    ctx.lineTo(side * unit * 4.72, unit * 0.62);
    ctx.lineTo(side * unit * 0.55, unit * 0.52 + flapDrop);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,48,64,0.35)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Aileron hinge line + registration stripes.
    ctx.beginPath();
    ctx.moveTo(side * unit * 2.5, unit * 0.10);
    ctx.lineTo(side * unit * 4.55, unit * 0.44);
    ctx.stroke();
    ctx.fillStyle = side < 0 ? '#ff3b30' : '#2ee66b';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(side * unit * 4.66, unit * 0.46, unit * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Fuselage: a teardrop seen over the shoulder, canopy catching the sky.
  const body = ctx.createLinearGradient(-unit, 0, unit, 0);
  body.addColorStop(0, '#b9c6d2');
  body.addColorStop(0.5, '#ffffff');
  body.addColorStop(1, '#aebfcc');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -unit * 2.15);
  ctx.bezierCurveTo(unit * 0.62, -unit * 1.5, unit * 0.66, unit * 0.2, unit * 0.34, unit * 1.05);
  ctx.lineTo(-unit * 0.34, unit * 1.05);
  ctx.bezierCurveTo(-unit * 0.66, unit * 0.2, -unit * 0.62, -unit * 1.5, 0, -unit * 2.15);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c33d31';
  ctx.beginPath();
  ctx.moveTo(-unit * 0.58, -unit * 0.18);
  ctx.lineTo(unit * 0.58, -unit * 0.18);
  ctx.lineTo(unit * 0.5, unit * 0.16);
  ctx.lineTo(-unit * 0.5, unit * 0.16);
  ctx.closePath(); ctx.fill();
  const canopy = ctx.createLinearGradient(0, -unit * 1.7, 0, -unit * 0.2);
  canopy.addColorStop(0, '#bfe6ff');
  canopy.addColorStop(0.55, '#3d7ea6');
  canopy.addColorStop(1, '#173d57');
  ctx.fillStyle = canopy;
  ctx.beginPath();
  ctx.ellipse(0, -unit * 0.92, unit * 0.40, unit * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-unit * 0.15, -unit * 1.22, unit * 0.13, unit * 0.34, -0.35, 0, Math.PI * 2);
  ctx.fill();
  // Pilot helmet, because somebody is flying this thing.
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(0, -unit * 0.62, unit * 0.21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#20303e';
  ctx.fillRect(-unit * 0.21, -unit * 0.70, unit * 0.42, unit * 0.10);

  // Propeller disc + spinner at the nose, blurred by throttle.
  ctx.save();
  ctx.translate(0, -unit * 2.12);
  ctx.fillStyle = `rgba(24,34,44,${0.10 + flight.throttle * 0.16})`;
  ctx.beginPath(); ctx.ellipse(0, 0, unit * 1.28, unit * 0.30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(Math.sin(time * 47) * 0.24);
  ctx.fillStyle = 'rgba(24,34,44,0.55)';
  ctx.beginPath(); ctx.ellipse(0, 0, unit * 1.24, unit * 0.085, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#c33d31';
  ctx.beginPath(); ctx.ellipse(0, -unit * 2.16, unit * 0.17, unit * 0.24, 0, 0, Math.PI * 2); ctx.fill();

  // Gear legs and wheels when the pilot remembers G.
  if (flight.gearDown) {
    ctx.strokeStyle = '#33424f';
    ctx.lineWidth = unit * 0.09;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * unit * 0.62, unit * 0.55);
      ctx.lineTo(side * unit * 0.92, unit * 1.32);
      ctx.stroke();
      ctx.fillStyle = '#18222b';
      ctx.beginPath(); ctx.ellipse(side * unit * 0.94, unit * 1.42, unit * 0.17, unit * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Exhaust shimmer and wingtip vortices when she is working hard.
  if (flight.throttle > 0.82 || Math.abs(flight.roll) > 0.62) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * unit * 4.66, unit * 0.5);
      ctx.quadraticCurveTo(side * unit * 4.9, unit * 1.1, side * unit * 4.45, unit * 1.9);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function gaugeFace(ctx, x, y, r, label) {
  ctx.fillStyle = '#101a24';
  ctx.strokeStyle = '#5b7186';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#cfe0ee';
  ctx.font = `700 ${Math.max(10, r * 0.24)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y + r * 0.62);
}

function needle(ctx, x, y, r, fraction, colour = '#ffd23e') {
  const a = Math.PI * 0.75 + Math.min(1, Math.max(0, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(2, r * 0.07);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
  ctx.stroke();
  ctx.fillStyle = '#e8f1f8';
  ctx.beginPath(); ctx.arc(x, y, r * 0.1, 0, Math.PI * 2); ctx.fill();
}

export function drawCockpit(ctx, w, h, flight, sortie, time) {
  // Nose and cowling over the bottom of the glass.
  const nose = ctx.createLinearGradient(0, h * 0.62, 0, h * 0.86);
  nose.addColorStop(0, '#e8eef3');
  nose.addColorStop(1, '#9fb2c2');
  ctx.fillStyle = nose;
  ctx.beginPath();
  ctx.moveTo(w * 0.36, h * 0.86);
  ctx.quadraticCurveTo(w * 0.5, h * 0.60, w * 0.64, h * 0.86);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c33d31';
  ctx.fillRect(w * 0.485, h * 0.665, w * 0.03, h * 0.12);
  ctx.save();
  ctx.translate(w / 2, h * 0.665);
  ctx.fillStyle = `rgba(20,30,40,${0.12 + flight.throttle * 0.18})`;
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.105, h * 0.026, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(Math.sin(time * 47) * 0.05);
  ctx.fillStyle = 'rgba(20,30,40,0.5)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.10, h * 0.010, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Windscreen frame pillars.
  ctx.fillStyle = '#1b2836';
  ctx.beginPath();
  ctx.moveTo(0, h); ctx.lineTo(0, h * 0.18); ctx.lineTo(w * 0.055, h * 0.1); ctx.lineTo(w * 0.16, h); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w, h); ctx.lineTo(w, h * 0.18); ctx.lineTo(w * 0.945, h * 0.1); ctx.lineTo(w * 0.84, h); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, w, h * 0.045);

  // Instrument panel: six-pack plus fuel, all live.
  const panelY = h * 0.80;
  const panel = ctx.createLinearGradient(0, panelY, 0, h);
  panel.addColorStop(0, '#263646');
  panel.addColorStop(1, '#131e2a');
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.moveTo(w * 0.10, h);
  ctx.lineTo(w * 0.13, panelY + h * 0.03);
  ctx.quadraticCurveTo(w * 0.5, panelY - h * 0.045, w * 0.87, panelY + h * 0.03);
  ctx.lineTo(w * 0.90, h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(160,190,215,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const r = Math.min(w, h) * 0.062;
  const gy = h * 0.905;
  const gx = [0.235, 0.365, 0.5, 0.635, 0.765].map((f) => w * f);

  gaugeFace(ctx, gx[0], gy, r, 'KNOTS');
  needle(ctx, gx[0], gy, r, flight.speedKnots / 220, flight.stalled ? '#ff5147' : '#ffd23e');
  ctx.fillStyle = '#fff';
  ctx.font = `800 ${r * 0.42}px system-ui, sans-serif`;
  ctx.fillText(String(Math.round(flight.speedKnots)), gx[0], gy - r * 0.28);

  // Artificial horizon: sky, ground and a fixed wing bar.
  ctx.save();
  ctx.beginPath(); ctx.arc(gx[1], gy, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(gx[1], gy);
  ctx.rotate(-flight.roll);
  const pitchPx = flight.pitch * r * 1.6;
  ctx.fillStyle = '#3d8fc4';
  ctx.fillRect(-r * 1.4, -r * 1.4 + pitchPx, r * 2.8, r * 1.4);
  ctx.fillStyle = '#7a5a38';
  ctx.fillRect(-r * 1.4, pitchPx, r * 2.8, r * 1.4);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-r * 1.2, pitchPx); ctx.lineTo(r * 1.2, pitchPx); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(gx[1] - r * 0.72, gy); ctx.lineTo(gx[1] - r * 0.2, gy);
  ctx.lineTo(gx[1], gy + r * 0.16); ctx.lineTo(gx[1] + r * 0.2, gy);
  ctx.lineTo(gx[1] + r * 0.72, gy);
  ctx.stroke();
  gaugeLabel(ctx, gx[1], gy, r, 'HORIZON');

  gaugeFace(ctx, gx[2], gy, r, 'ALT FT');
  needle(ctx, gx[2], gy, r, (flight.alt * 3.281 % 1000) / 1000);
  ctx.fillStyle = '#fff';
  ctx.font = `800 ${r * 0.4}px system-ui, sans-serif`;
  ctx.fillText(String(Math.round(flight.alt * 3.281)), gx[2], gy - r * 0.28);

  gaugeFace(ctx, gx[3], gy, r, 'HEADING');
  const heading = headingDegOf(flight);
  ctx.save();
  ctx.translate(gx[3], gy);
  ctx.rotate(-heading * Math.PI / 180);
  ctx.fillStyle = '#e8f1f8';
  ctx.font = `800 ${r * 0.34}px system-ui, sans-serif`;
  for (const [label, deg] of [['N', 0], ['E', 90], ['S', 180], ['W', 270]]) {
    const a = deg * Math.PI / 180 - Math.PI / 2;
    ctx.fillText(label, Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66 + r * 0.12);
  }
  ctx.restore();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(gx[3], gy - r * 0.92);
  ctx.lineTo(gx[3] - r * 0.13, gy - r * 0.68);
  ctx.lineTo(gx[3] + r * 0.13, gy - r * 0.68);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `800 ${r * 0.36}px system-ui, sans-serif`;
  ctx.fillText(`${String(Math.round(heading)).padStart(3, '0')}°`, gx[3], gy + r * 0.14);

  gaugeFace(ctx, gx[4], gy, r, 'FUEL');
  needle(ctx, gx[4], gy, r, flight.fuel / 100, flight.fuel < 18 ? '#ff5147' : '#5eeaa0');

  // Yoke that moves with the pilot's bank, throttle quadrant on the left.
  ctx.save();
  ctx.translate(w * 0.5, h * 1.02);
  ctx.rotate(flight.roll * 0.75);
  ctx.strokeStyle = '#0e1620';
  ctx.lineWidth = Math.min(w, h) * 0.016;
  ctx.beginPath();
  ctx.moveTo(-w * 0.085, 0);
  ctx.quadraticCurveTo(0, -h * 0.055, w * 0.085, 0);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#0e1620';
  ctx.fillRect(w * 0.155, h * 0.86, w * 0.018, h * 0.1);
  ctx.fillStyle = '#c33d31';
  ctx.beginPath();
  ctx.arc(w * 0.164, h * 0.96 - flight.throttle * h * 0.09, Math.min(w, h) * 0.018, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cfe0ee';
  ctx.font = `700 ${Math.max(11, h * 0.017)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('THR', w * 0.164, h * 0.845);
  ctx.fillText(flight.gearDown ? 'GEAR ▼' : 'GEAR ▲', w * 0.845, h * 0.86);
  ctx.fillStyle = flight.gearDown ? '#5eeaa0' : '#8fa6ba';
  ctx.beginPath(); ctx.arc(w * 0.845, h * 0.885, Math.min(w, h) * 0.012, 0, Math.PI * 2); ctx.fill();
  void sortie;
  void AIRCRAFT;
}

function gaugeLabel(ctx, x, y, r, label) {
  ctx.fillStyle = '#cfe0ee';
  ctx.font = `700 ${Math.max(10, r * 0.24)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y + r * 0.88);
}
