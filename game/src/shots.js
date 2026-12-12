// Nuomici Maze — the screenshot scenes behind ?shot=start|play|stars|end.
// Each one plays the real rules forward from a fresh world, steered by a
// shortest-path autopilot (walk to the next star, then to the exit), so the
// frame is what a real game looks like and the same seed always gives the
// same frame. One job: stage the four screenshots.
import { STEP_SECONDS } from './config.js';
import { bfsPath, DIRS } from './maze.js';
import { PHASE_DONE, PHASE_LEVEL_CLEAR, PHASE_PLAY } from './world.js';

/** Walk the player along the shortest route to (tx, ty), one real step at a
 *  time. `maxSteps` caps the walk; `stopBefore` leaves that many cells of the
 *  route unwalked (so the stars shot can stop one cell short of the star). */
function driveTo(world, tx, ty, maxSteps = 400, stopBefore = 0) {
  let walked = 0;
  while (walked < maxSteps) {
    if (world.phase !== PHASE_PLAY) return walked;
    const path = bfsPath(world.maze, world.player.cx, world.player.cy, tx, ty);
    if (path.length <= 1 + stopBefore) return walked;
    const next = path[1];
    const dx = next.x - world.player.cx;
    const dy = next.y - world.player.cy;
    const dir = dx === 1 ? 1 : dx === -1 ? 3 : dy === 1 ? 2 : 0;
    world.stepCell(dir);
    // Finish the glide at once: staging is instant, the rules are the same.
    world.player.update(10);
    world.timer += STEP_SECONDS;
    walked += 1;
  }
  return walked;
}

/** Drive to every remaining star of the current level, then to the exit. */
function clearLevel(world) {
  for (const star of world.stars.list) {
    if (star.taken) continue;
    driveTo(world, star.x, star.y);
    if (world.phase !== PHASE_PLAY) return;
  }
  driveTo(world, world.maze.exit.x, world.maze.exit.y);
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: level 1, mid-walk to the first star, exit locked but glowing dim.
 * play: level 2, one star in, map half filled. stars: two stars in, standing
 * next to the third. end: all three levels cleared, the victory screen.
 */
export function stageShot(name, world) {
  world.startGame();
  if (name === 'play') {
    world.nextLevel();
    const first = world.stars.list[0];
    driveTo(world, first.x, first.y);
    const second = world.stars.list.find((s) => !s.taken);
    if (second) {
      // Walk toward the second star until about half the map is explored.
      let guard = 0;
      while (world.fog.exploredPercent() < 45 && guard < 120 && world.phase === PHASE_PLAY) {
        driveTo(world, second.x, second.y, 1);
        guard += 1;
      }
    }
    world.setBanner('MAP FILLS AS YOU EXPLORE', 'every step lights the fog', 9999);
    return { screen: PHASE_PLAY, best: world.bestMs };
  }
  if (name === 'stars') {
    // Level 2 (Blossom) with seed 122 in shots.json: a real walk to the
    // first two stars lands at 64% explored, 2/3 stars, player one cell
    // short of the third star, exit visited but locked — a genuine
    // mid-exploration frame, no fog editing. (Level 1 is one long snake:
    // every seed lands at 86%+ after two stars, so it can never show a
    // 60-70% fog edge by walking alone.)
    world.nextLevel();
    const [first, second, third] = world.stars.list;
    driveTo(world, first.x, first.y);
    driveTo(world, second.x, second.y);
    driveTo(world, third.x, third.y, 400, 1);
    world.setBanner('ONE MORE STAR TO OPEN THE EXIT', 'collect the last star — then go!', 9999);
    return { screen: PHASE_PLAY, best: world.bestMs };
  }
  if (name === 'end') {
    while (world.phase !== PHASE_DONE) {
      clearLevel(world);
      if (world.phase === PHASE_LEVEL_CLEAR) world.nextLevel();
      else if (world.phase !== PHASE_DONE) break;
    }
    return { screen: PHASE_DONE, best: world.bestMs };
  }
  // start (default): walk a short way into level 1 toward the first star, so
  // the maze, the fog edge, the mochi and the locked golden exit are all in
  // frame — and most of the map is still dark.
  const first = world.stars.list[0];
  driveTo(world, first.x, first.y, 14);
  world.setBanner('FIND THE GLOWING EXIT', '3 stars open the golden door', 9999);
  return { screen: PHASE_PLAY, best: world.bestMs };
}
