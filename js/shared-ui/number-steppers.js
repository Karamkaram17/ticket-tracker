// ============================================================
// NUMBER STEPPERS
// Number boxes with − / + buttons and the ↑ / ↓ keys, moving by a
// fixed step and always landing on round numbers.
//
// (The browser's own arrows count from the box's minimum, so an empty
//  box went 0.01 → 1.01. These go 0.1 → 0.2 → 0.3 …)
//
// In the HTML:
//   <input id="lfMd" data-step="0.1" data-lowest="0.1" …>
//   <button data-step-for="lfMd" data-direction="-1">−</button>
//   <button data-step-for="lfMd" data-direction="1">+</button>
// ============================================================

// The next round number up (direction 1) or down (direction -1).
// Examples with step 0.1:  empty ↑ → 0.1,  0.25 ↑ → 0.3,  0.25 ↓ → 0.2
function nextRoundNumber(value, step, direction, lowest) {
  const stepsNow = toNumber(value) / step;
  const tiny = 0.000001; // ignore rounding noise like 0.30000000004
  const nextStep = direction > 0 ? Math.floor(stepsNow + tiny) + 1 : Math.ceil(stepsNow - tiny) - 1;
  return Math.max(lowest, round2(nextStep * step));
}

function stepNumberBox(box, direction) {
  const step = toNumber(box.dataset.step);
  const lowest = toNumber(box.dataset.lowest);
  box.value = nextRoundNumber(box.value, step, direction, lowest);
  box.dispatchEvent(new Event("input", { bubbles: true })); // so hints update
}

// ---------- Connect every stepper box and its buttons ----------
document.querySelectorAll("input[data-step]").forEach((box) => {
  box.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    stepNumberBox(box, event.key === "ArrowUp" ? 1 : -1);
  });
});

document.querySelectorAll("[data-step-for]").forEach((button) => {
  button.addEventListener("click", () => {
    const box = byId(button.dataset.stepFor);
    stepNumberBox(box, Number(button.dataset.direction));
    box.focus();
  });
});
