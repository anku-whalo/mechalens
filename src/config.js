// MechaLens — HCI HA3, Group F.
// AI-generated (Claude, Anthropic, model claude-opus-5-5, 2026-12-20): central configuration (adapted and reviewed by the team)
// All positions are in metres. The room is 5 x 5 m, the back wall is at z = -2.5.

export const COLORS = {
  navy: '#0b1830',
  navyAlpha: 'rgba(11, 24, 48, 0.86)',
  navyLine: 'rgba(120, 200, 255, 0.22)',
  cyan: '#22d3ee',
  cyanDark: '#0e7490',
  white: '#ffffff',
  muted: '#a9bdd6',
  amber: '#fbbf24',
  green: '#34d399',
  red: '#f87171',
  water: '#5fb2e8'
};

// Labels shared with the persona / user journey (Deliverable 2) – the "red thread".
export const JOURNEY = ['Notice', 'Assess', 'Prepare', 'Repair', 'Verify'];

export const POS = {
  camera: { x: 0.05, y: 1.6, z: 0.15 },
  washer: { x: 0, z: -2.16, w: 0.66, h: 0.82, d: 0.64 },
  sink: { x: -1.45, z: -2.27 },
  toilet: { x: 1.8, z: -2.1 },
  bucketStart: { x: -0.95, y: 0, z: -1.72 },
  bucketTarget: { x: 0.98, y: 0, z: -1.78 },
  drain: { x: 0.62, y: 0.62, z: -2.5 },
  puddle: { x: 0.6, z: -1.72 },
  panel: { x: -0.66, y: 1.4, z: -1.4, rotY: 20 },
  panelWidth: 0.8
};

// Control points of the drain hose (THREE.CatmullRomCurve3). Same count in both states,
// so the hose can be interpolated smoothly between "disconnected" and "connected".
export const HOSE = {
  radius: 0.018,
  disconnected: [
    [0.24, 0.24, -2.42],
    [0.4, 0.26, -2.36],
    [0.56, 0.16, -2.16],
    [0.62, 0.06, -1.97],
    [0.58, 0.1, -1.8]
  ],
  connected: [
    [0.24, 0.24, -2.42],
    [0.42, 0.24, -2.3],
    [0.58, 0.44, -2.3],
    [0.62, 0.62, -2.33],
    [0.62, 0.62, -2.415]
  ]
};

export const TIMING = {
  scanMs: 1500,
  bucketMoveMs: 750,
  hoseMoveMs: 800,
  verifyMs: 2000,
  gazeDwellMs: 1500,
  clickCooldownMs: 450
};

// End of AI-generated code
