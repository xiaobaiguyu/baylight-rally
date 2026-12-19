// Baylight Rally — the coastline itself: height field, shore, landmarks.
// Deterministic and smooth, so the same bay greets every sortie.

import { RUNWAY } from './config.js';

export function coastXAt(z) {
  return -210 + 250 * Math.sin(z * 0.00042) + 110 * Math.sin(z * 0.00131 + 1.7);
}

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function ridgeNoise(x, z) {
  return (
    0.55 * Math.sin(x * 0.0016 + z * 0.0009) +
    0.35 * Math.sin(x * 0.0007 - z * 0.0018 + 2.1) +
    0.28 * Math.sin((x + z) * 0.0026 + 0.6) +
    0.18 * Math.sin(x * 0.0051) * Math.sin(z * 0.0043)
  );
}

export function terrainHeight(x, z) {
  const shore = coastXAt(z);
  const inland = x - shore;
  let h;
  if (inland < 0) {
    h = -9 + inland * 0.012; // bay floor, safely under the waterline
  } else {
    const rise = smoothstep(0, 1500, inland);
    const hills = 46 + 150 * rise + 95 * Math.max(0, ridgeNoise(x, z)) * (0.35 + rise);
    const beach = 3 + inland * 0.045;
    h = Math.max(beach, hills * smoothstep(60, 520, inland) + beach * (1 - smoothstep(60, 520, inland)));
  }
  // The gorge the sprint threads: carve a readable slot through the ridge.
  const gorgeCentre = 150 + 130 * Math.sin(z * 0.0011);
  const gorgeDepth = 68 * Math.exp(-((x - gorgeCentre) ** 2) / (2 * 190 ** 2));
  const gorgeBand = smoothstep(1450, 1900, z) * (1 - smoothstep(3600, 4100, z));
  if (h > 20) h -= gorgeDepth * gorgeBand;
  // Flatten the airfield plateau and the town bench beside it.
  const dx = Math.abs(x - RUNWAY.centreX);
  const dz = Math.abs(z - RUNWAY.centreZ);
  const approachReach = z < RUNWAY.centreZ ? 1850 : 1250;
  const field = smoothstep(720, 220, dx) * smoothstep(approachReach, 620, dz);
  h = h * (1 - field) + RUNWAY.elevationMetres * field;
  const town = smoothstep(430, 220, Math.hypot(x - 880, z - 6550));
  h = h * (1 - town * 0.8) + 26 * town * 0.8;
  return h;
}

export function isWater(x, z) {
  return terrainHeight(x, z) < 1.5;
}

export function cellHash(ix, iz) {
  let n = (ix * 374761393 + iz * 668265263) | 0;
  n = (n ^ (n >> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

export const LANDMARKS = [
  { kind: 'lighthouse', x: -285, z: 1760, label: 'Gull Rock Light' },
  { kind: 'lighthouse', x: -520, z: 5120, label: 'North Point Light' },
  { kind: 'turbine', x: 980, z: 2280, label: 'Ridge turbines' },
  { kind: 'turbine', x: 1120, z: 2720, label: '' },
  { kind: 'turbine', x: 900, z: 3180, label: '' },
  { kind: 'turbine', x: 1240, z: 4700, label: '' },
  { kind: 'bridge', x: -60, z: 3340, label: 'Baylight Bridge' },
  { kind: 'harbour', x: 120, z: 4280, label: 'Kestrel Harbour' },
];

export function townHouses() {
  const houses = [];
  for (let i = 0; i < 46; i++) {
    const gx = 620 + (i % 8) * 52 + cellHash(i, 7) * 22;
    const gz = 6280 + Math.floor(i / 8) * 64 + cellHash(i, 13) * 26;
    houses.push({ x: gx, z: gz, w: 20 + cellHash(i, 3) * 14, tone: cellHash(i, 5) });
  }
  for (let i = 0; i < 26; i++) {
    const gx = 40 + (i % 6) * 46 + cellHash(i, 21) * 18;
    const gz = 4140 + Math.floor(i / 6) * 58 + cellHash(i, 23) * 20;
    houses.push({ x: gx, z: gz, w: 17 + cellHash(i, 29) * 12, tone: cellHash(i, 31) });
  }
  return houses;
}

export function boatsOnBay() {
  const boats = [];
  for (let i = 0; i < 14; i++) {
    boats.push({
      x: -520 - cellHash(i, 41) * 900,
      z: 300 + i * 470 + cellHash(i, 43) * 240,
      heading: cellHash(i, 47) * Math.PI * 2,
      sail: i % 3 !== 0,
    });
  }
  return boats;
}

export function cloudsOverBay() {
  const clouds = [];
  for (let i = 0; i < 26; i++) {
    clouds.push({
      x: -1400 + cellHash(i, 53) * 3400,
      z: -600 + i * 330 + cellHash(i, 59) * 220,
      alt: 620 + cellHash(i, 61) * 260,
      size: 130 + cellHash(i, 67) * 190,
    });
  }
  return clouds;
}
