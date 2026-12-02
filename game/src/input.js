// input.js — keyboard and mouse state, sampled once per frame by the world.
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 640, y: 300, down: false, rightDown: false };
  let dashQueued = false;
  let confirmQueued = false;

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') dashQueued = true;
      if (e.code === 'Enter' || e.code === 'Space') confirmQueued = true;
    }
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function toGameCoords(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
  }
  canvas.addEventListener('mousemove', toGameCoords);
  canvas.addEventListener('mousedown', (e) => {
    toGameCoords(e);
    if (e.button === 0) { mouse.down = true; confirmQueued = true; }
    if (e.button === 2) { mouse.rightDown = true; dashQueued = true; }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
    if (e.button === 2) mouse.rightDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    mouse,
    moveAxis() {
      let x = 0, y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      const len = Math.hypot(x, y);
      return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
    },
    takeDash() { const d = dashQueued; dashQueued = false; return d; },
    takeConfirm() { const c = confirmQueued; confirmQueued = false; return c; },
    // Test hooks: let scripted play-tests drive the same code paths.
    _press(code) { keys.add(code); if (code === 'Space') { dashQueued = true; confirmQueued = true; } },
    _release(code) { keys.delete(code); },
    _aim(x, y, down) { mouse.x = x; mouse.y = y; mouse.down = !!down; },
  };
}
