export function createRoomWalk(canvas, enabled, bounds = [-10.8, 10.8, -7.2, 10.5]) {
  canvas.tabIndex = 0;
  const keys = new Set();
  const position = { x: 0, z: 7, yaw: 0, pitch: 0 };
  let dragging = false;
  const blocked = () => !enabled() || !!document.querySelector("dialog[open]") ||
    !!document.activeElement?.closest("input, textarea, select, [contenteditable]");
  const keydown = (event) => {
    if (document.activeElement !== canvas || blocked() || !["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) return;
    event.preventDefault();
    keys.add(event.code);
  };
  const keyup = (event) => keys.delete(event.code);
  const clear = () => { keys.clear(); dragging = false; };
  const down = (event) => {
    if (!enabled() || document.querySelector("dialog[open]") || event.button !== 0) return;
    canvas.focus({ preventScroll: true });
    dragging = true;
    canvas.setPointerCapture(event.pointerId);
  };
  const move = (event) => {
    if (!dragging || blocked()) return;
    position.yaw -= event.movementX * 0.004;
    position.pitch = Math.max(-1.15, Math.min(1.15, position.pitch - event.movementY * 0.004));
  };
  const up = () => { dragging = false; };
  window.addEventListener("keydown", keydown);
  window.addEventListener("keyup", keyup);
  window.addEventListener("blur", clear);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  return {
    position,
    reset() { clear(); Object.assign(position, { x: 0, z: 7, yaw: 0, pitch: 0 }); },
    update(delta, obstacles = []) {
      if (blocked()) { keys.clear(); return null; }
      let forward = Number(keys.has("KeyW") || keys.has("ArrowUp")) - Number(keys.has("KeyS") || keys.has("ArrowDown"));
      let right = Number(keys.has("KeyD") || keys.has("ArrowRight")) - Number(keys.has("KeyA") || keys.has("ArrowLeft"));
      const length = Math.hypot(forward, right) || 1;
      forward /= length;
      right /= length;
      const step = Math.min(delta, 0.05) * 10;
      const dx = (right * Math.cos(position.yaw) - forward * Math.sin(position.yaw)) * step;
      const dz = (-forward * Math.cos(position.yaw) - right * Math.sin(position.yaw)) * step;
      const clearAt = (x, z) => !obstacles.some(([left, rightEdge, back, front]) =>
        x > left - 0.3 && x < rightEdge + 0.3 && z > back - 0.3 && z < front + 0.3);
      const x = Math.max(bounds[0], Math.min(bounds[1], position.x + dx));
      if (clearAt(x, position.z)) position.x = x;
      const z = Math.max(bounds[2], Math.min(bounds[3], position.z + dz));
      if (clearAt(position.x, z)) position.z = z;
      return position;
    },
    dispose() {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", clear);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    },
  };
}
