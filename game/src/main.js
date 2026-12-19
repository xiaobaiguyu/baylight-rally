// Baylight Rally — sortie director.
// Briefing, flight, touchdown, debrief: one loop, three missions, and a
// deterministic set of screenshot scenes so the cover is the game itself.

import { MISSIONS } from './config.js';
import { createAudio } from './audio.js';
import { checkRingCrossing, finaliseSortie, newSortie, onRunwaySurface } from './course.js';
import { groundClearance, judgeTouchdown, newFlightState, stepFlight } from './flight-model.js';
import { createInput } from './input.js';
import { drawChaseAircraft, drawCockpit } from './render-plane.js';
import { drawBriefing, drawDebrief, drawHud } from './render-hud.js';
import {
  drawAircraftShadow, drawClouds, drawLandmarks, drawRings,
  drawRunway, drawSky, drawTerrain, makeCamera,
} from './render-world.js';
import { terrainHeight } from './terrain.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const audio = createAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let width = 1280;
let height = 720;
let selectedMission = 0;
let phase = 'briefing'; // briefing | flying | paused | debrief
let view = 'chase'; // chase | cockpit
let flight = null;
let sortie = null;
let outcome = null;
let clock = 0;
let stallHornAt = 0;
const best = JSON.parse(localStorage.getItem('baylight-best') || '{}');

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function loadMission(index, startFlying) {
  selectedMission = index;
  const mission = MISSIONS[index];
  flight = newFlightState(mission);
  sortie = newSortie(mission);
  outcome = null;
  view = 'chase';
  phase = startFlying ? 'flying' : 'briefing';
  statusLine.textContent = `${mission.title}: ${mission.brief}`;
}

function announce(message, seconds = 1.9) {
  sortie.message = message;
  sortie.messageUntil = clock + seconds;
  statusLine.textContent = message;
}

function finishSortie(touchdown) {
  outcome = touchdown;
  flight.grounded = true;
  finaliseSortie(sortie, flight, touchdown.outcome);
  phase = 'debrief';
  const id = sortie.mission.id;
  if (!best[id] || sortie.score > best[id]) {
    best[id] = sortie.score;
    localStorage.setItem('baylight-best', JSON.stringify(best));
  }
  if (touchdown.outcome === 'landed') audio.fanfare();
  else audio.thud();
  statusLine.textContent = `${touchdown.reason} Score ${sortie.score}. ${sortie.grade}`;
}

function update(dt) {
  clock += dt;
  if (phase !== 'flying') return;
  sortie.elapsed += dt;
  const previous = { x: flight.x, z: flight.z, alt: flight.alt };
  const events = stepFlight(flight, input.read(), sortie.mission, dt);

  const crossing = checkRingCrossing(sortie, flight, previous);
  if (crossing) {
    if (crossing.kind === 'ring') {
      announce(`${crossing.quality} +${crossing.points}${crossing.combo > 1 ? ` · COMBO ×${crossing.combo}` : ''}`);
      audio.ring(crossing.combo, crossing.quality === 'CENTRE');
    } else {
      announce('MISSED THE RING — next one, pilot');
      audio.miss();
    }
    if (sortie.ringIndex >= sortie.rings.length) {
      announce('COURSE CLEAR — land on Strip 36 (gear G)', 3.2);
    }
  }
  if (events.includes('stall') && clock - stallHornAt > 0.55) {
    stallHornAt = clock;
    audio.stallHorn(true);
  }
  if (flight.damage >= 100) {
    finishSortie({ outcome: 'crashed', reason: 'The airframe gave up before the pilot did.' });
    return;
  }
  const ground = Math.max(terrainHeight(flight.x, flight.z), 0);
  if (flight.alt <= ground + 2.2 && flight.verticalSpeed <= 1) {
    flight.alt = ground + 2.2;
    const touchdown = judgeTouchdown(flight, onRunwaySurface(flight));
    if (touchdown.outcome === 'rough') flight.damage = Math.min(100, flight.damage + 34);
    if (touchdown.outcome === 'crashed') flight.damage = 100;
    finishSortie(touchdown);
  }
  audio.update(flight, phase === 'flying');
}

