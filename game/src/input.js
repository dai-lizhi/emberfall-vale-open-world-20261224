// input.js — keyboard + mouse, the two ways to cross the vale.
// WASD/arrows walk (or drive), Shift sprints, E interacts and gets in or
// out of the buggy, M opens the full map, Space swings the lantern (or
// honks), mouse click walks toward the pointer / swings, wheel zooms.

export const keys = new Set();
export const mouse = { x: 0, y: 0, down: false, clicked: false, wheel: 0 };
const pressedOnce = new Set();

export function initInput(canvas) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressedOnce.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  };
  canvas.addEventListener('mousemove', toCanvas);
  canvas.addEventListener('mousedown', (e) => { toCanvas(e); mouse.down = true; mouse.clicked = true; });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    mouse.wheel += Math.sign(e.deltaY);
  }, { passive: false });
}

// True once per physical press — for E, M, Space, R and friends.
export function tapped(key) {
  if (pressedOnce.has(key)) { pressedOnce.delete(key); return true; }
  return false;
}
export function clearTaps() { pressedOnce.clear(); mouse.clicked = false; mouse.wheel = 0; }

// Movement vector from keys, normalised; {x:0,y:0} when idle.
export function moveVector() {
  let x = 0, y = 0;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  if (keys.has('w') || keys.has('arrowup')) y -= 1;
  if (keys.has('s') || keys.has('arrowdown')) y += 1;
  const len = Math.hypot(x, y);
  return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}
export const sprinting = () => keys.has('shift');
