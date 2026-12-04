export function enablePanelDrag(panel, handle) {
  let drag = null;
  handle.style.touchAction = "none";
  handle.style.cursor = "grab";
  handle.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || event.target.closest("button, a, input")) return;
    const bounds = panel.getBoundingClientRect();
    drag = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    handle.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  handle.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const left = Math.max(0, Math.min(innerWidth - panel.offsetWidth, event.clientX - drag.x));
    const top = Math.max(0, Math.min(innerHeight - panel.offsetHeight, event.clientY - drag.y));
    panel.style.setProperty("left", left + "px", "important");
    panel.style.setProperty("top", top + "px", "important");
    panel.style.setProperty("bottom", "auto", "important");
  });
  const finish = () => { drag = null; };
  handle.addEventListener("pointerup", finish);
  handle.addEventListener("pointercancel", finish);
}