function render() {
  const mission = sortie.mission;
  const shakeX = flight.shake ? (Math.random() - 0.5) * flight.shake * 7 : 0;
  const shakeY = flight.shake ? (Math.random() - 0.5) * flight.shake * 7 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawSky(ctx, width, height, flight, mission, clock);
  const cam = makeCamera(flight, view);
  drawTerrain(ctx, width, height, cam, flight, mission, clock);
  drawRunway(ctx, width, height, cam, mission, clock);
  drawLandmarks(ctx, width, height, cam, mission, clock);
  drawRings(ctx, width, height, cam, sortie, clock);
  drawClouds(ctx, width, height, cam, mission);
  if (view === 'chase') {
    drawAircraftShadow(ctx, width, height, cam, flight);
    drawChaseAircraft(ctx, width, height, flight, clock);
  } else {
    drawCockpit(ctx, width, height, flight, sortie, clock);
  }
  ctx.restore();

  if (phase === 'briefing') {
    drawHud(ctx, width, height, flight, sortie, view, clock);
    drawBriefing(ctx, width, height, selectedMission, best);
  } else if (phase === 'debrief') {
    drawHud(ctx, width, height, flight, sortie, view, clock);
    drawDebrief(ctx, width, height, flight, sortie, outcome);
  } else {
    drawHud(ctx, width, height, flight, sortie, view, clock);
    if (phase === 'paused') {
      ctx.fillStyle = 'rgba(6,16,26,0.55)';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 44px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED — P to resume', width / 2, height / 2);
    }
  }
}

const input = createInput(canvas, {
  onTap(key) {
    audio.unlock();
    if (key === '1' || key === '2' || key === '3') {
      loadMission(Number(key) - 1, phase === 'flying' || phase === 'debrief');
      if (phase === 'debrief') phase = 'flying';
      return;
    }
    if (key === 'enter') {
      if (phase === 'briefing' || phase === 'debrief') loadMission(selectedMission, true);
      return;
    }
    if (key === 'b' && phase !== 'briefing') { loadMission(selectedMission, false); return; }
    if (key === 'r' && phase !== 'briefing') { loadMission(selectedMission, true); return; }
    if (key === 'p' && (phase === 'flying' || phase === 'paused')) {
      phase = phase === 'flying' ? 'paused' : 'flying';
      return;
    }
    if (key === 'c') { view = view === 'chase' ? 'cockpit' : 'chase'; return; }
    if (key === 'g') { flight.gearDown = !flight.gearDown; announce(flight.gearDown ? 'GEAR DOWN' : 'GEAR UP', 1.2); return; }
    if (key === 'f') {
      flight.flaps = flight.flaps ? 0 : 1;
      announce(flight.flaps ? 'FLAPS DOWN — slower, steadier' : 'FLAPS UP', 1.2);
      return;
    }
    if (key === 'm') { announce(audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON', 1.2); }
  },
});

// Deterministic screenshot scenes: real game state, posed mid-sortie.
function poseForShot(name) {
  if (name === 'cover') {
    loadMission(0, true);
    flight.x = 2; flight.z = 128; flight.alt = 254;
    flight.heading = 0.29; flight.roll = 0.24; flight.pitch = 0.02;
    flight.speedKnots = 118; flight.throttle = 0.78;
    sortie.elapsed = 18; sortie.score = 0;
    announce('RING 1 — thread the centre', 99);
  } else if (name === 'cockpit') {
    loadMission(0, true);
    view = 'cockpit';
    flight.x = 300; flight.z = 760; flight.alt = 292;
    flight.heading = 0.42; flight.roll = -0.22; flight.pitch = 0.03;
    flight.speedKnots = 112; flight.throttle = 0.74;
    sortie.ringIndex = 1; sortie.rings[0].state = 'threaded';
    sortie.score = 340; sortie.combo = 1; sortie.threaded = 1; sortie.elapsed = 31;
    announce('CENTRE +300 · COMBO ×1', 99);
  } else if (name === 'dusk') {
    loadMission(2, true);
    flight.x = 338; flight.z = 5940; flight.alt = 168;
    flight.heading = 0.10; flight.roll = 0.10; flight.pitch = -0.045;
    flight.speedKnots = 76; flight.throttle = 0.34;
    flight.gearDown = true; flight.flaps = 1;
    sortie.ringIndex = 3;
    sortie.rings.forEach((r) => { r.state = 'threaded'; });
    sortie.score = 1240; sortie.combo = 3; sortie.threaded = 3; sortie.centres = 2; sortie.elapsed = 64;
    announce('COURSE CLEAR — land on Strip 36 (gear G)', 99);
  } else if (name === 'brief') {
    Object.keys(best).forEach((k) => delete best[k]);
    loadMission(0, false);
    flight.x = -260; flight.z = 900; flight.alt = 340;
    flight.heading = 0.55; flight.roll = 0.18;
  } else {
    loadMission(0, false);
  }
  clock = 12.5;
}

if (shot) poseForShot(shot);
else loadMission(0, false);

// Test hooks: the headless autopilot reads these, never the pixels.
window.__baylight = {
  get state() {
    return {
      phase, view, clock,
      flight: { ...flight },
      ringIndex: sortie.ringIndex,
      rings: sortie.rings.length,
      score: sortie.score,
      threaded: sortie.threaded,
      missed: sortie.missed,
      outcome: outcome ? outcome.outcome : null,
      clearance: groundClearance(flight),
    };
  },
  start(index = 0) { loadMission(index, true); },
  setView(next) { view = next; },
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else clock += dt * 0.12; // screenshot scenes breathe, but never drift off pose
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
