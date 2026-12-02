// arcade-input.js — keyboard (WASD + arrows) and mouse (aim + hold to fire)
// in one place. The game reads this state every frame; nothing else touches
// the DOM events. Prevents the page from scrolling on arrows/space.
export function createArcadeInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    firing: false,
    mouseX: 480,
    mouseY: 270,
    clicked: false,
    anyKeyPressed: false,
  };

  const KEYMAP = {
    KeyW: 'up',
    ArrowUp: 'up',
    KeyS: 'down',
    ArrowDown: 'down',
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
  };

  function onKeyDown(event) {
    const field = KEYMAP[event.code];
    if (field) {
      input[field] = true;
      event.preventDefault();
    }
    if (event.code === 'Space') event.preventDefault();
    input.anyKeyPressed = true;
  }

  function onKeyUp(event) {
    const field = KEYMAP[event.code];
    if (field) input[field] = false;
  }

  function aimFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.mouseX = (event.clientX - rect.left) * scaleX;
    input.mouseY = (event.clientY - rect.top) * scaleY;
  }

  function onMouseMove(event) {
    aimFromEvent(event);
  }

  function onMouseDown(event) {
    aimFromEvent(event);
    input.firing = true;
    input.clicked = true;
  }

  function onMouseUp() {
    input.firing = false;
  }

  function onBlur() {
    input.up = false;
    input.down = false;
    input.left = false;
    input.right = false;
    input.firing = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('blur', onBlur);

  // The game loop consumes a click once, so one press never double-fires.
  input.consumeClick = function consumeArcadeClick() {
    const was = input.clicked;
    input.clicked = false;
    return was;
  };

  input.consumeAnyKey = function consumeArcadeAnyKey() {
    const was = input.anyKeyPressed;
    input.anyKeyPressed = false;
    return was;
  };

  return input;
}
