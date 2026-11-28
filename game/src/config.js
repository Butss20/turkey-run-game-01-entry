// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Distances are in metres (40 px of scrolling = 1 m). The turkey runs from the farmyard,
// through the barn and the kitchen, to the forest gate 2600 m away.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of scrolling per metre of the escape. */
export const PX_PER_METRE = 40;

export const TURKEY = {
  xMin: 140,
  xMax: 700,
  startX: 320,
  width: 64,
  height: 56,
  /** Base scroll speed (px/s) while running; the turkey's pace keys add or subtract. */
  baseSpeed: 380,
  paceBonus: 110,
  pacePenalty: 200,
  gravity: 2400,
  jumpVelocity: -1080,
  /** Seconds of coyote time after leaving the ground, and jump buffering. */
  coyote: 0.09,
  jumpBuffer: 0.12,
  invulnerable: 1.6,
  knockback: 70,
};

export const FARMER = {
  width: 66,
  height: 104,
  startX: -90,
  /** His running speed in world metres: the screen shows his world speed minus the
   * turkey's scroll speed, so he only gains when the turkey dawdles or is slowed. */
  baseSpeed: 455,
  speedPerStage: 22,
  slowTurkeyBonus: 100,
  /** How far back he is thrown when a haystack search ends. */
  searchSetback: 170,
  searchTime: 2.6,
  /** He stops gaining while the turkey is hidden, and searches instead. */
  catchGap: 18,
};

export const LIVES = 3;

export const STAGES = [
  { name: 'FARMYARD', start: 0, speed: 0, sky: ['#f7b267', '#f4845f'], ground: '#7a5230' },
  { name: 'BARN', start: 700, speed: 25, sky: ['#8a5a3b', '#5d3a28'], ground: '#4a3220' },
  { name: 'KITCHEN', start: 1400, speed: 55, sky: ['#c96f4a', '#8a3b2e'], ground: '#6b4a3a' },
  { name: 'FOREST EDGE', start: 2100, speed: 85, sky: ['#e07856', '#7a9e5f'], ground: '#5d6b35' },
];

/** The forest gate — reaching this distance means the turkey escaped. */
export const GOAL_METRES = 2600;

export const OBSTACLE = {
  fence: { width: 26, height: 62, solid: true },
  bale: { width: 74, height: 58, solid: true },
  oven: { width: 96, height: 112, solid: true },
  mud: { width: 130, height: 14, solid: false },
  haystack: { width: 96, height: 78, solid: false },
};

export const PICKUP = {
  corn: { size: 26, points: 10 },
  feather: { size: 30, points: 50 },
  chilli: { size: 28, boostSeconds: 3, boostSpeed: 170 },
};

export const SCORE = {
  perMetre: 1,
  stageBonus: 250,
};

/** How many world objects can exist at once; the pools are allocated once, at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c96f2e'],
  turkeyHead: '#e8e2d5',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2a541',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a7a',
  farmerSkin: '#e8b98a',
  farmerHat: '#c9a227',
  knifeBlade: '#d7dce3',
  knifeHandle: '#3a2a1a',
  corn: '#f2c94c',
  feather: '#f7e8c9',
  chilli: '#d92b1f',
  flame: ['#ffd23f', '#ff7b2f', '#e83e1f'],
  hay: '#d9a441',
  wood: '#8a5a2e',
  text: '#fff8ec',
  muted: '#e8d9b8',
  danger: '#ff5a3c',
  panel: 'rgba(40, 22, 12, 0.82)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'last-gobble.best';
