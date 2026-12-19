// Baylight Rally — how the Kestrel actually flies.
// Throttle, pitch and bank argue with each other; stall, wind, fuel and
// damage turn a pretty circuit into decisions.

import { AIRCRAFT } from './config.js';
import { terrainHeight } from './terrain.js';

const KNOTS_TO_MS = 0.514444;
const DEG = Math.PI / 180;

export function newFlightState(mission) {
  const s = mission.start;
  return {
    x: s.x, z: s.z, alt: s.alt,
    heading: s.headingDeg * DEG,
    pitch: 0.01, roll: 0,
    speedKnots: s.speedKnots,
    throttle: 0.72,
    verticalSpeed: 0,
    fuel: mission.fuel,
    damage: 0,
    gearDown: false,
    flaps: 0,
    stalled: false,
    grounded: false,
    shake: 0,
  };
}

export function headingDegOf(flight) {
  const d = (flight.heading / DEG) % 360;
  return (d + 360) % 360;
}

export function groundClearance(flight) {
  return flight.alt - terrainHeight(flight.x, flight.z);
}

export function stepFlight(flight, controls, mission, dt) {
  const events = [];
  if (flight.grounded) return events;

  // --- controls answer at every speed, but mushier when slow -------------
  const authority = Math.min(1, Math.max(0.35, flight.speedKnots / 105));
  const targetRoll = controls.bank * 0.92;
  flight.roll += (targetRoll - flight.roll) * Math.min(1, dt * 3.4);
  const pitchRate = controls.pitch * 0.34 * authority;
  flight.pitch = Math.max(-0.46, Math.min(0.40, flight.pitch + pitchRate * dt));
  if (controls.pitch === 0) flight.pitch += (0.005 - flight.pitch) * Math.min(1, dt * 0.55);

  if (controls.throttleUp) flight.throttle = Math.min(1, flight.throttle + dt * 0.55);
  if (controls.throttleDown) flight.throttle = Math.max(0, flight.throttle - dt * 0.65);

  // --- energy: engine adds, drag and climbing take away ------------------
  const flapDrag = flight.flaps * 9;
  const gearDrag = flight.gearDown ? 6 : 0;
  const brakeDrag = controls.brake ? 26 : 0;
  const thrustSpeed = 38 + flight.throttle * 106;
  const gravityTrade = -Math.sin(flight.pitch) * 52;
  const targetSpeed = thrustSpeed + gravityTrade - flapDrag - gearDrag - brakeDrag;
  flight.speedKnots += (targetSpeed - flight.speedKnots) * Math.min(1, dt * 0.42);

  // --- stall: the nose drops, the airframe complains ---------------------
  const stallSpeed = AIRCRAFT.stallKnots - flight.flaps * 7;
  flight.stalled = flight.speedKnots < stallSpeed;
  if (flight.stalled) {
    flight.pitch = Math.max(-0.38, flight.pitch - dt * 0.55);
    flight.shake = Math.min(1, flight.shake + dt * 3);
    events.push('stall');
  } else {
    flight.shake = Math.max(0, flight.shake - dt * 2.2);
  }
  if (flight.speedKnots > AIRCRAFT.neverExceedKnots) {
    flight.damage = Math.min(100, flight.damage + dt * 7);
    flight.shake = Math.min(1, flight.shake + dt * 2);
    events.push('overspeed');
  }

  // --- bank turns the nose; pitch and speed make the climb ---------------
  const turnRate = Math.tan(flight.roll) * 9.81 / Math.max(24, flight.speedKnots * KNOTS_TO_MS);
  flight.heading += turnRate * dt * 1.04;
  const speedMs = flight.speedKnots * KNOTS_TO_MS;
  flight.verticalSpeed = Math.sin(flight.pitch) * speedMs * (flight.stalled ? 0.35 : 1);
  if (flight.stalled) flight.verticalSpeed -= 7.5;

  const windFrom = mission.windFromDeg * DEG;
  const windMs = mission.windKnots * KNOTS_TO_MS;
  const windX = -Math.sin(windFrom) * windMs;
  const windZ = -Math.cos(windFrom) * windMs;
  flight.x += (Math.sin(flight.heading) * speedMs * Math.cos(flight.pitch) + windX) * dt;
  flight.z += (Math.cos(flight.heading) * speedMs * Math.cos(flight.pitch) + windZ) * dt;
  flight.alt += flight.verticalSpeed * dt;

  // --- fuel is a clock you can hear --------------------------------------
  flight.fuel = Math.max(0, flight.fuel - AIRCRAFT.fuelBurnPerSecond * (0.35 + flight.throttle) * dt);
  if (flight.fuel <= 0) {
    flight.throttle = 0;
    events.push('fuel-empty');
  }
  if (flight.alt > 1500) flight.alt = 1500;
  return events;
}

export function judgeTouchdown(flight, onRunway) {
  // Returns 'landed' | 'rough' | 'crashed' | 'ditched' with the reason the
  // debrief will quote back at the pilot.
  const sink = -flight.verticalSpeed;
  const bankDeg = Math.abs(flight.roll) / DEG;
  if (!onRunway) {
    return flight.alt < 4
      ? { outcome: 'ditched', reason: 'You put her on the bay. The boats applauded; the Kestrel did not.' }
      : { outcome: 'crashed', reason: 'Terrain always wins the argument.' };
  }
  if (!flight.gearDown) {
    return { outcome: 'rough', reason: 'Belly landing on Strip 36. Sparks, pride, paperwork — in that order.' };
  }
  if (sink > 6.5 || flight.speedKnots > 118 || bankDeg > 24) {
    return { outcome: 'crashed', reason: 'Too fast, too steep or too sideways for the strip to forgive.' };
  }
  if (sink > 3.4 || flight.speedKnots > 94) {
    return { outcome: 'rough', reason: 'A firm arrival. The undercarriage has filed a complaint.' };
  }
  return { outcome: 'landed', reason: 'A greaser. The tower pretends not to be impressed.' };
}
