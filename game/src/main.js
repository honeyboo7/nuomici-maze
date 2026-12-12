// Nuomici Maze — boot and the one loop: input is read every frame, the world
// advances in real time, and the renderer paints what is there. The game
// moves between five screens: title, play, paused, level clear and done.
//
// ?seed=N fixes the maze layout. ?shot=start|play|stars|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, PHASE_TITLE, PHASE_PLAY, PHASE_PAUSED, PHASE_LEVEL_CLEAR, PHASE_DONE } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, ACTION_MUTE, createInput } from './input.js';
import { createRenderer, mazeGeometry } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

window.__game = { world, seed };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best ?? readBest());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let last = performance.now();

  input.onCellClick = (px, py) => {
    world.sound.unlock();
    if (world.phase === PHASE_TITLE) {
      world.startGame();
      return;
    }
    if (world.phase === PHASE_LEVEL_CLEAR) {
      world.nextLevel();
      return;
    }
    if (world.phase === PHASE_DONE) {
      world.startGame();
      return;
    }
    if (world.phase !== PHASE_PLAY) return;
    const { cell, ox, oy } = mazeGeometry(world.maze);
    const cx = Math.floor((px - ox) / cell);
    const cy = Math.floor((py - oy) / cell);
    if (cx < 0 || cy < 0 || cx >= world.maze.cols || cy >= world.maze.rows) return;
    world.clickCell(cx, cy);
  };

  function frame(now) {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    let action;
    while ((action = input.consumeAction()) !== null) {
      if (action === ACTION_CONFIRM) {
        world.sound.unlock();
        if (world.phase === PHASE_TITLE) world.startGame();
        else if (world.phase === PHASE_LEVEL_CLEAR) world.nextLevel();
        else if (world.phase === PHASE_DONE) world.startGame();
      } else if (action === ACTION_PAUSE) {
        world.togglePause();
      } else if (action === ACTION_RESTART) {
        world.startGame();
      } else if (action === ACTION_MUTE) {
        world.sound.setMuted(!world.sound.isMuted());
      }
    }
    const dir = input.consumeDir();
    world.update(dt, dir);
    renderer.draw(world, world.phase, best);
    if (world.phase === PHASE_DONE) best = readBest();
    const label =
      world.phase === PHASE_TITLE
        ? 'Nuomici Maze: press Enter to start'
        : world.phase === PHASE_PLAY
          ? `Level ${world.levelIndex + 1} of 3, ${world.stars.collected()} of 3 stars, exit ${world.exitUnlocked ? 'open' : 'locked'}`
          : world.phase === PHASE_DONE
            ? 'Maze cleared'
            : world.phase;
    if (status.textContent !== label) status.textContent = label;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
