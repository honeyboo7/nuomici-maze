// Nuomici Maze — shared constants: level sizes, timing, palette.
// One job: every number and colour the other modules agree on lives here.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

// Three levels, growing and each with its own look and structure: level 1 is
// a compact guided garden, level 2 is branchier with stars spread wide,
// level 3 is the biggest with hidden loop paths. `loops` counts extra walls
// knocked down after carving, so later mazes have more than one route.
export const LEVELS = [
  {
    cols: 12, rows: 12, name: 'GARDEN', loops: 0,
    theme: { floorLit: '#f4fbf0', floorSeen: '#d3e6cb', wall: '#fff3d6', accent: '#7ec850', exitGlow: '#ffd34d' },
  },
  {
    cols: 18, rows: 18, name: 'BLOSSOM', loops: 14,
    theme: { floorLit: '#fdf3f6', floorSeen: '#e9c9d8', wall: '#ffe9f1', accent: '#f26d96', exitGlow: '#ffd34d' },
  },
  {
    cols: 24, rows: 24, name: 'MIDNIGHT', loops: 18,
    theme: { floorLit: '#eef0ff', floorSeen: '#b7bfe8', wall: '#dfe6ff', accent: '#7d8cff', exitGlow: '#ffe27a' },
  },
];

export const STARS_PER_LEVEL = 3;
export const FOG_RADIUS = 3;
// Seconds one cell-step is worth on the clock when staging a screenshot.
export const STEP_SECONDS = 0.32;
// Seconds one cell-step takes to animate in live play.
export const MOVE_TIME = 0.16;

export const BEST_KEY = 'nuomici-maze-best-ms';

export const PALETTE = {
  bgTop: '#1c2342',
  bgBottom: '#2a1a38',
  floorLit: '#fdf3f6',
  floorSeen: '#c9b8d6',
  floorDark: '#232a47',
  wall: '#ffe9f1',
  wallDark: '#4a5578',
  pink: '#ff9ebb',
  pinkDeep: '#f26d96',
  mochi: '#ffb3c8',
  mochiDark: '#e87a9e',
  gold: '#ffd34d',
  goldDeep: '#e8a91c',
  cream: '#fff6ec',
  ink: '#2b2340',
  muted: '#9aa3c0',
  panel: '#ffffff',
};
