// Passport intro: on the first homepage visit in a session, a closed passport settles in, opens like a book,
// turns sideways (like turning a real passport to read the photo page), and then the scene zooms in on the
// landscape photo page, like a camera, until it lands on the real passport.
// The head of the page decides whether to play it (adds .pp-intro to <html>).
// Clicking the booklet opens it right away; scrolling or pressing any key skips to the end.
(function () {
  var root = document.documentElement;
  if (!root.classList.contains("pp-intro")) return;
  var closed = document.querySelector(".pp-closed");
  var book = document.querySelector(".pp-book");
  var camera = document.querySelector(".pp-camera");
  if (!closed || !book || !camera) { root.classList.remove("pp-intro"); return; }

  var HOLD = 1300;   // closed passport stays still (includes the 0.6s arrival)
  var OPEN = 1100;   // cover opens like a book (matches the CSS transition)
  var BEAT = 200;    // a beat on the open spread
  var TURN = 850;    // open passport turns a quarter (matches the CSS transition)
  var PAUSE = 250;   // a beat on the landscape photo page before it grows
  var ZOOM = 1150;   // the scene zooms in until the photo page lands as the real passport

  var done = false, started = false, anims = [], timers = [];
  var skipEvents = ["keydown", "wheel", "touchmove"];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  function finish() {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    anims.forEach(function (a) { a.cancel(); });
    root.classList.remove("pp-intro", "pp-turned", "pp-opening", "pp-expanding");
    try { sessionStorage.setItem("pp-opened", "1"); } catch (e) {}
    skipEvents.forEach(function (type) { window.removeEventListener(type, finish); });
  }

  // Put an exact miniature of the real passport on the small photo page, so the zoom can start from
  // the very same picture it lands on (no swap, no fade). The copy is decorative: inert, no ids.
  function buildMiniature() {
    var real = book.querySelector(".passport");
    var page = closed.querySelector(".pp-mini-page");
    var sheet = closed.querySelector(".pp-mini-sheet");
    if (!real || !page || !sheet) return;
    var W = real.getBoundingClientRect().width;
    var k = sheet.offsetWidth / W;
    if (!W || !k) return;
    var copy = real.cloneNode(true);
    copy.classList.add("pp-mini-clone");
    copy.removeAttribute("aria-label");
    copy.setAttribute("inert", "");
    copy.querySelectorAll("[id]").forEach(function (el) { el.removeAttribute("id"); });
    copy.style.width = W + "px";
    copy.style.transform = "scale(" + k + ")";
    sheet.appendChild(copy);
    page.classList.add("has-clone");
    page.style.borderRadius = (14 * k) + "px";
  }

  function zoom() {
    if (done) return;
    var page = closed.querySelector(".pp-mini-page").getBoundingClientRect();
    var full = book.getBoundingClientRect();
    root.classList.add("pp-expanding");
    if (!book.animate) { finish(); return; }
    // The real passport starts exactly over its miniature on the photo page: same width, cropped to
    // its height, so nothing visibly changes when it takes over. Both layers then move by the same zoom,
    // so it reads as one camera move: the real page grows to full size, and the booklet grows by the
    // matching amount (its inside cover rides up and eases out of view). The crop opens as it lands.
    var s = page.width / full.width;
    var dx = page.left - full.left, dy = page.top - full.top;
    var cropBottom = Math.max(0, full.height - page.height / s);
    var timing = { duration: ZOOM, easing: "cubic-bezier(.65, 0, .25, 1)" };
    anims.push(book.animate([
      { transformOrigin: "0 0", transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")",
        clipPath: "inset(0px 0px " + cropBottom + "px 0px round 14px)" },
      { transformOrigin: "0 0", transform: "translate(0px,0px) scale(1)",
        clipPath: "inset(-24px -24px -24px -24px round 14px)" }
    ], timing));
    anims.push(camera.animate([
      { transformOrigin: "0 0", transform: "translate(0px,0px) scale(1)", opacity: 1 },
      { offset: 0.45, opacity: 1, easing: "ease-in-out" },
      { transformOrigin: "0 0", transform: "translate(" + (-dx / s) + "px," + (-dy / s) + "px) scale(" + (1 / s) + ")", opacity: 0 }
    ], timing));
    anims[0].onfinish = finish;
  }

  function open() {
    if (done || started) return;
    started = true;
    timers.forEach(clearTimeout);
    timers = [];
    root.classList.add("pp-opening");
    later(function () { root.classList.add("pp-turned"); }, OPEN + BEAT);
    later(zoom, OPEN + BEAT + TURN + PAUSE);
    later(finish, OPEN + BEAT + TURN + PAUSE + ZOOM + 1500); // safety net
  }

  // the browser put them back partway down the page (a reload): skip, they'd only see empty space
  if (window.scrollY > 120) { finish(); return; }

  buildMiniature();
  later(open, HOLD);
  closed.addEventListener("click", open);
  skipEvents.forEach(function (type) { window.addEventListener(type, finish, { passive: true }); });
})();
