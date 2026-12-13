// Nuomici Maze — the world: one level at a time, the run's clock and counts,
// and the rules that tie maze, fog, stars and player together. One job: the
// rules of a run (three levels, stars unlock the exit, exit passage opens last).
import { LEVELS, STARS_PER_LEVEL } from './config.js';
import { generateMaze, findStarCells, findExitPassage, openExitPassage, isOpen, bfsPath, DIRS } from './maze.js';
import { createFog } from './fog.js';
import { createStars } from './stars.js';
import { createPlayer } from './player.js';
import { createSound } from './sound.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_PAUSED = 'paused';
export const PHASE_LEVEL_CLEAR = 'levelclear';
export const PHASE_DONE = 'done';

/** mm:ss.t — the clock the HUD shows. */
export function formatTime(seconds) {
  const total = Math.max(0, seconds);
  const minutes = Math.floor(total / 60);
  const secs = Math.floor(total % 60);
  const tenths = Math.floor((total * 10) % 10);
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function createWorld(random) {
  const sound = createSound();
  const world = {
    random,
    sound,
    phase: PHASE_TITLE,
    levelIndex: 0,
    maze: null,
    fog: null,
    stars: null,
    player: null,
    exitPassage: null,
    exitPassageOpen: false,
    exitUnlocked: false,
    timer: 0,
    steps: 0,
    totalTime: 0,
    totalSteps: 0,
    totalStars: 0,
    levelTime: 0,
    levelSteps: 0,
    banner: null,
    bannerUntil: 0,
    autoPath: [],
    bestMs: null,
    // Pink footprints the mochi leaves behind: one dot per walked cell,
    // refreshed on revisit, lasting the whole level so the trail shows the
    // whole route, not just the last few steps.
    footprints: [],
    // Star-pickup bursts: {x, y, at} in level time; drawn for ~0.7 s.
    bursts: [],
    lastStarAt: -10,

    level() {
      return LEVELS[this.levelIndex];
    },
    starsLeft() {
      return this.stars ? this.stars.total() - this.stars.collected() : STARS_PER_LEVEL;
    },

    setBanner(text, sub, seconds = 2.5) {
      this.banner = { text, sub: sub ?? '' };
      this.bannerUntil = this.timer + seconds;
    },

    /** Build level `index` fresh (new maze, fog, stars, player at the start). */
    resetLevel(index) {
      this.levelIndex = index;
      const level = LEVELS[index];
      this.maze = generateMaze(level.cols, level.rows, this.random, level.loops);
      this.fog = createFog(level.cols, level.rows);
      this.stars = createStars(findStarCells(this.maze));
      this.player = createPlayer(this.maze.start.x, this.maze.start.y);
      this.exitPassage = findExitPassage(this.maze);
      this.exitPassageOpen = false;
      this.exitUnlocked = false;
      this.timer = 0;
      this.steps = 0;
      this.autoPath = [];
      this.footprints = [];
      this.bursts = [];
      this.lastStarAt = -10;
      this.fog.reveal(this.player.cx, this.player.cy);
      this.setBanner(`LEVEL ${index + 1} — ${level.name}`, `${level.cols} × ${level.rows} maze · find 3 stars, open the glowing exit`, 3);
    },

    startGame() {
      this.totalTime = 0;
      this.totalSteps = 0;
      this.totalStars = 0;
      this.resetLevel(0);
      this.phase = PHASE_PLAY;
      this.sound.unlock();
    },

    nextLevel() {
      if (this.levelIndex + 1 >= LEVELS.length) return;
      this.resetLevel(this.levelIndex + 1);
      this.phase = PHASE_PLAY;
    },

    togglePause() {
      if (this.phase === PHASE_PLAY) this.phase = PHASE_PAUSED;
      else if (this.phase === PHASE_PAUSED) this.phase = PHASE_PLAY;
    },

    /** Walk the player one cell in direction `dir` (0 N, 1 E, 2 S, 3 W).
     *  Returns 'moved', 'bump' or 'locked'. The live loop calls this when a
     *  glide finishes; the screenshot stager calls it directly, so a staged
     *  frame is a real run of the rules, not a mock. */
    stepCell(dir) {
      if (this.phase !== PHASE_PLAY || this.player.moving) return 'bump';
      const p = this.player;
      if (!isOpen(this.maze, p.cx, p.cy, dir)) {
        this.sound.bump();
        return 'bump';
      }
      const d = DIRS[dir];
      const nx = p.cx + d.dx;
      const ny = p.cy + d.dy;
      p.startMove(nx, ny);
      this.steps += 1;
      this.sound.step();
      this.fog.reveal(nx, ny);
      // One footprint per walked cell, refreshed when revisited: the trail
      // lasts the whole level (bounded by the level's cell count, no 48-step cap).
      const walked = this.footprints.find((fp) => fp.x === nx && fp.y === ny);
      if (walked) walked.at = this.timer;
      else this.footprints.push({ x: nx, y: ny, at: this.timer });
      if (this.stars.takeAt(nx, ny)) {
        this.totalStars += 1;
        this.lastStarAt = this.timer;
        this.bursts.push({ x: nx, y: ny, at: this.timer });
        this.sound.star();
        if (this.stars.allCollected()) {
          this.exitUnlocked = true;
          if (this.exitPassage) {
            openExitPassage(this.maze, this.exitPassage);
            this.exitPassageOpen = true;
          }
          this.sound.exitOpen();
          this.setBanner('ALL 3 STARS — EXIT OPEN!', 'the golden door is open — go!', 3);
        } else {
          this.setBanner(`STAR ${this.stars.collected()} OF 3!`, `${this.starsLeft()} more to open the exit`, 1.6);
        }
      }
      if (nx === this.maze.exit.x && ny === this.maze.exit.y) {
        if (this.exitUnlocked) this.levelClear();
        else {
          this.setBanner('THE EXIT IS LOCKED', 'collect all 3 stars to open it', 2);
          this.sound.bump();
          return 'locked';
        }
      }
      return 'moved';
    },

    levelClear() {
      this.levelTime = this.timer;
      this.levelSteps = this.steps;
      this.totalTime += this.timer;
      this.totalSteps += this.steps;
      this.sound.levelClear();
      if (this.levelIndex + 1 >= LEVELS.length) {
        this.phase = PHASE_DONE;
        this.sound.win();
        this.saveBest();
      } else {
        this.phase = PHASE_LEVEL_CLEAR;
      }
    },

    saveBest() {
      try {
        const ms = Math.round(this.totalTime * 1000);
        const prev = Number.parseInt(window.localStorage.getItem('nuomici-maze-best-ms') ?? '', 10);
        if (!Number.isFinite(prev) || ms < prev) {
          window.localStorage.setItem('nuomici-maze-best-ms', String(ms));
          this.bestMs = ms;
        } else {
          this.bestMs = prev;
        }
      } catch {
        this.bestMs = null;
      }
    },

    readBest() {
      try {
        const prev = Number.parseInt(window.localStorage.getItem('nuomici-maze-best-ms') ?? '', 10);
        this.bestMs = Number.isFinite(prev) ? prev : null;
      } catch {
        this.bestMs = null;
      }
      return this.bestMs;
    },

    /** Click-to-walk: queue the shortest route to (tx, ty). */
    clickCell(tx, ty) {
      if (this.phase !== PHASE_PLAY) return;
      const path = bfsPath(this.maze, this.player.cx, this.player.cy, tx, ty);
      if (path.length < 2) return;
      this.autoPath = [];
      for (let i = 1; i < path.length; i += 1) {
        const dx = path[i].x - path[i - 1].x;
        const dy = path[i].y - path[i - 1].y;
        this.autoPath.push(dx === 1 ? 1 : dx === -1 ? 3 : dy === 1 ? 2 : 0);
      }
      this.sound.click();
    },

    /** Advance the run by dt seconds; `dir` is a freshly pressed direction. */
    update(dt, dir) {
      if (this.phase !== PHASE_PLAY) return;
      this.timer += dt;
      if (this.banner && this.timer > this.bannerUntil) this.banner = null;
      const arrived = this.player.update(dt);
      if (arrived) {
        // The glide landed; the next step (if any) starts on the next frame.
      }
      if (this.player.moving) return;
      if (this.autoPath.length > 0) {
        this.stepCell(this.autoPath.shift());
        return;
      }
      if (dir !== null && dir !== undefined) this.stepCell(dir);
    },
  };
  world.resetLevel(0);
  world.readBest();
  return world;
}
