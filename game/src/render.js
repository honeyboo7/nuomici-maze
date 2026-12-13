// Nuomici Maze — the renderer. Paints the maze, the fog, the pink mochi
// player, the glowing exit, the HUD and the side panel (minimap, counts,
// mascot) onto one 1280x720 canvas, plus the title / level-clear / result
// overlays. One job: everything the player sees.
import { VIEW_WIDTH, VIEW_HEIGHT, PALETTE } from './config.js';
import { DIRS, cellIndex } from './maze.js';
import { drawMinimap } from './minimap.js';
import { formatTime, PHASE_TITLE, PHASE_PLAY, PHASE_PAUSED, PHASE_LEVEL_CLEAR, PHASE_DONE } from './world.js';

const MAZE_X0 = 20;
const MAZE_X1 = 880;
const MAZE_Y0 = 172;
const MAZE_Y1 = 704;
const PANEL_X = 904;
const PANEL_W = 1280 - PANEL_X - 20;

/** Maze geometry for the current level: cell size and top-left origin. */
export function mazeGeometry(maze) {
  const cell = Math.floor(Math.min((MAZE_X1 - MAZE_X0) / maze.cols, (MAZE_Y1 - MAZE_Y0) / maze.rows));
  const w = cell * maze.cols;
  const h = cell * maze.rows;
  const ox = MAZE_X0 + Math.floor((MAZE_X1 - MAZE_X0 - w) / 2);
  const oy = MAZE_Y0 + Math.floor((MAZE_Y1 - MAZE_Y0 - h) / 2);
  return { cell, ox, oy, w, h };
}

