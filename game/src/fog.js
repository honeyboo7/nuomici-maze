// Nuomici Maze — fog of war. Cells the player has walked near stay explored
// (dim on the map); only cells near the player right now are fully lit. One
// job: what the player has seen, and what they can see now.
import { FOG_RADIUS } from './config.js';

export function createFog(cols, rows) {
  const visited = new Uint8Array(cols * rows);
  return {
    cols,
    rows,
    visited,
    /** Mark every cell within the fog radius of (cx, cy) as explored. */
    reveal(cx, cy) {
      const r = FOG_RADIUS;
      for (let dy = -r; dy <= r; dy += 1) {
        for (let dx = -r; dx <= r; dx += 1) {
          if (dx * dx + dy * dy > r * r + 0.5) continue;
          const x = cx + dx;
          const y = cy + dy;
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
          visited[y * cols + x] = 1;
        }
      }
    },
    isVisited(x, y) {
      return visited[y * cols + x] === 1;
    },
    /** Fully lit right now: explored and within the fog radius of the player. */
    isLit(x, y, px, py) {
      if (!this.isVisited(x, y)) return false;
      const dx = x - px;
      const dy = y - py;
      return dx * dx + dy * dy <= FOG_RADIUS * FOG_RADIUS + 0.5;
    },
    exploredCount() {
      let n = 0;
      for (let i = 0; i < visited.length; i += 1) n += visited[i];
      return n;
    },
    exploredPercent() {
      return Math.round((this.exploredCount() / (cols * rows)) * 100);
    },
  };
}
