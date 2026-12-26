const chat = document.querySelector(".div2");
const heading = document.querySelector(".chat-heading");
const form = document.querySelector(".chat-input-container");
const input = document.querySelector(".chat-input");
const messages = document.querySelector(".chat-messages");
const sendButton = document.querySelector(".chat-send");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const motionDuration = { flight: 850, layout: 850, button: 560, landing: 400 };
const feedbackAnimations = new Set();
let activeFlight = null;

function canAnimate() {
  return !reducedMotion.matches && typeof input.animate === "function";
}

function playFeedback(element, keyframes, options, cleanup = () => {}) {
  const animation = element.animate(keyframes, options);
  feedbackAnimations.add(animation);
  const finish = () => {
    feedbackAnimations.delete(animation);
    cleanup();
  };
  animation.finished.then(finish, finish);
  return animation;
}

function finishMotion() {
  activeFlight?.cancel();
  for (const animation of feedbackAnimations) animation.cancel();
  feedbackAnimations.clear();
}

function animateButton() {
  if (!canAnimate()) return;

  const restingTransform = sendButton.matches(":hover")
    ? "translateY(-2px)"
    : "translateY(0)";
  playFeedback(sendButton, [
    { transform: `${restingTransform} scale(1)`, offset: 0 },
    { transform: `${restingTransform} scale(0.88)`, offset: 0.3 },
    { transform: `${restingTransform} scale(1.09)`, offset: 0.65 },
    { transform: `${restingTransform} scale(0.99)`, offset: 0.85 },
    { transform: `${restingTransform} scale(1)`, offset: 1 },
  ], { duration: motionDuration.button, easing: "ease-in-out" });

  const ripple = document.createElement("span");
  ripple.className = "chat-send-ripple";
  ripple.setAttribute("aria-hidden", "true");
  sendButton.append(ripple);
  playFeedback(ripple, [
    { transform: "scale(0.75)", opacity: 0, offset: 0 },
    { transform: "scale(1)", opacity: 0.55, offset: 0.2 },
    { transform: "scale(2.2)", opacity: 0, offset: 1 },
  ], { duration: 900, easing: "ease-out" }, () => ripple.remove());
}

