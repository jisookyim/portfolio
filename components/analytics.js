// Light, cookie-free analytics (Umami). Umami's own script, loaded right after this one, counts page views.
// This file adds three things:
// 1. A private link so Ji-Sook's own visits don't count: open /?skip-me once in each browser (/?count-me undoes it).
// 2. Named clicks: stamps, case study cards, AI Lab entries, email and links to other sites.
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

  // Each stamp, case study, AI Lab entry and outside site gets its own name in Umami's event list.
  var stampNames = { mentorship: "Mentorship", sxsw: "SXSW", solo: "Solo travel", swatch: "Swatch", piano: "Piano", jigsaw: "Jigsaw" };
  var siteNames = { "linkedin.com": "LinkedIn", "youtube.com": "YouTube", "adplist.org": "ADPList", "instagram.com": "Instagram" };

  // the heading of the card a link sits in, e.g. "Personalized Guidance"
  function heading(link, card, title) {
    var box = link.closest(card), text = box && box.querySelector(title);
    return text ? text.textContent.trim() : link.pathname;
  }
  function clickName(target) {
    var stamp = target.matches(".stamp-trigger") && target.closest("[data-stamp]");
    if (stamp) return "Stamp: " + (stampNames[stamp.dataset.stamp] || stamp.dataset.stamp);
    if (target.matches(".bp-cta")) return "Case study: " + heading(target, ".boarding-pass", ".bp-title");
    if (target.matches(".lab-cta")) return "AI Lab: " + heading(target, ".lab-note", ".lab-note-title");
    if (target.hasAttribute("data-email") || target.protocol === "mailto:") return "Email";
    if (target.host && target.host !== location.host) {
      var site = target.host.replace(/^www\./, "");
      return "Link: " + (siteNames[site] || site);
    }
    return "";
  }
  document.addEventListener("click", function (event) {
    var target = event.target.closest && event.target.closest("a, button");
    var name = target && clickName(target);
    if (name) send(name.slice(0, 50)); // Umami keeps names to 50 characters
  }, true);

  // time actually spent looking at the page; a tab in the background doesn't count
  var seconds = 0, since = document.hidden ? null : Date.now();
  function leave() {
    if (since === null) return;
    var spent = Math.round((Date.now() - since) / 1000);
    since = null;
    seconds += spent;
    if (spent >= 3) send("Time on page", { seconds: seconds });
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) leave();
    else if (since === null) since = Date.now();
  });
  window.addEventListener("pagehide", leave);
  window.addEventListener("pageshow", function () { if (since === null && !document.hidden) since = Date.now(); });
})();
