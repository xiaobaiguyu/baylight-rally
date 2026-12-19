// Baylight Rally — rings, scoring, the runway and the sortie ledger.
// The course is a promise: thread them in order, then bring her home.

import { AIRCRAFT, RUNWAY } from './config.js';

export function buildCourse(mission) {
  return mission.rings.map(([x, z, alt], i) => {
    const next = mission.rings[i + 1];
    const heading = next
      ? Math.atan2(next[0] - x, next[1] - z)
      : Math.atan2(RUNWAY.centreX - x, RUNWAY.centreZ - z);
    return { x, z, alt, heading, radius: AIRCRAFT.ringRadiusMetres, state: 'waiting' };
  });
}

export function newSortie(mission) {
  return {
    mission,
    rings: buildCourse(mission),
    ringIndex: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    centres: 0,
    threaded: 0,
    missed: 0,
    elapsed: 0,
    message: '',
    messageUntil: 0,
    grade: '',
    finished: false,
  };
}

export function activeRing(sortie) {
  return sortie.rings[sortie.ringIndex] || null;
}

export function distanceToRing(flight, ring) {
  return Math.hypot(flight.x - ring.x, flight.z - ring.z, flight.alt - ring.alt);
}

export function bearingToDeg(flight, tx, tz) {
  const deg = Math.atan2(tx - flight.x, tz - flight.z) * 180 / Math.PI;
  return (deg + 360) % 360;
}

// A ring counts when the aircraft crosses its plane inside the hoop.
// Crossing wide still advances the course — a miss costs combo, not the sortie.
export function checkRingCrossing(sortie, flight, previous) {
  const ring = activeRing(sortie);
  if (!ring) return null;
  const nx = Math.sin(ring.heading);
  const nz = Math.cos(ring.heading);
  const before = (previous.x - ring.x) * nx + (previous.z - ring.z) * nz;
  const after = (flight.x - ring.x) * nx + (flight.z - ring.z) * nz;
  if (!(before < 0 && after >= 0)) return null;

  const t = before === after ? 0 : -before / (after - before);
  const crossX = previous.x + (flight.x - previous.x) * t;
  const crossZ = previous.z + (flight.z - previous.z) * t;
  const crossAlt = previous.alt + (flight.alt - previous.alt) * t;
  const offset = Math.hypot(crossX - ring.x, crossZ - ring.z, crossAlt - ring.alt);

  sortie.ringIndex += 1;
  if (offset <= ring.radius) {
    const quality = offset <= ring.radius * 0.34 ? 'CENTRE' : offset <= ring.radius * 0.72 ? 'THREADED' : 'CLIPPED IT';
    sortie.combo += 1;
    sortie.bestCombo = Math.max(sortie.bestCombo, sortie.combo);
    sortie.threaded += 1;
    if (quality === 'CENTRE') sortie.centres += 1;
    const base = quality === 'CENTRE' ? 300 : quality === 'THREADED' ? 200 : 120;
    const points = base + (sortie.combo - 1) * 40;
    sortie.score += points;
    ring.state = 'threaded';
    return { kind: 'ring', quality, points, offset, combo: sortie.combo };
  }
  sortie.combo = 0;
  sortie.missed += 1;
  ring.state = 'missed';
  return { kind: 'miss', quality: 'MISSED', points: 0, offset, combo: 0 };
}

export function onRunwaySurface(flight) {
  return (
    Math.abs(flight.x - RUNWAY.centreX) <= RUNWAY.widthMetres / 2 + 16 &&
    Math.abs(flight.z - RUNWAY.centreZ) <= RUNWAY.lengthMetres / 2
  );
}

export function finaliseSortie(sortie, flight, outcome) {
  const parBonus = Math.max(0, Math.round((sortie.mission.parSeconds - sortie.elapsed) * 4));
  const fuelBonus = Math.round(flight.fuel * 2);
  const landingBonus = outcome === 'landed' ? 600 : outcome === 'rough' ? 220 : 0;
  const damagePenalty = Math.round(flight.damage * 4);
  sortie.score += parBonus + fuelBonus + landingBonus - damagePenalty;
  sortie.ledger = { parBonus, fuelBonus, landingBonus, damagePenalty };
  const ratio = sortie.threaded / Math.max(1, sortie.rings.length);
  sortie.grade =
    outcome === 'landed' && ratio === 1 && sortie.centres >= 2 ? 'S — BAYLIGHT ACE'
    : ratio >= 0.8 && outcome !== 'crashed' ? 'A — HARBOUR HERO'
    : ratio >= 0.55 ? 'B — STEADY HAND'
    : ratio >= 0.3 ? 'C — STILL AIRBORNE (MOSTLY)'
    : 'D — THE BAY KEEPS THE RECEIPT';
  sortie.finished = true;
  return sortie;
}