function animateLayout(source) {
  if (!canAnimate()) {
    heading.hidden = true;
    return;
  }

  playFeedback(heading, [
    { opacity: 1, transform: "translateY(0) scale(1)" },
    { opacity: 0, transform: "translateY(-18px) scale(0.98)" },
  ], { duration: 360, easing: "ease-out", fill: "forwards" }, () => {
    heading.hidden = true;
  });

  const target = form.getBoundingClientRect();
  playFeedback(form, [
    { transform: `translateY(${source.top - target.top}px)` },
    { transform: "translateY(0)" },
  ], { duration: motionDuration.layout, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
}

function flightKeyframes(source, target) {
  const width = Math.min(target.width, source.width * 0.86);
  const height = Math.min(target.height, 120);
  const lift = { x: source.left + (source.width - width) / 2, y: source.top - 28 };
  const glow = "0 16px 38px rgba(0, 0, 0, 0.3), 0 0 24px rgba(191, 220, 255, 0.18)";
  const roundedCard = "20px 20px 6px 20px";
  const frames = [
    {
      transform: `translate(${source.left}px, ${source.top}px) rotate(0deg)`,
      width: `${source.width}px`, height: `${source.height}px`,
      borderRadius: "28px", padding: "18px 20px", boxShadow: "0 0 0 transparent",
      offset: 0, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)",
    },
    {
      transform: `translate(${lift.x}px, ${lift.y}px) rotate(-2deg)`,
      width: `${width}px`, height: `${height}px`,
      borderRadius: roundedCard, padding: "14px 18px", boxShadow: glow,
      offset: 0.24, easing: "ease-in-out",
    },
    {
      transform: `translate(${lift.x}px, ${lift.y - 8}px) rotate(-1.5deg)`,
      width: `${width}px`, height: `${height}px`,
      borderRadius: roundedCard, padding: "14px 18px", boxShadow: glow,
      offset: 0.36,
    },
  ];

  // Sample a curved path, easing into and out of the flight without sharp turns.
  const controlX = Math.min(window.innerWidth - width - 12,
    Math.max(lift.x, target.left) + 56);
  const controlY = (lift.y + target.top) / 2 - 40;
  for (let step = 1; step <= 12; step++) {
    const progress = step / 12;
    const t = progress * progress * (3 - 2 * progress);
    const inverse = 1 - t;
    const x = inverse ** 2 * lift.x + 2 * inverse * t * controlX + t ** 2 * target.left;
    const y = inverse ** 2 * (lift.y - 8) + 2 * inverse * t * controlY + t ** 2 * (target.top - 4);
    frames.push({
      transform: `translate(${x}px, ${y}px) rotate(${-1.5 * inverse}deg)`,
      width: `${width + (target.width - width) * t}px`,
      height: `${height + (target.height - height) * t}px`,
      borderRadius: roundedCard, padding: "14px 18px", boxShadow: glow,
      offset: 0.36 + progress * 0.52,
    });
  }
  frames.push({
    transform: `translate(${target.left}px, ${target.top}px) rotate(0deg)`,
    width: `${target.width}px`, height: `${target.height}px`,
    borderRadius: roundedCard, padding: "14px 18px", boxShadow: "0 0 0 transparent",
    offset: 1,
  });
  return frames;
}

function animateMessage(message, source) {
  if (!canAnimate()) return;
  const target = message.getBoundingClientRect();
  if (!target.width || !target.height) return;

  const layer = document.createElement("div");
  layer.className = "chat-flight-layer";
  layer.setAttribute("aria-hidden", "true");
  layer.style.setProperty("--flight-duration", `${motionDuration.flight}ms`);
  const flight = message.cloneNode(true);
  flight.classList.add("chat-message-flight");
  const frames = flightKeyframes(source, target);
  const animations = [];

  // Two faint, empty cards leave a trail without duplicating message text.
  for (const delay of [100, 50]) {
    const trail = document.createElement("div");
    trail.className = "chat-message-flight chat-flight-trail";
    layer.append(trail);
    const animation = trail.animate(frames.map((frame) => ({
      ...frame,
      opacity: frame.offset < 0.24 || frame.offset > 0.84 ? 0 : 0.16,
    })), { duration: motionDuration.flight, delay, fill: "both", easing: "linear" });
    animation.finished.catch(() => {});
    animations.push(animation);
  }

  layer.append(flight);
  document.body.append(layer);
  message.classList.add("is-arriving");
  const animation = flight.animate(frames, {
    duration: motionDuration.flight, easing: "linear", fill: "forwards",
  });
  animations.push(animation);

  let settled = false;
  const cleanup = (landed) => {
    if (settled) return;
    settled = true;
    for (const effect of animations) effect.cancel();
    layer.remove();
    message.classList.remove("is-arriving");
    if (activeFlight === controller) activeFlight = null;
    if (landed && canAnimate()) {
      playFeedback(message, [
        { boxShadow: "0 0 0 1px rgba(191, 220, 255, 0.35), 0 0 20px rgba(191, 220, 255, 0.14)" },
        { boxShadow: "0 0 0 1px transparent, 0 0 0 transparent" },
      ], { duration: motionDuration.landing, easing: "ease-out" });
    }
  };
  const controller = {
    cancel: () => cleanup(false),
    viewport: {
      width: window.visualViewport?.width ?? window.innerWidth,
      height: window.visualViewport?.height ?? window.innerHeight,
      scale: window.visualViewport?.scale ?? 1,
    },
  };
  activeFlight = controller;
  animation.finished.then(() => cleanup(true), () => cleanup(false));
}

input.addEventListener("keydown", (event) => {
  // Let Shift+Enter add a line break and let input methods finish composing.
  if (event.key !== "Enter" || event.shiftKey || event.isComposing || event.keyCode === 229) return;

  event.preventDefault();
  if (!event.repeat) form.requestSubmit(sendButton);
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  const source = input.getBoundingClientRect();
  const formSource = form.getBoundingClientRect();
  finishMotion();
  const firstMessage = !chat.classList.contains("has-messages");
  if (firstMessage) {
    // Keep the welcome heading in place while the composer moves down.
    heading.style.top = `${heading.offsetTop}px`;
  }
  const message = document.createElement("p");
  message.className = "chat-message-user";
  message.textContent = text;
  messages.append(message);

  chat.classList.add("has-messages");
  input.value = "";
  input.focus({ preventScroll: true });
  messages.scrollTop = messages.scrollHeight;

  // Measure the destination before moving the composer out of its old position.
  animateMessage(message, source);
  if (firstMessage) animateLayout(formSource);
  animateButton();

  try {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: text }),
  });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);
} catch (error) {
  console.error("Nachricht konnte nicht gesendet werden:", error);
}
});

window.addEventListener("resize", finishMotion);
window.addEventListener("scroll", finishMotion, { passive: true });
messages.addEventListener("wheel", finishMotion, { passive: true });
messages.addEventListener("touchstart", finishMotion, { passive: true });
window.visualViewport?.addEventListener("resize", () => {
  if (!activeFlight) return;
  const viewport = window.visualViewport;
  const previous = activeFlight.viewport;
  // Scrollbars can briefly change the viewport while the composer moves.
  if (Math.abs(viewport.width - previous.width) > 24
      || Math.abs(viewport.height - previous.height) > 24
      || viewport.scale !== previous.scale) {
    finishMotion();
  }
});
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) finishMotion();
});

async function updateWorkerStatus() {
    const status = document.getElementById("worker-status");
    const text = document.getElementById("worker-status-text");

    try {
        const response = await fetch("/api/worker/status", {
            cache: "no-store"
        });
        if (!response.ok) throw new Error("Status nicht verfügbar");

        const data = await response.json();
        status.classList.toggle("online", data.online);
        status.classList.toggle("offline", !data.online);
        text.textContent = data.online ? "AI Online" : "AI Offline";
    } catch (error) {
        status.classList.remove("online", "offline");
        text.textContent = "Verbindung unterbrochen";
    }
}

updateWorkerStatus();
setInterval(updateWorkerStatus, 5000);
