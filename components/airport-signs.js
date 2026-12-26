/* Airport signs: pausing the mouse on a black gate panel makes the whole sign swing once, then settle.
   Passing over the panel does nothing, and moving on to the text settles the sign at once,
   so nothing moves while people read. It can swing again after the mouse leaves the sign.
   Mouse and trackpad only; nothing happens with reduced motion. */
(function () {
  if (!window.CSS || !CSS.registerProperty) return; /* older browsers: the sign stays still */
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  document.querySelectorAll(".sign").forEach(function (sign) {
    var gate = sign.querySelector(".sign-gate");
    var timer, settleTimer, done = false;
    function reset() {
      sign.classList.remove("is-swaying", "is-settling");
      sign.style.removeProperty("--sway");
    }
    gate.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse" || reduced.matches || done) return;
      timer = setTimeout(function () {
        done = true;
        clearTimeout(settleTimer);
        reset();
        sign.classList.add("is-swaying");
      }, 120);
    });
    gate.addEventListener("pointerleave", function (e) {
      clearTimeout(timer);
      if (!sign.classList.contains("is-swaying") || !sign.contains(e.relatedTarget)) return;
      /* ease back from wherever the swing is */
      sign.style.setProperty("--sway", getComputedStyle(sign).getPropertyValue("--sway"));
      sign.classList.remove("is-swaying");
      sign.offsetWidth;
      sign.classList.add("is-settling");
      sign.style.setProperty("--sway", 0);
      settleTimer = setTimeout(reset, 300);
    });
    sign.addEventListener("pointerleave", function () { done = false; });
    sign.addEventListener("animationend", function (e) {
      if (e.animationName === "sign-sway") reset();
    });
  });
})();
