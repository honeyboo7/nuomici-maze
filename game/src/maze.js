// Nuomici Maze — maze generation and the graph questions the game asks it.
// Recursive backtracker carves a perfect maze (exactly one route between any
// two cells), so every level is guaranteed solvable. One job: the maze itself.
import { STARS_PER_LEVEL } from './config.js';

// Directions: 0 north, 1 east, 2 south, 3 west. Each cell stores a bitmask of
// the walls still standing around it: N=1, E=2, S=4, W=8.
export const DIRS = [
  { dx: 0, dy: -1, bit: 1, opp: 4 },
  { dx: 1, dy: 0, bit: 2, opp: 8 },
  { dx: 0, dy: 1, bit: 4, opp: 1 },
  { dx: -1, dy: 0, bit: 8, opp: 2 },
];

export function cellIndex(maze, x, y) {
  return y * maze.cols + x;
}

export function inBounds(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}

/** True when the wall in direction `dir` from (x, y) is open (no wall). */
export function isOpen(maze, x, y, dir) {
  if (!inBounds(maze, x, y)) return false;
  const d = DIRS[dir];
  const nx = x + d.dx;
  const ny = y + d.dy;
  if (!inBounds(maze, nx, ny)) return false;
  return (maze.walls[cellIndex(maze, x, y)] & d.bit) === 0;
}

/** Open neighbours of (x, y): [{x, y, dir}]. */
export function openNeighbours(maze, x, y) {
  const out = [];
  for (let dir = 0; dir < 4; dir += 1) {
    if (isOpen(maze, x, y, dir)) {
      out.push({ x: x + DIRS[dir].dx, y: y + DIRS[dir].dy, dir });
    }
  }
  return out;
}

/** Breadth-first distances (and previous cells) from (sx, sy). */
export function bfs(maze, sx, sy) {
  const total = maze.cols * maze.rows;
  const dist = new Int32Array(total).fill(-1);
  const prev = new Int32Array(total).fill(-1);
  const queue = [cellIndex(maze, sx, sy)];
  dist[queue[0]] = 0;
  for (let head = 0; head < queue.length; head += 1) {
    const cur = queue[head];
    const cx = cur % maze.cols;
    const cy = Math.floor(cur / maze.cols);
    for (const n of openNeighbours(maze, cx, cy)) {
      const ni = cellIndex(maze, n.x, n.y);
      if (dist[ni] === -1) {
        dist[ni] = dist[cur] + 1;
        prev[ni] = cur;
        queue.push(ni);
      }
    }
  }
  return { dist, prev };
}

/** The shortest path (list of {x, y}) from (sx, sy) to (tx, ty). */
export function bfsPath(maze, sx, sy, tx, ty) {
  const { dist, prev } = bfs(maze, sx, sy);
  const target = cellIndex(maze, tx, ty);
  if (dist[target] === -1) return [];
  const path = [];
  let cur = target;
  while (cur !== -1) {
    path.push({ x: cur % maze.cols, y: Math.floor(cur / maze.cols) });
    cur = prev[cur];
  }
  path.reverse();
  return path;
}

/** Carve a perfect maze; the start is the top-left cell, the exit the cell
 *  farthest from it by maze distance. `loops` extra walls are then knocked
 *  down, so later levels have branches and more than one route. */
