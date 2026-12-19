// Baylight Rally — mission cards, aircraft tuning and the colour script.
// One clear job: every number the rest of the game argues about lives here.

export const AIRCRAFT = {
  name: 'Kestrel K-2',
  stallKnots: 54,
  cruiseKnots: 118,
  neverExceedKnots: 196,
  maxThrottle: 1,
  fuelBurnPerSecond: 0.34,
  ringRadiusMetres: 46,
};

export const RUNWAY = {
  name: 'Baylight Strip 36',
  centreX: 420,
  centreZ: 6950,
  lengthMetres: 1040,
  widthMetres: 58,
  elevationMetres: 14,
  headingDeg: 360,
};

export const MISSIONS = [
  {
    id: 'rally',
    title: '1 · BAYLIGHT RALLY',
    brief: 'Eight rings over bay, canyon and ridge — then land on Strip 36.',
    detail: 'Centre hits build your combo. Fuel is generous, pride is not.',
    timeOfDay: 'morning',
    windKnots: 6,
    windFromDeg: 270,
    fuel: 100,
    parSeconds: 150,
    start: { x: -60, z: -420, alt: 275, headingDeg: 14, speedKnots: 112 },
    rings: [
      [90, 430, 248], [470, 1220, 305], [150, 1980, 205], [-330, 2720, 268],
      [-620, 3560, 196], [-140, 4380, 322], [430, 5180, 238], [420, 5960, 176],
    ],
  },
  {
    id: 'canyon',
    title: '2 · CANYON SPRINT',
    brief: 'Six low rings through the gorge. Fast, tight, no sightseeing.',
    detail: 'Half the fuel, twice the crosswind. Brake with SPACE before you bend her.',
    timeOfDay: 'noon',
    windKnots: 13,
    windFromDeg: 240,
    fuel: 52,
    parSeconds: 95,
    start: { x: 40, z: 980, alt: 215, headingDeg: 4, speedKnots: 126 },
    rings: [
      [150, 1760, 168], [120, 2380, 150], [260, 3020, 185],
      [40, 3680, 158], [240, 4380, 205], [420, 5300, 172],
    ],
  },
  {
    id: 'dusk',
    title: '3 · DUSK APPROACH',
    brief: 'Three rings in the last light, then a greaser onto the lit strip.',
    detail: 'Gear down (G), flaps (F), 72 knots over the fence. The town is watching.',
    timeOfDay: 'dusk',
    windKnots: 9,
    windFromDeg: 300,
    fuel: 64,
    parSeconds: 105,
    start: { x: -420, z: 4680, alt: 330, headingDeg: 38, speedKnots: 104 },
    rings: [
      [-60, 5400, 252], [300, 5980, 196], [420, 6300, 150],
    ],
  },
];

export const SKY_SCRIPTS = {
  morning: {
    zenith: '#2e6fb7', horizon: '#cfe8f2', sun: '#fff3c4', sunAzimuthDeg: 118, sunHeight: 0.42,
    sea: '#1d6f8e', seaSparkle: '#bfe9f5', haze: 'rgba(207,232,242,0.55)',
    grassLow: '#69a854', grassHigh: '#3f7d4a', rock: '#8a7f6d', sand: '#e3d29b',
  },
  noon: {
    zenith: '#1f6fd0', horizon: '#dff3fb', sun: '#ffffff', sunAzimuthDeg: 176, sunHeight: 0.78,
    sea: '#14749c', seaSparkle: '#d8f4ff', haze: 'rgba(223,243,251,0.45)',
    grassLow: '#74b657', grassHigh: '#478550', rock: '#94876f', sand: '#ecd9a4',
  },
  dusk: {
    zenith: '#2c3a6e', horizon: '#ff9e5e', sun: '#ffd27a', sunAzimuthDeg: 262, sunHeight: 0.10,
    sea: '#274b73', seaSparkle: '#ffb37a', haze: 'rgba(255,158,94,0.42)',
    grassLow: '#4d7a4c', grassHigh: '#2f5c40', rock: '#6e5a52', sand: '#c9a06b',
  },
};

export const CONTROLS_LINE =
  'Arrows / A D steer · W S throttle · SPACE brake · F flaps · G gear · C camera · drag mouse to bank';
