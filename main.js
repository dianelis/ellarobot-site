"use strict";

// Small glints in the same positions as the original sky.
const glints = [
  [6,25,27], [12,38,12], [17,52,42], [28,18,24], [30,37,15],
  [33,74,35], [39,24,38], [62,15,16], [66,27,50], [73,57,25],
  [89,18,32], [96,35,17], [88,56,35], [79,76,16], [6,80,40],
  [22,84,16], [92,86,21], [38,12,15], [69,47,12], [14,18,12],
  [18,76,14], [58,76,11], [10,55,16], [27,61,28], [74,34,12],
  [60,30,13], [82,22,12], [48,32,16], [93,71,17]
];
const sky = document.querySelector(".sparkles");
for (const [i, [x, y, size]] of glints.entries()) {
  const glint = document.createElement("i");
  glint.style.left = x + "%";
  glint.style.top = y + "%";
  glint.style.width = `clamp(6px, ${size / 12}vw, ${size}px)`;
  glint.style.animationDelay = -i * .77 + "s";
  sky.append(glint);
}

// Let the artwork spring back without moving the surrounding text.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
for (const item of document.querySelectorAll(".jewel, .brand img")) {
  item.classList.add("movable");
  item.addEventListener("pointerdown", event => {
    if (reduced.matches || !event.isPrimary || event.button !== 0) return;
    const {pointerId, clientX, clientY} = event;
    item.setPointerCapture(pointerId);
    const move = e => {
      if (e.pointerId !== pointerId) return;
      item.style.translate = `${e.clientX - clientX}px ${e.clientY - clientY}px`;
    };
    item.addEventListener("pointermove", move);
    item.addEventListener("lostpointercapture", () => {
      item.removeEventListener("pointermove", move);
      item.style.removeProperty("translate");
    }, {once: true});
  });
}
