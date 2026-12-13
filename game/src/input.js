// Keyboard and pointer input. SPACE / click is the one big fishing
// button: hold to charge and reel, release to cast and ease off.
// W/S (or arrows) set bait depth; J/B open panels; M mutes; P pauses.

export function attachInput(canvas, handlers) {
  const held = new Set();

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      handlers.onPress();
    } else if (['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(event.code)) {
      event.preventDefault();
      held.add(event.code);
    } else {
      handlers.onKey(event.code);
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') handlers.onRelease();
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
    handlers.onRelease();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const pos = toLogical(canvas, event);
    handlers.onPointerDown(pos.x, pos.y);
  });
  window.addEventListener('pointerup', () => handlers.onRelease());

  return {
    // -1 raises the bait toward the surface, +1 sinks it deeper.
    depthInput() {
      let value = 0;
      if (held.has('KeyW') || held.has('ArrowUp')) value -= 1;
      if (held.has('KeyS') || held.has('ArrowDown')) value += 1;
      return value;
    },
  };
}

function toLogical(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 720,
  };
}
