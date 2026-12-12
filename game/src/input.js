// Nuomici Maze — keyboard and mouse input. Arrow keys / WASD queue a step,
// Enter confirms, P pauses, R restarts, M mutes, and a click on the maze asks
// the world to walk there. One job: turn keys and clicks into intents.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_MUTE = 'mute';

const KEY_DIRS = {
  ArrowUp: 0,
  KeyW: 0,
  ArrowRight: 1,
  KeyD: 1,
  ArrowDown: 2,
  KeyS: 2,
  ArrowLeft: 3,
  KeyA: 3,
};

export function createInput(canvas) {
  const dirQueue = [];
  const actionQueue = [];
  let onCell = null;
  window.addEventListener('keydown', (event) => {
    if (event.repeat && KEY_DIRS[event.code] === undefined) return;
    const dir = KEY_DIRS[event.code];
    if (dir !== undefined) {
      event.preventDefault();
      if (!event.repeat) dirQueue.push(dir);
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      actionQueue.push(ACTION_CONFIRM);
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actionQueue.push(ACTION_PAUSE);
    } else if (event.code === 'KeyR') {
      actionQueue.push(ACTION_RESTART);
    } else if (event.code === 'KeyM') {
      actionQueue.push(ACTION_MUTE);
    }
  });
  canvas.addEventListener('click', (event) => {
    if (!onCell) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    onCell(x, y);
  });
  return {
    /** Next queued step direction, or null. */
    consumeDir() {
      return dirQueue.length > 0 ? dirQueue.shift() : null;
    },
    /** Next queued action (confirm / pause / restart / mute), or null. */
    consumeAction() {
      return actionQueue.length > 0 ? actionQueue.shift() : null;
    },
    /** The game sets this to receive maze clicks in canvas pixels. */
    set onCellClick(fn) {
      onCell = fn;
    },
  };
}
