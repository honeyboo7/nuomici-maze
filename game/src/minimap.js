// Nuomici Maze — the minimap. A tiny copy of the maze that fills in as the
// player explores: explored cells light up, the rest stays dark. One job:
// draw the map that fills as you go.
export function drawMinimap(ctx, x, y, w, h, maze, fog, player, stars) {
  const cell = Math.min(w / maze.cols, h / maze.rows);
  const mw = cell * maze.cols;
  const mh = cell * maze.rows;
  const ox = x + (w - mw) / 2;
  const oy = y + (h - mh) / 2;
  ctx.save();
  ctx.fillStyle = '#20264a';
  ctx.fillRect(ox - 3, oy - 3, mw + 6, mh + 6);
  for (let cy = 0; cy < maze.rows; cy += 1) {
    for (let cx = 0; cx < maze.cols; cx += 1) {
      ctx.fillStyle = fog.isVisited(cx, cy) ? '#f7a8c4' : '#313a5e';
      ctx.fillRect(ox + cx * cell, oy + cy * cell, Math.max(1, cell - 0.6), Math.max(1, cell - 0.6));
    }
  }
  // The exit is always marked: gold, worth finding.
  ctx.fillStyle = '#ffd34d';
  ctx.fillRect(ox + maze.exit.x * cell - 1, oy + maze.exit.y * cell - 1, cell + 2, cell + 2);
  // Untaken stars show only once their cell has been explored.
  for (const star of stars.list) {
    if (star.taken || !fog.isVisited(star.x, star.y)) continue;
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(ox + (star.x + 0.5) * cell, oy + (star.y + 0.5) * cell, Math.max(1.5, cell * 0.32), 0, Math.PI * 2);
    ctx.fill();
  }
  // Direction marker on the minimap: an untaken star in still-dark fog
  // gets a small gold ring (not a filled star), so the map hints where
  // to head without revealing the maze around it. The exit is already
  // marked gold above, so star + exit together give the direction.
  for (const star of stars.list) {
    if (star.taken || fog.isVisited(star.x, star.y)) continue;
    const cx = ox + (star.x + 0.5) * cell;
    const cy = oy + (star.y + 0.5) * cell;
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1.8, cell * 0.34), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1, cell * 0.14), 0, Math.PI * 2);
    ctx.fill();
  }
  // The player: a white dot with a pink ring.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ox + (player.fx + 0.5) * cell, oy + (player.fy + 0.5) * cell, Math.max(2, cell * 0.42), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ff9ebb';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}
