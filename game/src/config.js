// Ember Coast Grand Prix — every tuning number, colour and car in one place.
// The playfield is a fixed 1280x800 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. Speeds are px/s; the HUD
// shows km/h (speed * 0.9, tuned so 210 px/s reads as a believable 189 km/h).
export const FIELD = { width: 1280, height: 800 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** 3 laps, 5 cars on the grid (the player + 4 rivals). */
export const LAPS = 3;
export const CAR_COUNT = 5;

/** Sunset coast palette: warm sand, ember sky light, dark asphalt, bright cars. */
export const PALETTE = {
  sandLight: '#f0c98a',
  sand: '#e3b878',
  sandDark: '#d09e5e',
  sea: '#2e7f9e',
  seaDeep: '#1f5f7d',
  seaFoam: '#bfe8e2',
  grass: '#7fae5a',
  asphalt: '#3a3a44',
  asphaltEdge: '#23232c',
  kerbRed: '#e5484d',
  kerbWhite: '#f5f2e8',
  centreLine: '#e8e4d2',
  boostPad: '#ff9f1c',
  oil: '#17171c',
  text: '#fff7e8',
  muted: '#cbb98f',
  panel: 'rgba(20, 16, 24, 0.72)',
  panelSolid: '#17121e',
  gold: '#ffc53d',
};

/** Sunset sky light the canvas fades into at the vignette edges. */
export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const FONT_DISPLAY = '"Arial Black", "Segoe UI", system-ui, sans-serif';

/**
 * The circuit's control points, clockwise from the start/finish straight at the
 * bottom. The shape is the track's signature: a long bottom straight, a fast
 * right-hand sweeper, S-curves across the top, and a tight hairpin down the
 * left that doubles back on itself before the chicane home.
 */
export const CONTROL_POINTS = [
  [640, 700], // 0 start / finish straight
  [960, 690], // 1 bottom straight
  [1130, 580], // 2 bottom-right sweeper
  [1140, 400], // 3 right side
  [1170, 230], // 4 right kink
  [1010, 140], // 5 top-right
  [790, 120], // 6 top straight
  [610, 175], // 7 S-curve dip
  [430, 125], // 8 S-curve rise
  [240, 165], // 9 top-left
  [150, 320], // 10 left side
  [130, 500], // 11 hairpin approach
  [200, 650], // 12 hairpin bottom
  [360, 620], // 13 hairpin exit
  [320, 460], // 14 hairpin return leg
  [430, 520], // 15 chicane entry
  [540, 640], // 16 chicane jog
];

/** Half the drivable width of the track, in px. */
export const TRACK_HALF_WIDTH = 52;

/** Sample indices (along the centreline) where boost pads sit. */
export const BOOST_PADS = [40, 430];
/** Sample indices where oil slicks sit: hairpin exit and chicane entry. */
export const OIL_SLICKS = [640, 745];

/**
 * The five cars. The player drives Ember; each rival has its own silhouette
 * (nose length, wing, roof stripe), colour and handling, so the field reads
 * apart at a glance and plays differently lap to lap.
 */
export const CARS = [
  {
    id: 'ember', name: 'EMBER', color: '#ff5a1f', dark: '#c23a08', accent: '#ffd23d',
    topSpeed: 335, accel: 235, brake: 420, grip: 1.0, nose: 1.0, wing: true, stripe: true,
  },
  {
    id: 'vela', name: 'VELA', color: '#2ec4b6', dark: '#147a70', accent: '#e8fff9',
    topSpeed: 330, accel: 225, brake: 400, grip: 1.02, nose: 0.9, wing: true, stripe: false,
  },
  {
    id: 'kestrel', name: 'KESTREL', color: '#ffd60a', dark: '#a88600', accent: '#3a2c00',
    topSpeed: 352, accel: 200, brake: 380, grip: 0.94, nose: 1.25, wing: false, stripe: true,
  },
  {
    id: 'mako', name: 'MAKO', color: '#4361ee', dark: '#22337f', accent: '#dbe4ff',
    topSpeed: 318, accel: 265, brake: 430, grip: 1.06, nose: 0.8, wing: true, stripe: false,
  },
  {
    id: 'sable', name: 'SABLE', color: '#9d4edd', dark: '#5a189a', accent: '#f3d8ff',
    topSpeed: 326, accel: 220, brake: 410, grip: 1.12, nose: 1.05, wing: false, stripe: true,
  },
];

/** Grid slots behind the start line, in race order (player starts last, P5). */
export const GRID_OFFSETS = [
  { back: 26, side: -26 }, { back: 26, side: 26 },
  { back: 62, side: -26 }, { back: 62, side: 26 },
  { back: 98, side: 0 },
];

/** Countdown: seconds each of 3, 2, 1 is held before GO. */
export const COUNTDOWN_STEP = 0.75;

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'ember-coast-grand-prix.best';
