// Input: keyboard thrust keys, mouse clicks on the canvas (converted to
// world coordinates by the caller), and single-press edge detection for
// action keys so one press is one scan, one landing, one relight.

export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    anyKey: false,
    click: null, // {x, y} in canvas pixels, consumed by the game loop
    pressed: {}, // edge-triggered keys, consumed by the game loop
  };

  const keyMap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };

  window.addEventListener('keydown', (e) => {
    if (keyMap[e.code]) {
      input[keyMap[e.code]] = true;
      input.anyKey = true;
      e.preventDefault();
    }
    if (!e.repeat) input.pressed[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    if (keyMap[e.code]) input[keyMap[e.code]] = false;
    input.anyKey = input.up || input.down || input.left || input.right;
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.click = {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  });
  return input;
}

/** Take and clear this frame's edge-triggered presses and click. */
export function consumeFrame(input) {
  const pressed = input.pressed;
  const click = input.click;
  input.pressed = {};
  input.click = null;
  return { pressed, click };
}
