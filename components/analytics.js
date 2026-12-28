// Light, cookie-free analytics (Umami). Umami's own script, loaded right after this one, counts page views.
// This file adds three things:
// 1. A private link so Ji-Sook's own visits don't count: open /?skip-me once in each browser (/?count-me undoes it).
// 2. Named clicks: stamps, case study cards, email and links to other sites.
// 3. A signal when someone leaves a page, so visits to a single page still show how long they lasted.
// Never send names, email addresses or anything someone types.
(function () {
  function note(text) {
    var box = document.createElement("p");
    box.className = "analytics-note";
    box.setAttribute("role", "status");
    document.body.appendChild(box);
    box.textContent = text;
    setTimeout(function () { box.remove(); }, 8000);
  }

  var params = new URLSearchParams(location.search);
  var skip = params.has("skip-me");
  if (skip || params.has("count-me")) {
    try {
      if (skip) localStorage.setItem("umami.disabled", "1");
      else localStorage.removeItem("umami.disabled");
      note(skip ? "Done. Visits from this browser won’t be counted." : "Visits from this browser will be counted again.");
    } catch (e) { note("This browser blocked the setting, so visits here will still be counted."); }
    history.replaceState(null, "", location.pathname + location.hash);
  }

  function send(name, details) {
    if (window.umami && window.umami.track) window.umami.track(name, details);
  }

  document.addEventListener("click", function (event) {
    var target = event.target.closest && event.target.closest("a, button");
    if (!target) return;
    var stamp = target.closest("[data-stamp]");
    if (target.matches(".stamp-trigger") && stamp) { send("Stamp opened", { stamp: stamp.dataset.stamp }); return; }
    if (target.matches(".bp-cta")) { send("Case study card", { page: target.pathname }); return; }
    if (target.hasAttribute("data-email") || target.protocol === "mailto:") { send("Email"); return; }
    if (target.host && target.host !== location.host) send("Outside link", { link: target.host + target.pathname });
  }, true);

  // time actually spent looking at the page; a tab in the background doesn't count
  var seconds = 0, since = document.hidden ? null : Date.now();
  function leave() {
    if (since === null) return;
    var spent = Math.round((Date.now() - since) / 1000);
    since = null;
    seconds += spent;
    if (spent >= 3) send("Left page", { seconds: seconds });
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) leave();
    else if (since === null) since = Date.now();
  });
  window.addEventListener("pagehide", leave);
  window.addEventListener("pageshow", function () { if (since === null && !document.hidden) since = Date.now(); });
})();
