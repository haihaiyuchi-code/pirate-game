// Keyboard and mouse: arrows/WASD steer and work the sails, Space or click fires the cannons,
// Enter starts, P pauses, M mutes, R restarts after the end. The loop reads a fresh control
// object every step; one-shot actions are taken once, with takeActions().
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;

const KEYS = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'fire',
};

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let mouse = { x: 0, y: 0, clicked: false };
  let mouseDown = false;

  function onKeyDown(event) {
    const name = KEYS[event.code];
    if (name) {
      held.add(name);
      if (name === 'fire') event.preventDefault();
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') queued |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') queued |= ACTION_PAUSE;
    if (event.code === 'KeyM') queued |= ACTION_MUTE;
    if (event.code === 'KeyR') queued |= ACTION_RESTART;
  }
  function onKeyUp(event) {
    const name = KEYS[event.code];
    if (name) held.delete(name);
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }
  function onMouseDown(event) {
    onMouseMove(event);
    mouseDown = true;
    mouse.clicked = true;
  }
  function onMouseUp() {
    mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    // Steering for this step: turn -1/0/1, sails -1/0/1, firing, and the mouse aim point.
    control() {
      const turn = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
      const sail = (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0);
      const fire = held.has('fire') || mouseDown;
      const aim = mouse.clicked || mouseDown ? { x: mouse.x, y: mouse.y } : null;
      mouse.clicked = false;
      return { turn, sail, fire, aim };
    },
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
  };
}
