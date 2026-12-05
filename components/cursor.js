// Jetstream: a faint double contrail that comes from the jet cursor's tail and follows the mouse,
// fading within about half a second. The cursor itself is a normal image (cursor.css) that always points
// up and to the left, so the trail streams straight out of the tail when moving that way; in other
// directions it follows the path the tail took, partly under the plane.
// Over clickable things (where the pointing hand shows) no new trail is drawn and what's there fades out.
// Only with a mouse or trackpad, and not when the device asks for reduced motion.
(function () {
  if (!window.matchMedia) return;
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var HAND = 'a, button, summary, label, select, [role="button"], input, textarea, iframe, .stamp-trigger';
  var TAIL_X = 18, TAIL_Y = 18;    // the jet's tail, measured from its nose (the click point) in assets/cursor/jet.svg

  var LIFE = 600;                  // ms a bit of trail stays visible
  var GAP = 2.4;                   // half the distance between the two contrails
  var WIDTH = 1.4;
  var MAX_ALPHA = 0.3;
  var STEP = 3;                    // minimum px between trail points (evens out the line)

  var canvas = document.createElement("canvas");
  canvas.className = "jetstream";
  canvas.setAttribute("aria-hidden", "true");
  var ctx = canvas.getContext("2d");
  var dpr = 1, pts = [], running = false;

  function size() {
    dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
  }

  function emit(x, y, t) {
    var tx = x + TAIL_X, ty = y + TAIL_Y;
    var last = pts[pts.length - 1];
    if (last && Math.hypot(last.x - tx, last.y - ty) < STEP) return;
    pts.push({ x: tx, y: ty, t: t });
  }

  function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }

  // two smooth lines either side of the path, each drawn as gentle curves through the midpoints,
  // fading with age. Butt ends so the pieces don't overlap into darker beads.
  function frame(now) {
    while (pts.length && now - pts[0].t > LIFE) pts.shift();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    var n = pts.length;
    if (n > 2) {
      ctx.lineWidth = WIDTH;
      ctx.lineCap = "butt";
      for (var side = -1; side <= 1; side += 2) {
        var off = [];
        for (var i = 0; i < n; i++) {
          var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
          var dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
          off.push({ x: pts[i].x - dy / len * GAP * side, y: pts[i].y + dx / len * GAP * side });
        }
        for (var j = 1; j < n - 1; j++) {
          var p0 = j === 1 ? off[0] : mid(off[j - 1], off[j]);
          var p2 = j === n - 2 ? off[n - 1] : mid(off[j], off[j + 1]);
          var fade = 1 - (now - pts[j].t) / LIFE;
          ctx.strokeStyle = "rgba(47, 47, 133, " + (MAX_ALPHA * fade * fade).toFixed(3) + ")";
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.quadraticCurveTo(off[j].x, off[j].y, p2.x, p2.y);
          ctx.stroke();
        }
      }
    }
    if (pts.length) requestAnimationFrame(frame);
    else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  function onMove(e) {
    if (e.pointerType && e.pointerType !== "mouse") return;
    if (e.target && e.target.closest && e.target.closest(HAND)) return;  // the hand is showing: let the trail fade
    var list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    if (!list.length) list = [e];
    var now = performance.now();
    for (var i = 0; i < list.length; i++) emit(list[i].clientX, list[i].clientY, now);
    if (pts.length && !running) { running = true; requestAnimationFrame(frame); }
  }

  function start() {
    size();
    document.body.appendChild(canvas);
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", onMove, { passive: true });
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
