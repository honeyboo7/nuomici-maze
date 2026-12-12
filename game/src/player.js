// Nuomici Maze — the player: a pink mochi ball. Holds the grid cell it stands
// on and the smooth glide between cells while it moves. One job: where the
// player is, and the animation between cells.
import { MOVE_TIME } from './config.js';

export function createPlayer(x, y) {
  return {
    cx: x,
    cy: y,
    // Render position in cell coordinates (fractional while gliding).
    fx: x,
    fy: y,
    fromX: x,
    fromY: y,
    toX: x,
    toY: y,
    moving: false,
    animT: 0,
    /** Begin gliding to the neighbouring cell (nx, ny). */
    startMove(nx, ny) {
      this.fromX = this.cx;
      this.fromY = this.cy;
      this.toX = nx;
      this.toY = ny;
      this.cx = nx;
      this.cy = ny;
      this.moving = true;
      this.animT = 0;
    },
    /** Advance the glide by dt seconds; true when it just arrived. */
    update(dt) {
      if (!this.moving) return false;
      this.animT += dt / MOVE_TIME;
      if (this.animT >= 1) {
        this.animT = 1;
        this.fx = this.toX;
        this.fy = this.toY;
        this.moving = false;
        return true;
      }
      const t = this.animT;
      // Ease out: quick start, soft landing.
      const e = 1 - (1 - t) * (1 - t);
      this.fx = this.fromX + (this.toX - this.fromX) * e;
      this.fy = this.fromY + (this.toY - this.fromY) * e;
      return false;
    },
    /** Snap to a cell at once (used when staging screenshots). */
    snapTo(x, y) {
      this.cx = x;
      this.cy = y;
      this.fx = x;
      this.fy = y;
      this.fromX = x;
      this.fromY = y;
      this.toX = x;
      this.toY = y;
      this.moving = false;
      this.animT = 0;
    },
  };
}
