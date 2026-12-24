// Keyboard and mouse: WASD/arrows move, Shift runs, E interacts, F mounts
// or dismounts, M opens the atlas map, Tab the errand journal, P pauses,
// Esc closes overlays, the wheel zooms, and a click sets a route.

export function createInput(canvas, handlers) {
  const input = { keys: new Set(), mouseX: 0, mouseY: 0, mouseDown: false };

  const toLogical = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab', ' '].includes(key)) event.preventDefault();
    if (!event.repeat) handlers.onKey(key, event);
    input.keys.add(key);
    handlers.onFirstInput();
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('pointermove', (event) => {
    const point = toLogical(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.mouseDown = true;
    handlers.onFirstInput();
    handlers.onClick(point.x, point.y, event.button);
  });
  window.addEventListener('pointerup', () => { input.mouseDown = false; });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    handlers.onZoom(event.deltaY < 0 ? 1.12 : 0.89);
  }, { passive: false });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  input.axis = () => {
    // Screen-relative movement: W heads up-screen (north-west in iso).
    let sx = 0;
    let sy = 0;
    if (input.keys.has('w') || input.keys.has('arrowup')) sy -= 1;
    if (input.keys.has('s') || input.keys.has('arrowdown')) sy += 1;
    if (input.keys.has('a') || input.keys.has('arrowleft')) sx -= 1;
    if (input.keys.has('d') || input.keys.has('arrowright')) sx += 1;
    if (!sx && !sy) return null;
    // Convert screen direction to world direction for the iso projection.
    const wx = sx / 2 + sy;
    const wy = -sx / 2 + sy;
    const length = Math.hypot(wx, wy) || 1;
    return { x: wx / length, y: wy / length };
  };
  input.running = () => input.keys.has('shift');
  return input;
}