/** Five-point star path centred on (cx, cy) with outer radius r. */
function starPath(ctx, cx, cy, r) {
  const inner = r * 0.45;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/** The pink mochi mascot: a soft round body, ears, eyes and blush. */
function drawMochi(ctx, cx, cy, r, bounce) {
  const y = cy + bounce;
  ctx.save();
  // Ears.
  ctx.fillStyle = PALETTE.mochiDark;
  ctx.beginPath();
  ctx.arc(cx - r * 0.55, y - r * 0.72, r * 0.34, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.55, y - r * 0.72, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.mochi;
  ctx.beginPath();
  ctx.arc(cx - r * 0.55, y - r * 0.72, r * 0.22, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.55, y - r * 0.72, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = PALETTE.mochi;
  ctx.beginPath();
  ctx.arc(cx, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.mochiDark;
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  ctx.stroke();
  // Eyes.
  ctx.fillStyle = '#3a2b3f';
  ctx.beginPath();
  ctx.arc(cx - r * 0.34, y - r * 0.08, r * 0.11, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.34, y - r * 0.08, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, y - r * 0.13, r * 0.04, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.38, y - r * 0.13, r * 0.04, 0, Math.PI * 2);
  ctx.fill();
  // Smile and blush.
  ctx.strokeStyle = '#3a2b3f';
  ctx.lineWidth = Math.max(1.2, r * 0.06);
  ctx.beginPath();
  ctx.arc(cx, y + r * 0.12, r * 0.28, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.fillStyle = 'rgba(242, 109, 150, 0.55)';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.58, y + r * 0.22, r * 0.2, r * 0.12, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + r * 0.58, y + r * 0.22, r * 0.2, r * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  // Fixed background sparkles, seeded by index so they never flicker.
  const sparkles = [];
  for (let i = 0; i < 70; i += 1) {
    const s = Math.sin(i * 127.1) * 43758.5453;
    const frac = s - Math.floor(s);
    const s2 = Math.sin(i * 311.7) * 12543.21;
    const frac2 = s2 - Math.floor(s2);
    sparkles.push({ x: frac * VIEW_WIDTH, y: frac2 * VIEW_HEIGHT, r: 0.6 + frac * 1.4, a: 0.15 + frac2 * 0.35 });
  }

  function drawBackground(now) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    g.addColorStop(0, PALETTE.bgTop);
    g.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.save();
    for (const s of sparkles) {
      ctx.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(now / 900 + s.x));
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHud(world) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(0, 0, VIEW_WIDTH, 64);
    ctx.textBaseline = 'middle';
    // Left: the name and the level.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.cream;
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText('🍡 NUOMICI MAZE', 24, 33);
    // Subtitle under the main title: the starfog identity, small enough not
    // to crowd the level label or the star count.
    ctx.fillStyle = 'rgba(255, 158, 187, 0.95)';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText("MOCHI'S STARFOG MAZE · A LITTLE GUIDE THROUGH THE MIST", 24, 53);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(`LEVEL ${world.levelIndex + 1}/3 · ${world.level().name}`, 252, 34);
    // Centre, biggest: the stars — the one goal that opens the exit. The
    // count pops briefly right after a star is picked up.
    const got = world.stars ? world.stars.collected() : 0;
    const total = world.stars ? world.stars.total() : 3;
    const pop = world.timer - world.lastStarAt < 0.45 ? 1 + 0.35 * (1 - (world.timer - world.lastStarAt) / 0.45) : 1;
    ctx.textAlign = 'center';
    ctx.font = `800 ${Math.round(34 * pop)}px system-ui, sans-serif`;
    let starText = '';
    for (let i = 0; i < total; i += 1) starText += i < got ? '★' : '☆';
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(starText, 640, 30);
    ctx.fillStyle = world.exitUnlocked ? PALETTE.gold : PALETTE.muted;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(world.exitUnlocked ? 'EXIT OPEN — GO!' : '3 STARS OPEN THE EXIT', 640, 54);
    // Right, small and secondary: the run's clock and step count.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px ui-monospace, monospace';
    ctx.fillText(formatTime(world.timer), 1256, 26);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(`${world.steps} STEPS`, 1256, 50);
    ctx.restore();
  }

  function drawMaze(world, now) {
    const { maze, fog, player, stars } = world;
    const { cell, ox, oy } = mazeGeometry(maze);
    const theme = world.level().theme;
    ctx.save();
    // Floors in this level's colours: lit cells bright, explored-but-far
    // cells dim, unseen cells dark.
    for (let y = 0; y < maze.rows; y += 1) {
      for (let x = 0; x < maze.cols; x += 1) {
        const lit = fog.isLit(x, y, player.cx, player.cy);
        const seen = fog.isVisited(x, y);
        ctx.fillStyle = lit ? theme.floorLit : seen ? theme.floorSeen : PALETTE.floorDark;
        ctx.fillRect(ox + x * cell + 1, oy + y * cell + 1, cell - 2, cell - 2);
      }
    }
    // Pink footprints where the mochi has walked, graded by age so the
    // trail reads as a route, not a carpet of dots: the last few steps
    // stay fairly clear (0.42), older prints fade to a faint 0.15
    // outline of where it came from, and every print is ~30% smaller
    // than in v3 (radius cell*0.11). The trail still lasts the whole
    // level; it is drawn under stars, exit, walls and the player, so it
    // can never cover them.
    for (const fp of world.footprints) {
      const age = world.timer - fp.at;
      if (age < 0) continue;
      const alpha = age <= 3 ? 0.42 : age >= 12 ? 0.15 : 0.42 - (age - 3) * (0.27 / 9);
      if (!fog.isVisited(fp.x, fp.y)) continue;
      ctx.fillStyle = `rgba(242, 109, 150, ${alpha})`;
      ctx.beginPath();
      ctx.arc(ox + (fp.x + 0.5) * cell, oy + (fp.y + 0.5) * cell, cell * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
    // Star-pickup bursts: a short flash and sparks where a star was taken.
    for (const b of world.bursts) {
      const age = world.timer - b.at;
      if (age < 0 || age > 0.7) continue;
      const p = age / 0.7;
      const cx = ox + (b.x + 0.5) * cell;
      const cy = oy + (b.y + 0.5) * cell;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * (0.5 + p * 0.9), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      starPath(ctx, cx, cy, cell * 0.45 * (1 - p * 0.4));
      ctx.fill();
      ctx.restore();
    }
    // Exit-passage gap: the wall that came down glows pink.
    if (world.exitPassageOpen && world.exitPassage) {
      const s = world.exitPassage;
      const d = DIRS[s.dir];
      const gx = ox + (s.x + (d.dx > 0 ? 1 : 0)) * cell;
      const gy = oy + (s.y + (d.dy > 0 ? 1 : 0)) * cell;
      const pulse = 0.5 + 0.5 * Math.sin(now / 240);
      ctx.strokeStyle = `rgba(255, 158, 187, ${0.55 + 0.45 * pulse})`;
      ctx.lineWidth = Math.max(3, cell * 0.16);
      ctx.lineCap = 'round';
      ctx.shadowColor = '#ff9ebb';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      if (d.dx !== 0) {
        ctx.moveTo(gx, gy + cell * 0.12);
        ctx.lineTo(gx, gy + cell * 0.88);
      } else {
        ctx.moveTo(gx + cell * 0.12, gy);
        ctx.lineTo(gx + cell * 0.88, gy);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    // Stars.
    for (const star of stars.list) {
      if (star.taken) continue;
      if (!fog.isVisited(star.x, star.y)) continue;
      const cx = ox + (star.x + 0.5) * cell;
      const cy = oy + (star.y + 0.5) * cell;
      const bob = Math.sin(now / 300 + star.x) * cell * 0.05;
      ctx.save();
      ctx.shadowColor = PALETTE.gold;
      ctx.shadowBlur = 12;
      ctx.fillStyle = PALETTE.gold;
      starPath(ctx, cx, cy + bob, cell * 0.34);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff3b0';
      starPath(ctx, cx, cy + bob, cell * 0.18);
      ctx.fill();
      ctx.restore();
    }
    // The exit: locked it is dark, dim and padlocked — only a faint outline;
    // open it blazes gold with a bouncing arrow pointing the way in.
    // The door stays hidden by the fog until its cell is explored; the
    // minimap still marks it gold, so the player can always find it.
    if (fog.isVisited(maze.exit.x, maze.exit.y)) {
      const ex = maze.exit;
      const cx = ox + (ex.x + 0.5) * cell;
      const cy = oy + (ex.y + 0.5) * cell;
      const open = world.exitUnlocked;
      const w = cell * 0.62;
      const h = cell * 0.78;
      if (open) {
        const glow = 0.75 + 0.25 * Math.sin(now / 220);
        ctx.save();
        ctx.shadowColor = theme.exitGlow;
        ctx.shadowBlur = 30;
        ctx.fillStyle = theme.exitGlow;
        ctx.globalAlpha = glow;
        ctx.beginPath();
        ctx.roundRect(cx - w / 2, cy - h / 2, w, h, [w / 2, w / 2, 3, 3]);
        ctx.fill();
        ctx.restore();
        // Bouncing gold arrow above the open door.
        const ay = cy - h * 0.72 + Math.sin(now / 200) * cell * 0.1;
        ctx.save();
        ctx.fillStyle = theme.exitGlow;
        ctx.shadowColor = theme.exitGlow;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(cx, ay + cell * 0.22);
        ctx.lineTo(cx - cell * 0.2, ay - cell * 0.08);
        ctx.lineTo(cx - cell * 0.08, ay - cell * 0.08);
        ctx.lineTo(cx - cell * 0.08, ay - cell * 0.26);
        ctx.lineTo(cx + cell * 0.08, ay - cell * 0.26);
        ctx.lineTo(cx + cell * 0.08, ay - cell * 0.08);
        ctx.lineTo(cx + cell * 0.2, ay - cell * 0.08);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        if (world.levelIndex === 2) {
          // Midnight finale: a ring of rays around the open exit.
          ctx.save();
          ctx.strokeStyle = theme.exitGlow;
          ctx.globalAlpha = 0.5 + 0.3 * Math.sin(now / 300);
          ctx.lineWidth = Math.max(2, cell * 0.06);
          ctx.beginPath();
          ctx.arc(cx, cy, cell * 0.85, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.fillStyle = '#7a4d00';
        ctx.beginPath();
        ctx.arc(cx, cy + h * 0.08, cell * 0.07, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx - cell * 0.03, cy + h * 0.08, cell * 0.06, cell * 0.16);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = '#6b6480';
        ctx.lineWidth = Math.max(2, cell * 0.07);
        ctx.beginPath();
        ctx.roundRect(cx - w / 2, cy - h / 2, w, h, [w / 2, w / 2, 3, 3]);
        ctx.stroke();
        ctx.fillStyle = '#2e2a44';
        ctx.beginPath();
        ctx.roundRect(cx - w / 2, cy - h / 2, w, h, [w / 2, w / 2, 3, 3]);
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = '#9a94b5';
        ctx.lineWidth = Math.max(2, cell * 0.07);
        ctx.beginPath();
        ctx.arc(cx, cy - h * 0.12, cell * 0.13, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = '#9a94b5';
        ctx.beginPath();
        ctx.roundRect(cx - cell * 0.13, cy - h * 0.14, cell * 0.26, cell * 0.3, 2);
        ctx.fill();
        ctx.fillStyle = '#ffe9a8';
        ctx.font = `700 ${Math.max(11, cell * 0.32)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('3★', cx, cy - h * 0.62);
        ctx.restore();
      }
    }
    // Walls in this level's colour, but only where the player has been: the
    // fog hides the rest.
    ctx.save();
    ctx.strokeStyle = theme.wall;
    ctx.lineWidth = Math.max(2, cell * 0.1);
    ctx.lineCap = 'square';
    for (let y = 0; y < maze.rows; y += 1) {
      for (let x = 0; x < maze.cols; x += 1) {
        if (!fog.isVisited(x, y)) continue;
        const px = ox + x * cell;
        const py = oy + y * cell;
        const w = maze.walls[cellIndex(maze, x, y)];
        ctx.beginPath();
        if (w & 1) {
          ctx.moveTo(px, py);
          ctx.lineTo(px + cell, py);
        }
        if (w & 2) {
          ctx.moveTo(px + cell, py);
          ctx.lineTo(px + cell, py + cell);
        }
        if (w & 4) {
          ctx.moveTo(px, py + cell);
          ctx.lineTo(px + cell, py + cell);
        }
        if (w & 8) {
          ctx.moveTo(px, py);
          ctx.lineTo(px, py + cell);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
    // Mochi Glow: a soft pink radial halo around the mochi that breathes
    // and travels with it, so the guide — not the trail — is the visual
    // centre. Pure light: it changes no fog rule and reveals no map info.
    // Then a tiny gold direction arrow: it points from the player toward
    // the nearest untaken star (or the exit once all 3 are in), one
    // quiet hint of where to go next, never a screen full of arrows.
    {
      const px = ox + (player.fx + 0.5) * cell;
      const py = oy + (player.fy + 0.5) * cell;
      const bounce = Math.sin(now / 180) * cell * 0.03;
      const glowR = cell * 1.15;
      const breathe = 0.32 + 0.08 * Math.sin(now / 300);
      const glow = ctx.createRadialGradient(px, py, cell * 0.2, px, py, glowR);
      glow.addColorStop(0, `rgba(255, 182, 205, ${breathe + 0.13})`);
      glow.addColorStop(0.6, `rgba(255, 158, 187, ${breathe * 0.55})`);
      glow.addColorStop(1, 'rgba(255, 158, 187, 0)');
      ctx.save();
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawMochi(ctx, px, py, cell * 0.36, bounce);
      // Direction arrow (only while playing, and only if there is a target).
      const target = stars.list.find((s) => !s.taken) || null;
      const tx = target ? target.x : maze.exit.x;
      const ty = target ? target.y : maze.exit.y;
      if ((tx !== player.cx || ty !== player.cy) && world.phase === PHASE_PLAY) {
        const ang = Math.atan2(ty - player.cy, tx - player.cx);
        const ax = px + Math.cos(ang) * cell * 0.78;
        const ay = py + Math.sin(ang) * cell * 0.78;
        const a = cell * 0.2;
        ctx.save();
        ctx.fillStyle = PALETTE.gold;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, cell * 0.05);
        ctx.shadowColor = PALETTE.gold;
        ctx.shadowBlur = 6;
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(a, 0);
        ctx.lineTo(-a * 0.7, -a * 0.7);
        ctx.lineTo(-a * 0.7, a * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawPanel(world) {
    const { maze, fog, player, stars } = world;
    ctx.save();
    ctx.fillStyle = '#2c2552';
    ctx.beginPath();
    ctx.roundRect(PANEL_X, 84, PANEL_W, 616, 16);
    ctx.fill();
    let y = 104;
    ctx.fillStyle = PALETTE.cream;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('MAP — FILLS AS YOU EXPLORE', PANEL_X + 18, y);
    y += 26;
    drawMinimap(ctx, PANEL_X + 18, y, PANEL_W - 36, 210, maze, fog, player, stars);
    y += 226;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`EXPLORED  ${fog.exploredPercent()}%`, PANEL_X + 18, y);
    y += 34;
    ctx.fillStyle = PALETTE.cream;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(`STARS  ${stars.collected()} / ${stars.total()}   ·   TOTAL ★ ${world.totalStars}/9`, PANEL_X + 18, y);
    y += 30;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(`STEPS THIS LEVEL  ${world.steps}`, PANEL_X + 18, y);
    y += 26;
    // After a level clears, its time already sits in totalTime: don't add the
    // level clock twice.
    const totalShown = world.phase === 'done' || world.phase === 'levelclear' ? world.totalTime : world.totalTime + world.timer;
    ctx.fillText(`TOTAL TIME  ${formatTime(totalShown)}`, PANEL_X + 18, y);
    y += 26;
    ctx.fillText(`EXIT  ${world.exitUnlocked ? 'OPEN — GO!' : 'LOCKED · NEED 3 ★'}`, PANEL_X + 18, y);
    // Mascot + hint at the bottom of the panel.
    const mx = PANEL_X + PANEL_W / 2;
    drawMochi(ctx, mx, y + 78, 44, Math.sin(performance.now() / 400) * 3);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD / arrows to walk · click a cell to go there', mx, y + 142);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('P pause · R restart · M sound', mx, y + 166);
    ctx.restore();
  }

  function drawBanner(world) {
    if (!world.banner) return;
    ctx.save();
    const cx = (MAZE_X0 + MAZE_X1) / 2;
    const w = 640;
    ctx.fillStyle = 'rgba(20, 16, 40, 0.82)';
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, 92, w, 74, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.pink;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText(world.banner.text, cx, 120);
    if (world.banner.sub) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText(world.banner.sub, cx, 148);
    }
    ctx.restore();
  }

  function overlayPanel(title, lines, hint) {
    ctx.save();
    ctx.fillStyle = 'rgba(16, 12, 32, 0.72)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    const w = 680;
    const h = 150 + lines.length * 44;
    const x = (VIEW_WIDTH - w) / 2;
    const y = (VIEW_HEIGHT - h) / 2;
    ctx.fillStyle = '#2c2350';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 20);
    ctx.fill();
    ctx.strokeStyle = PALETTE.pink;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.fillText(title, VIEW_WIDTH / 2, y + 56);
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.cream;
    lines.forEach((line, i) => ctx.fillText(line, VIEW_WIDTH / 2, y + 118 + i * 44));
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(hint, VIEW_WIDTH / 2, y + h - 34);
    ctx.restore();
  }

  function ratingStars(totalStars) {
    const n = totalStars >= 9 ? 3 : totalStars >= 6 ? 2 : 1;
    return '★'.repeat(n) + '☆'.repeat(3 - n);
  }

  return {
    draw(world, screen, bestMs) {
      const now = performance.now();
      drawBackground(now);
      drawHud(world);
      if (screen === PHASE_TITLE) {
        // Title shows the level-1 maze faintly behind the panel.
        drawMaze(world, now);
        drawPanel(world);
        overlayPanel(
          '🍡 NUOMICI MAZE',
          ["MOCHI'S STARFOG MAZE · A LITTLE GUIDE THROUGH THE MIST", '3 levels · 12×12 to 24×24 · find 3 ★ to open the glowing exit', 'Best clear: ' + (bestMs ? formatTime(bestMs / 1000) : '— not yet —')],
          'Press ENTER or click to start',
        );
        return;
      }
      drawMaze(world, now);
      drawPanel(world);
      drawBanner(world);
      if (screen === PHASE_PAUSED) {
        overlayPanel('PAUSED', ['Take a breath, little mochi.'], 'Press P to keep going');
      } else if (screen === PHASE_LEVEL_CLEAR) {
        overlayPanel(
          `LEVEL ${world.levelIndex + 1} CLEAR!  ★ ${world.stars.collected()}/3`,
          [`Time ${formatTime(world.levelTime)} · ${world.levelSteps} steps`, `Stars so far ★ ${world.totalStars}/9`],
          'Press ENTER — next maze',
        );
      } else if (screen === PHASE_DONE) {
        overlayPanel(
          '🏆 MIDNIGHT MAZE MASTER!',
          [
            `★ ${world.totalStars}/9 stars  ·  ${ratingStars(world.totalStars)}`,
            `Total time  ${formatTime(world.totalTime)}`,
            `Total steps  ${world.totalSteps}`,
            `Best clear: ${world.bestMs ? formatTime(world.bestMs / 1000) : formatTime(world.totalTime)}`,
          ],
          'Press R to play again',
        );
      }
    },
  };
}
