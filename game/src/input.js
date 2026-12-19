// Baylight Rally — keyboard and mouse, translated into pilot intent.
// Held keys steer, taps flip switches, dragging banks like a stick.

export function createInput(canvas, handlers) {
  const keys = new Set();
  let dragBank = 0;
  let dragPitch = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!event.repeat) handlers.onTap(key);
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    handlers.onTap('pointer');
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    dragBank = Math.max(-1, Math.min(1, dragBank + (event.clientX - lastX) / 130));
    dragPitch = Math.max(-1, Math.min(1, dragPitch - (event.clientY - lastY) / 130));
    lastX = event.clientX;
    lastY = event.clientY;
  });
  const release = () => { dragging = false; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  return {
    read() {
      let bank = 0;
      let pitch = 0;
      if (keys.has('arrowleft') || keys.has('a')) bank -= 1;
      if (keys.has('arrowright') || keys.has('d')) bank += 1;
      if (keys.has('arrowup')) pitch += 1;    // pull back, nose up
      if (keys.has('arrowdown')) pitch -= 1;  // push forward, nose down
      if (!dragging) {
        dragBank *= 0.92;
        dragPitch *= 0.92;
      }
      return {
        bank: Math.max(-1, Math.min(1, bank + dragBank)),
        pitch: Math.max(-1, Math.min(1, pitch + dragPitch)),
        throttleUp: keys.has('w') || keys.has('shift'),
        throttleDown: keys.has('s') || keys.has('control'),
        brake: keys.has(' '),
      };
    },
    isDown(key) { return keys.has(key); },
  };
}
