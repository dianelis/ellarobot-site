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
for (const item of document.querySelectorAll(".jewel, .ribbon")) {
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

// Keep the existing signup service's request format and source tag.
const endpoint = "https://script.google.com/macros/s/AKfycbyfdwbYHLM8qfSGp3HO0lx72WEPYbyt4m9-qlAHxDPMWfMu85XzRWAF2B2L9A9Csjl-/exec";
const updates = document.querySelector(".updates");
const email = updates.elements.email;
const submit = updates.querySelector("button");
const feedback = document.querySelector("#response");

email.addEventListener("input", () => {
  email.removeAttribute("aria-invalid");
  feedback.textContent = "";
});

updates.addEventListener("submit", async event => {
  event.preventDefault();
  if (submit.disabled || updates.elements.company.value) return;
  const address = email.value.trim();
  if (!email.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
    feedback.textContent = "Please enter a valid email address.";
    email.setAttribute("aria-invalid", "true");
    email.focus();
    return;
  }

  email.readOnly = true;
  submit.disabled = true;
  submit.textContent = "Joining…";
  feedback.textContent = "";
  const request = new AbortController();
  const timeout = setTimeout(() => request.abort(), 18000);
  try {
    const result = await fetch(endpoint, {
      method: "POST",
      body: JSON.stringify({ email: address, source: "ellarobot-footer", page: location.pathname }),
      signal: request.signal
    });
    if (!result.ok || (await result.json()).ok !== true) throw new Error("Signup unconfirmed");
    updates.reset();
    feedback.textContent = "You're on the list for updates.";
  } catch {
    const contact = document.createElement("a");
    contact.href = "mailto:diane@ellarobot.com?subject=Ella%20Robot%20updates";
    contact.textContent = "email us";
    feedback.replaceChildren("Couldn't confirm. Try again or ", contact, ".");
  } finally {
    clearTimeout(timeout);
    email.readOnly = false;
    submit.disabled = false;
    submit.textContent = "Get updates";
  }
});
updates.hidden = false;