export function generateMaze(cols, rows, random, loops = 0) {
  const walls = new Uint8Array(cols * rows).fill(15);
  const visited = new Uint8Array(cols * rows);
  const maze = { cols, rows, walls };
  const stack = [{ x: 0, y: 0 }];
  visited[0] = 1;
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = [];
    for (let dir = 0; dir < 4; dir += 1) {
      const nx = cur.x + DIRS[dir].dx;
      const ny = cur.y + DIRS[dir].dy;
      if (inBounds(maze, nx, ny) && !visited[cellIndex(maze, nx, ny)]) options.push(dir);
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = random.shuffle(options)[0];
    const d = DIRS[dir];
    const nx = cur.x + d.dx;
    const ny = cur.y + d.dy;
    walls[cellIndex(maze, cur.x, cur.y)] &= ~d.bit;
    walls[cellIndex(maze, nx, ny)] &= ~d.opp;
    visited[cellIndex(maze, nx, ny)] = 1;
    stack.push({ x: nx, y: ny });
  }
  const start = { x: 0, y: 0 };
  // Extra loops: knock down a few standing interior walls at random, so the
  // maze stops being a single winding corridor and gains branches.
  for (let n = 0; n < loops; n += 1) {
    const x = 1 + random.int(cols - 2);
    const y = 1 + random.int(rows - 2);
    const dir = random.int(2) + 1; // east or south only: each wall once
    const d = DIRS[dir];
    const nx = x + d.dx;
    const ny = y + d.dy;
    if (!inBounds(maze, nx, ny)) continue;
    walls[cellIndex(maze, x, y)] &= ~d.bit;
    walls[cellIndex(maze, nx, ny)] &= ~d.opp;
  }
  const { dist } = bfs(maze, start.x, start.y);
  let exit = start;
  let best = -1;
  for (let i = 0; i < dist.length; i += 1) {
    if (dist[i] > best) {
      best = dist[i];
      exit = { x: i % cols, y: Math.floor(i / cols) };
    }
  }
  maze.start = start;
  maze.exit = exit;
  maze.startDist = dist;
  return maze;
}

/** Star spots: one farthest dead end per zone of the maze (zones split it by
 *  x thirds), so the three stars sit in different areas and side branches and
 *  the player must explore to find them — never all on the main route. */
export function findStarCells(maze) {
  const deadEnds = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      if (x === maze.start.x && y === maze.start.y) continue;
      if (x === maze.exit.x && y === maze.exit.y) continue;
      if (openNeighbours(maze, x, y).length !== 1) continue;
      deadEnds.push({ x, y, d: maze.startDist[cellIndex(maze, x, y)] });
    }
  }
  deadEnds.sort((a, b) => b.d - a.d);
  const zones = 3;
  const zoneOf = (x) => Math.min(zones - 1, Math.floor((x / maze.cols) * zones));
  const picked = [];
  for (let z = 0; z < zones && picked.length < STARS_PER_LEVEL; z += 1) {
    const inZone = deadEnds.filter((p) => zoneOf(p.x) === z && !picked.includes(p));
    if (inZone.length > 0) picked.push(inZone[0]);
  }
  // Fill up from the farthest remaining dead ends, then any far cell.
  for (const p of deadEnds) {
    if (picked.length >= STARS_PER_LEVEL) break;
    if (!picked.includes(p)) picked.push(p);
  }
  if (picked.length < STARS_PER_LEVEL) {
    const rest = [];
    for (let y = 0; y < maze.rows; y += 1) {
      for (let x = 0; x < maze.cols; x += 1) {
        if (picked.some((p) => p.x === x && p.y === y)) continue;
        if (x === maze.start.x && y === maze.start.y) continue;
        if (x === maze.exit.x && y === maze.exit.y) continue;
        rest.push({ x, y, d: maze.startDist[cellIndex(maze, x, y)] });
      }
    }
    rest.sort((a, b) => b.d - a.d);
    while (picked.length < STARS_PER_LEVEL && rest.length > 0) picked.push(rest.shift());
  }
  return picked.map((p) => ({ x: p.x, y: p.y }));
}

/** An exit-passage wall: a standing wall between two adjacent cells whose
 *  maze route is long (>= 8 steps), so knocking it down opens a direct route
 *  to the exit. The wall is removed only when the last star is collected. */
export function findExitPassage(maze) {
  let best = null;
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      for (const dir of [1, 2]) {
        const d = DIRS[dir];
        const nx = x + d.dx;
        const ny = y + d.dy;
        if (!inBounds(maze, nx, ny)) continue;
        if (isOpen(maze, x, y, dir)) continue;
        const { dist } = bfs(maze, x, y);
        const d2 = dist[cellIndex(maze, nx, ny)];
        if (d2 >= 8 && (best === null || d2 > best.dist)) {
          best = { x, y, dir, dist: d2 };
        }
      }
    }
  }
  return best;
}

/** Knock the exit-passage wall down (both sides). */
export function openExitPassage(maze, passage) {
  if (!passage) return;
  const d = DIRS[passage.dir];
  const nx = passage.x + d.dx;
  const ny = passage.y + d.dy;
  maze.walls[cellIndex(maze, passage.x, passage.y)] &= ~d.bit;
  maze.walls[cellIndex(maze, nx, ny)] &= ~d.opp;
}
