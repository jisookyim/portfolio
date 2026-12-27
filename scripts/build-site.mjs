// Builds the homepage (index.html) from templates/index.html.
// - Each case study JSON in content/case-studies/ becomes one boarding pass card.
// - Each recommendation JSON in content/recommendations/ becomes one recommendation card.
// - components/passport.html is inserted where {{passport}} sits in the template.
// - content/hero.json still feeds the From → To hero, if a {{hero}} slot is used.
// - Each JSON in content/case-study-pages/ becomes a page at /<file-name>/ using templates/case-study.html.
// Usage: node scripts/build-site.mjs
//
// Inputs:  templates/index.html, components/boarding-pass.html, content/case-studies/*.json, content/hero.json
// Output:  index.html (generated; do not edit by hand)

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const escapeHtml = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Strip the leading HTML comment from a component template.
const stripComment = (s) => s.replace(/^\s*<!--[\s\S]*?-->\s*/, "");

const boardingPass = stripComment(read("components/boarding-pass.html"));
const homeTemplate = stripComment(read("templates/index.html"));
const passport = stripComment(read("components/passport.html"));
const siteHeader = stripComment(read("components/site-header.html")).trim();
// The email address comes from content/contact.json and is scrambled, so no page or file holds it as plain text.
// components/email.js turns it back into a working link when the page opens.
const { email } = JSON.parse(read("content/contact.json"));
const emailCode = Buffer.from([...`${email.name}@${email.provider}.com`].reverse().join("")).toString("base64");
const emailWords = `${email.name} at ${email.provider[0].toUpperCase()}${email.provider.slice(1)}`;
const emailLink = (cls) => `<a${cls ? ` class="${cls}"` : ""} href="../contact/" data-email="${emailCode}" data-email-text>${emailWords}</a>`;
const siteFooter = stripComment(read("components/site-footer.html")).trim().replace("{{email}}", emailCode);
const withRoot = (html, rootPath) => html.replaceAll("{{root}}", rootPath);
// The header for one page: root path filled in, and that page's nav link marked as the current page.
const headerFor = (rootPath, current) => {
  const html = withRoot(siteHeader, rootPath).replaceAll("{{home}}", rootPath || "./");
  return current ? html.replace(`data-nav="${current}"`, `data-nav="${current}" aria-current="page"`) : html;
};

// Add a content fingerprint to CSS and JS links so browsers never show a stale copy after a change.
const fingerprint = (html) =>
  html.replace(/((?:href|src)=")((?:\.\.\/)?components\/([\w-]+\.(?:css|js)))"/g, (_, attr, url, name) => {
    const hash = crypto.createHash("sha1").update(read(`components/${name}`)).digest("hex").slice(0, 8);
    return `${attr}${url}?v=${hash}"`;
  });

// --- case study cards ---
const dataDir = path.join(root, "content/case-studies");
const files = fs.readdirSync(dataDir).filter((f) => f.endsWith(".json")).sort();

// The CTA sentence is the card's only link. With cta_href it becomes a link
// (stretched over the card in CSS); without it, plain text so nothing links nowhere.
const ctaHtml = (data) => {
  const text = escapeHtml(data.cta_text.trim());
  // keep the arrow on the same line as the last word
  const cut = text.lastIndexOf(" ");
  const body = `${text.slice(0, cut + 1)}<span class="bp-cta-end">${text.slice(cut + 1)}<span class="bp-cta-arrow" aria-hidden="true">→</span></span>`;
  return data.cta_href
    ? `<a class="bp-cta" href="${escapeHtml(data.cta_href)}">${body}</a>`
    : `<p class="bp-cta">${body}</p>`;
};

const tickets = files.map((file) => {
  const data = JSON.parse(fs.readFileSync(path.join(dataDir, file), "utf8"));
  return boardingPass
    .replace(/\{\{(\w+)\}\}/g, (_, key) => {
      if (key === "cta") {
        if (!data.cta_text) throw new Error(`${file}: missing "cta_text"`);
        return ctaHtml(data);
      }
      if (!(key in data)) throw new Error(`${file}: missing "${key}"`);
      return escapeHtml(data[key]);
    })
    .split("\n")
    .map((line) => (line ? "      " + line : line))
    .join("\n");
});

// --- recommendation cards ---
// One card per JSON file in content/recommendations/, in filename order (01-, 02-, ...).
const recommendation = stripComment(read("components/recommendation.html"));
const recDir = path.join(root, "content/recommendations");
const recFiles = fs.readdirSync(recDir).filter((f) => f.endsWith(".json")).sort();

const initials = (name) =>
  name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

const recCards = recFiles.map((file) => {
  const data = JSON.parse(fs.readFileSync(path.join(recDir, file), "utf8"));
  for (const key of ["quote", "name", "title"]) {
    if (!data[key]) throw new Error(`content/recommendations/${file}: missing "${key}"`);
  }
  const avatar = data.photo
    ? `<img class="rec-avatar" src="${escapeHtml(data.photo)}" alt="${escapeHtml(data.name)}">`
    : `<span class="rec-avatar" aria-hidden="true">${escapeHtml(initials(data.name))}</span>`;
  return recommendation
    .replace(/\{\{(\w+)\}\}/g, (_, key) => (key === "avatar" ? avatar : escapeHtml(data[key] ?? "")))
    .split("\n")
    .map((line) => (line ? "      " + line : line))
    .join("\n");
});

// --- hero: From → To cycle ---
const hero = JSON.parse(read("content/hero.json"));
if (!Array.isArray(hero.pairs) || hero.pairs.length < 1) {
  throw new Error("content/hero.json: needs at least one pair in \"pairs\"");
}
hero.pairs.forEach((p, n) => {
  if (!p.from || !p.to) throw new Error(`content/hero.json: pair ${n + 1} needs "from" and "to"`);
});

const stack = (key) =>
  hero.pairs
    .map((p, i) => `<span${i === 0 ? ' class="is-active"' : ""}>${escapeHtml(p[key])}</span>`)
    .join("");

const heroHtml = `<section class="hero" aria-label="From and to" data-interval="${Number(hero.interval_ms) || 2600}">
  <div class="hero-route">
    <div class="hero-point">
      <p class="hero-label">From</p>
      <div class="hero-cycle" data-cycle aria-hidden="true">${stack("from")}</div>
    </div>
    <div class="hero-arrow" aria-hidden="true">→</div>
    <div class="hero-point hero-to">
      <p class="hero-label">To</p>
      <div class="hero-cycle" data-cycle aria-hidden="true">${stack("to")}</div>
    </div>
  </div>
  <p class="sr-only">${hero.pairs
    .map((p) => `From ${escapeHtml(p.from)} to ${escapeHtml(p.to)}.`)
    .join(" ")}</p>
</section>`;

// --- stamp postcards: content/stamps.json, read by components/stamp-postcards.js ---
const stamps = JSON.parse(read("content/stamps.json"));
const stampData = JSON.stringify(stamps).replace(/</g, "\\u003c");

// --- airport signs: content/problems.json ---
// One overhead sign each for business, products and team. Every entry shows the problem, what Ji-Sook did and the outcome.
const problems = JSON.parse(read("content/problems.json"));
// Icons: Google Material Symbols, Outlined, weight 300 (Apache 2.0). Decorative, so hidden from screen readers.
const signIcons = {
  shapes: "m288.31-539.85 192.31-310.92 192.3 310.92H288.31ZM704.27-95.39q-68.04 0-114-46.15-45.96-46.15-45.96-114.19 0-68.04 45.96-114 45.96-45.96 114-45.96 68.04 0 114.19 45.96 46.15 45.96 46.15 114 0 68.04-46.15 114.19-46.15 46.15-114.19 46.15Zm-568.88-23.84v-277.46h277.46v277.46H135.39Zm569.15-21.54q47.92 0 81.31-33.46 33.38-33.46 33.38-81.6 0-48.14-33.46-81.31t-81.57-33.17q-48.12 0-81.32 33.31-33.19 33.3-33.19 81.54 0 47.92 33.31 81.31 33.3 33.38 81.54 33.38Zm-523.77-23.85h186.69v-186.69H180.77v186.69Zm188.61-420.61h222.85L480.62-764.31 369.38-585.23Zm111.24 0ZM367.46-351.31Zm337 95.77Z", // category
  adjust: "M440.46-130v-209.23h45.39V-257H830v45.38H485.85V-130h-45.39ZM130-211.62V-257h225.08v45.38H130Zm179.69-164.07v-81.62H130v-45.38h179.69v-82.85h45.39v209.85h-45.39Zm130.77-81.62v-45.38H830v45.38H440.46Zm164.46-163.84V-830h45.39v81.62H830V-703H650.31v81.85h-45.39ZM130-703v-45.38h389.54V-703H130Z", // tune
  silos: "M135.23-175.23q-39.84-39.85-39.84-97.46 0-57.62 39.84-97.46Q175.08-410 232.69-410q57.62 0 97.46 39.85Q370-330.31 370-272.69q0 57.61-39.85 97.46-39.84 39.84-97.46 39.84-57.61 0-97.46-39.84Zm495.42 0q-40.03-39.85-40.03-97.46 0-57.62 40.03-97.46Q670.69-410 728.12-410q57.42 0 97.26 39.85 39.85 39.84 39.85 97.46 0 57.61-39.85 97.46-39.84 39.84-97.26 39.84-57.43 0-97.47-39.84Zm-332.92-32.34q26.89-26.79 26.89-65.03 0-38.25-26.8-65.13-26.8-26.89-65.04-26.89-38.24 0-65.13 26.8-26.88 26.8-26.88 65.04 0 38.24 26.8 65.13 26.79 26.88 65.03 26.88 38.25 0 65.13-26.8Zm495.23 0q26.89-26.79 26.89-65.03 0-38.25-26.8-65.13-26.8-26.89-64.8-26.89t-65.12 26.8Q636-311.02 636-272.78q0 38.24 27.04 65.13 27.04 26.88 65.04 26.88 38 0 64.88-26.8ZM383.35-590.65q-40.04-40.04-40.04-97.47 0-57.42 40.04-97.26 40.04-39.85 97.46-39.85 57.42 0 97.27 39.85 39.84 39.84 39.84 97.26 0 57.43-39.84 97.47-39.85 40.03-97.27 40.03-57.42 0-97.46-40.03Zm162.3-32.39q26.89-27.04 26.89-65.04 0-38-26.8-64.88-26.79-26.89-64.79-26.89-38.01 0-65.13 26.8-27.13 26.8-27.13 64.8t27.04 65.12Q442.77-596 480.77-596q38 0 64.88-27.04Zm-65.03-64.88Zm247.3 415.23Zm-495.23 0Z", // workspaces
  ai: "m748.92-641.92-37.23-86.54-89.38-39.08 89.38-38.84 37.23-82.69 37.23 82.69 89.39 38.84-89.39 39.08-37.23 86.54Zm0 570.38-37.23-83.69-89.38-38.46 89.38-38.85 37.23-87.15 37.23 87.15 89.39 38.85-89.39 38.46-37.23 83.69ZM335.69-233.23l-78.92-170.08-172.92-77.31 172.92-77.3 78.92-169.46 79.54 169.46 172.31 77.3-172.31 77.31-79.54 170.08Zm0-111.85 45.69-93.3 94.93-42.24-94.93-42.23-45.69-93.3-45.07 93.3-95.54 42.23 95.54 42.24 45.07 93.3Zm0-135.54Z", // auto_awesome
  research: "M440.31-506.92q-54.83 0-93.91-39.15-39.09-39.15-39.09-93.35 0-55.33 39.15-94.11t93.35-38.78q55.32 0 94.1 38.78 38.78 38.78 38.78 93.61 0 54.82-38.78 93.91-38.78 39.09-93.6 39.09Zm-.34-45.39q36.88 0 62.11-25.63 25.23-25.64 25.23-61.64 0-36.88-25.2-62.11-25.2-25.23-61.58-25.23-36.38 0-62.11 25.2-25.73 25.2-25.73 61.57 0 36.38 25.64 62.11 25.64 25.73 61.64 25.73ZM876.46-51.54 750.69-177.69q-21.84 16.23-44.81 22.53-22.96 6.31-45.37 6.31-63.36 0-107.51-44.15-44.15-44.15-44.15-107.23 0-63.08 44.15-107t107.23-43.92q63.08 0 107 44.21t43.92 107.37q0 22.49-6.11 45.45-6.12 22.97-22.73 44.81L908.46-83.54l-32 32ZM735.42-224.58q30.35-30.34 30.35-75.42t-30.35-75.42q-30.34-30.35-75.42-30.35t-75.42 30.35q-30.35 30.34-30.35 75.42t30.35 75.42q30.34 30.35 75.42 30.35t75.42-30.35ZM140-187.69v-75.93q0-32 15.96-54.73 15.96-22.73 45.5-38.19Q245.77-378 320.5-398.11q74.73-20.12 154.27-13.58-6.08 10.31-11.53 21.84-5.45 11.53-8.7 22.54-79.15-3.69-141 15.81-61.85 19.5-93.46 35.5-15.54 8.38-25.12 21.88-9.57 13.5-9.57 30.5v30.54h264.53q7.93 12 14.23 23.42 6.31 11.43 13.85 21.97H140Zm300-451.92Zm9.92 406.53Z", // person_search
  reorg: "M612.85-130v-123.85H457.31v-407.3H347.77v127.3H90V-830h257.77v123.46h265.08V-830H870v296.15H612.85v-127.3H502.69v361.92h110.16v-127.31H870V-130H612.85ZM135.38-784.62v205.39-205.39Zm522.85 403.47v205.77-205.77Zm0-403.47v205.39-205.39Zm0 205.39h166.39v-205.39H658.23v205.39Zm0 403.85h166.39v-205.77H658.23v205.77ZM135.38-579.23h167.01v-205.39H135.38v205.39Z", // account_tree
};
const signItem = (p) => {
  for (const key of ["icon", "problem", "action", "outcome"]) {
    if (!p[key]) throw new Error(`content/problems.json: "${p.problem ?? "entry"}" is missing "${key}"`);
  }
  if (!signIcons[p.icon]) throw new Error(`content/problems.json: unknown icon "${p.icon}"`);
  return `          <div class="sign-item">
            <div class="sign-problem"><svg class="sign-icon" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true" focusable="false"><path d="${signIcons[p.icon]}"/></svg><p><span class="sign-label">Problem </span>${escapeHtml(p.problem)}</p></div>
            <div class="sign-action"><p><span class="sign-label">What I did </span>${escapeHtml(p.action)}</p></div>
            <div class="sign-outcome"><p><span class="sign-label">Outcome </span>${escapeHtml(p.outcome)}</p></div>
          </div>`;
};
const signsHtml = `<section class="problems">
    <h2>${escapeHtml(problems.title)}</h2>
    <div class="signs">
${problems.groups
  .map((g) => `      <div class="sign">
        <h3 class="sign-gate"><span class="sign-gate-word">Gate</span> <span class="sign-gate-letter">${escapeHtml(g.gate)}</span> <span class="sign-gate-name">${escapeHtml(g.title)}</span></h3>
        <div class="sign-body">
          <div class="sign-cols sign-label" aria-hidden="true"><span>Problem</span><span>What I did</span><span>Outcome</span></div>
${g.problems.map(signItem).join("\n")}
        </div>
      </div>`)
  .join("\n")}
    </div>
  </section>`;

// --- assemble ---
const home = homeTemplate
  .replace("{{site_header}}", () => headerFor(""))
  .replace("{{site_footer}}", () => withRoot(siteFooter, ""))
  .replace("{{stamp_data}}", () => stampData)
  .replace("{{passport}}", passport)
  .replace("{{hero}}", heroHtml)
  .replace("{{problems}}", () => signsHtml)
  .replace("{{tickets}}", tickets.join("\n\n"))
  .replace("{{recommendations}}", recCards.join("\n\n"));

fs.writeFileSync(path.join(root, "index.html"), fingerprint(home));
// --- case study pages ---
// One page per JSON in content/case-study-pages/. The title, FROM, TO and cover come from its
// homepage card ("card"). Each section is a list of reusable blocks, rendered below.
const caseTemplate = stripComment(read("templates/case-study.html"));
const routeColors = ["coral", "signal-yellow", "pink", "periwinkle", "lime"];

// Card icons: Material Icons (Apache 2.0). Decorative, so hidden from screen readers.
const cardIcons = {
  sparkle: "M19 9l1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15z",
  calendar: "M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z",
  compare: "M9.01 14H2v2h7.01v3L13 15l-3.99-4v3zm5.98-1v-3H22V8h-7.01V5L11 9l3.99 4z",
  clock: "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z",
  shield: "M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z",
  trend: "M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z",
  trend_down: "M16 18l2.29-2.29-4.88-4.88-4 4L2 7.41 3.41 6l6 6 4-4 6.3 6.29L22 12v6z",
  chart: "M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z",
  lines: "M14 17H4v2h10v-2zm6-8H4v2h16V9zM4 15h16v-2H4v2zM4 5v2h16V5H4z",
  touch: "M9 11.24V7.5C9 6.12 10.12 5 11.5 5S14 6.12 14 7.5v3.74c1.21-.81 2-2.18 2-3.74C16 5.01 13.99 3 11.5 3S7 5.01 7 7.5c0 1.56.79 2.93 2 3.74zm9.84 4.63l-4.54-2.26c-.17-.07-.35-.11-.54-.11H13v-6c0-.83-.67-1.5-1.5-1.5S10 6.67 10 7.5v10.74l-3.43-.72c-.08-.01-.15-.03-.24-.03-.31 0-.59.13-.79.33l-.79.8 4.94 4.94c.27.27.65.44 1.06.44h6.79c.75 0 1.33-.55 1.44-1.28l.75-5.27c.01-.07.02-.14.02-.2 0-.62-.38-1.16-.91-1.38z",
  person: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z",
  people: "M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z",
  star: "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
  target: "M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3c-.46-4.17-3.77-7.48-7.94-7.94V1h-2v2.06C6.83 3.52 3.52 6.83 3.06 11H1v2h2.06c.46 4.17 3.77 7.48 7.94 7.94V23h2v-2.06c4.17-.46 7.48-3.77 7.94-7.94H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z",
  chat: "M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z",
  checklist: "M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z",
  tune: "M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z",
  bulb: "M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z",
  eye: "M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z",
};
const cardIcon = (name) => {
  if (!name) return "";
  if (!cardIcons[name]) throw new Error(`Unknown card icon "${name}"`);
  return `<svg class="cs-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="${cardIcons[name]}"/></svg>`;
};

const listItem = (item) =>
  typeof item === "string"
    ? `<li>${escapeHtml(item)}</li>`
    : `<li><strong>${escapeHtml(item.lead)}:</strong> ${escapeHtml(item.text)}</li>`;
const list = (items) => `<ul class="cs-list">${items.map(listItem).join("")}</ul>`;
const assetPath = (src) => `../${escapeHtml(src)}`;

// Sharp images on any screen: if a 1100px version exists, phones load it and larger or Retina screens load the full one.
const responsive = (src, width, sizes) => {
  const small = src.replace(/\.webp$/, "-1100.webp");
  if (!fs.existsSync(path.join(root, small))) return "";
  return ` srcset="${assetPath(small)} 1100w, ${assetPath(src)} ${width}w" sizes="${sizes}"`;
};
const columnSizes = "(max-width: 800px) calc(100vw - 72px), min(calc(100vw - 272px), 848px)";

const blockRenderers = {
  text: (b) => `<p>${escapeHtml(b.text)}</p>`,
  subhead: (b) => `<h3>${escapeHtml(b.text)}</h3>`,
  list: (b) => list(b.items),
  image: (b) =>
    `<figure class="cs-media cs-wide${b.portrait ? " cs-media--portrait" : ""}">${b.label ? `<figcaption class="cs-media-label">${escapeHtml(b.label)}</figcaption>` : ""}<img src="${assetPath(b.src)}"${responsive(b.src, b.width, b.max_width ? `min(100vw, ${b.max_width}px)` : columnSizes)} alt="${escapeHtml(b.alt)}" width="${b.width}" height="${b.height}"${b.max_width ? ` style="max-width: min(100%, ${b.max_width}px)"` : ""} loading="lazy">${b.caption ? `<figcaption>${escapeHtml(b.caption)}</figcaption>` : ""}</figure>`,
  // Two images side by side on one plate.
  gallery: (b) =>
    `<figure class="cs-media cs-gallery cs-wide"${b.columns ? ` style="--cols: ${b.columns.split(" ").map((c) => `minmax(0, ${c})`).join(" ")}"` : ""}>${b.items
      .map((i) => `<img src="${assetPath(i.src)}"${responsive(i.src, i.width, "(max-width: 600px) calc(100vw - 56px), min(calc(50vw - 150px), 416px)")} alt="${escapeHtml(i.alt)}" width="${i.width}" height="${i.height}" loading="lazy">`)
      .join("")}</figure>`,
  // Videos load only when someone presses play. A video with no src yet shows its poster and a visible note.
  video: (b) =>
    !b.src && !b.poster
      ? `<figure class="cs-media cs-wide"><div class="cs-video-empty" role="img" aria-label="${escapeHtml(b.alt)}">${escapeHtml(b.note || "")}</div></figure>`
      : b.src
      ? `<figure class="cs-media cs-wide${b.portrait ? " cs-media--portrait" : ""}"><video src="${assetPath(b.src)}" poster="${assetPath(b.poster)}" width="${b.width}" height="${b.height}"${b.portrait ? ` style="width: ${b.width}px"` : ""} controls playsinline preload="none" aria-label="${escapeHtml(b.alt)}"></video></figure>`
      : `<figure class="cs-media cs-wide"><img src="${assetPath(b.poster)}" alt="${escapeHtml(b.alt)}" width="${b.width}" height="${b.height}" loading="lazy"><figcaption>${escapeHtml(b.note || "")}</figcaption></figure>`,
  cards: (b) =>
    `<div class="cs-cards cs-wide">${b.items
      .map(
        (c) =>
          `<div class="cs-card">${cardIcon(c.icon)}${c.title ? `<h3>${escapeHtml(c.title)}</h3>` : ""}${(c.text || [])
            .map((t) => `<p>${escapeHtml(t)}</p>`)
            .join("")}${c.list ? list(c.list) : ""}</div>`,
      )
      .join("")}</div>`,
  compare: (b) =>
    `<div class="cs-compare">${b.items
      .map((c) => `<div><h4>${escapeHtml(c.title)}</h4>${list(c.items)}</div>`)
      .join("")}</div>`,
};

const renderBlock = (block, file) => {
  const render = blockRenderers[block.type];
  if (!render) throw new Error(`content/case-study-pages/${file}: unknown block type "${block.type}"`);
  return `      ${render(block)}`;
};

const pageDir = path.join(root, "content/case-study-pages");
const pageFiles = fs.existsSync(pageDir) ? fs.readdirSync(pageDir).filter((f) => f.endsWith(".json")).sort() : [];

for (const file of pageFiles) {
  const page = JSON.parse(fs.readFileSync(path.join(pageDir, file), "utf8"));
  const cardIndex = files.indexOf(`${page.card}.json`);
  if (cardIndex < 0) throw new Error(`content/case-study-pages/${file}: no homepage card "${page.card}"`);
  const card = JSON.parse(fs.readFileSync(path.join(dataDir, files[cardIndex]), "utf8"));

  const details = page.details
    .map(
      (d) =>
        `      <div><dt>${escapeHtml(d.label)}</dt><dd>${
          d.inline
            ? escapeHtml(d.items.join(", "))
            : d.items.length > 1
            ? `<ul>${d.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`
            : escapeHtml(d.items[0])
        }</dd></div>`,
    )
    .join("\n");
  const sections = page.sections
    .map(
      (s) => `    <section class="cs-section">
      <div class="page-width">
      <div class="cs-grid">
        <h2 class="cs-label">${escapeHtml(s.heading)}</h2>
        <div class="cs-content">
${s.blocks.map((b) => renderBlock(b, file)).join("\n")}
        </div>
      </div>
      </div>
    </section>`,
    )
    .join("\n\n");

  const values = {
    title: escapeHtml(card.title),
    cta_text: escapeHtml(card.cta_text),
    from: escapeHtml(card.from),
    to: escapeHtml(card.to),
    cover_src: escapeHtml(page.cover_src || card.image_src),
    cover_class: page.cover_cutout ? " cs-cover--cutout" : "",
    cover_srcset: responsive(page.cover_src || card.image_src, page.cover_width, page.cover_cutout ? "min(calc(100vw - 48px), 1072px)" : "min(calc(100vw - 48px), 1072px)"),
    summary: escapeHtml(page.summary),
    cover_alt: escapeHtml(page.cover_alt),
    cover_width: page.cover_width,
    cover_height: page.cover_height,
    route: routeColors[cardIndex % routeColors.length],
    details,
    sections,
    site_header: headerFor("../"),
    site_footer: withRoot(siteFooter, "../"),
  };
  const html = caseTemplate.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`templates/case-study.html: unknown placeholder "${key}"`);
    return values[key];
  });
  const outDir = path.join(root, path.basename(file, ".json"));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), fingerprint(html));
}

// --- AI Lab page ---
// content/ai-lab.json becomes /ai-lab/index.html using templates/ai-lab.html and components/ai-lab.css.
// The page is a field notebook: a wide torn title page, then one torn notebook page per entry.
// Torn page outlines and tape tears are drawn here (seeded), so each one differs but never changes between builds.
const labTemplate = stripComment(read("templates/ai-lab.html"));
const lab = JSON.parse(read("content/ai-lab.json"));
const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ragged top (ripped from the binding), gently uneven sides and bottom
const tornOutline = (i) => {
  const r = seeded(i * 977 + 31);
  const pts = [];
  for (let x = 0; x <= 100; x += 1.6 + r() * 2.4) pts.push(`${Math.min(x, 100).toFixed(2)}% ${(r() * 9).toFixed(1)}px`);
  pts.push("100% 6px");
  for (let y = 8; y <= 96; y += 8 + r() * 10) pts.push(`calc(100% - ${(r() * 2.5).toFixed(1)}px) ${y.toFixed(1)}%`);
  for (let x = 100; x >= 0; x -= 4 + r() * 6) pts.push(`${Math.max(x, 0).toFixed(2)}% calc(100% - ${(r() * 3.5).toFixed(1)}px)`);
  for (let y = 96; y >= 8; y -= 8 + r() * 10) pts.push(`${(r() * 2.5).toFixed(1)}px ${y.toFixed(1)}%`);
  return ` style="--torn: polygon(${pts.join(", ")})"`;
};

// straight long edges, ragged torn ends, a slightly different length per strip
let tapeCount = 0;
const tape = () => {
  const r = seeded(tapeCount++ * 4271 + 7);
  const left = [], right = [];
  for (let y = 0; y <= 100; y += 9 + r() * 10) {
    left.push([(r() * 7).toFixed(1), Math.min(y, 100).toFixed(1)]);
    right.push([(r() * 7).toFixed(1), Math.min(y, 100).toFixed(1)]);
  }
  left.push([(r() * 7).toFixed(1), "100"]);
  right.push([(r() * 7).toFixed(1), "100"]);
  const pts = [
    `${left[0][0]}px 0%`,
    `calc(100% - ${right[0][0]}px) 0%`,
    ...right.slice(1).map(([d, y]) => `calc(100% - ${d}px) ${y}%`),
    ...left.slice(1).reverse().map(([d, y]) => `${d}px ${y}%`),
  ];
  const width = 80 + Math.round(r() * 30);
  return `<span class="lab-tape" aria-hidden="true" style="width: ${width}px; --tear: polygon(${pts.join(", ")})"></span>`;
};

for (const key of ["title", "intro", "arrival_card", "stamp", "entries"]) {
  if (!lab[key]) throw new Error(`content/ai-lab.json: missing "${key}"`);
}
const titleTorn = tornOutline(0);
const titleTapes = `${tape()}\n        ${tape()}`;

// External link icon: Material Icons "open_in_new" (Apache 2.0). Every AI Lab link leaves the site and opens in a new tab.
const externalIcon = `<svg class="lab-cta-icon" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" focusable="false"><path d="M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>`;

const labEntries = lab.entries.map((e, n) => {
  for (const key of ["title", "type", "source", "cta_text", "href", "image_src", "image_alt"]) {
    if (!e[key]) throw new Error(`content/ai-lab.json: entry ${n + 1} missing "${key}"`);
  }
  const text = escapeHtml(e.cta_text.trim());
  const cut = text.lastIndexOf(" ");
  const num = String(n + 1).padStart(2, "0");
  return `    <li class="lab-sheet lab-note"${tornOutline(n + 1)}>
      <div class="lab-paper">
        <div class="lab-note-head" aria-hidden="true"><p class="lab-hand">note ${num}</p><p class="lab-hand lab-type">${escapeHtml(e.type)}</p></div>
        <div class="lab-photo">
          ${tape()}
          ${tape()}
          <img src="../${escapeHtml(e.image_src)}" alt="${escapeHtml(e.image_alt)}" width="${Number(e.image_width) || 1000}" height="${Number(e.image_height) || 750}" loading="${n < 2 ? "eager" : "lazy"}">
        </div>
        <h2 class="lab-note-title">${escapeHtml(e.title)}</h2>
        <p><a class="lab-cta" href="${escapeHtml(e.href)}" target="_blank" rel="noopener">${text.slice(0, cut + 1)}<span class="lab-cta-end">${text.slice(cut + 1)}${externalIcon}</span><span class="sr-only"> (${escapeHtml(e.source)}, opens in a new tab)</span></a></p>
      </div>
    </li>`;
});

const labValues = {
  title: escapeHtml(lab.title),
  intro: escapeHtml(lab.intro),
  title_torn: titleTorn,
  title_tapes: titleTapes,
  card_destination: escapeHtml(lab.arrival_card.destination ?? ""),
  card_purpose: escapeHtml(lab.arrival_card.purpose ?? ""),
  card_stay: escapeHtml(lab.arrival_card.length_of_stay ?? ""),
  stamp_top: escapeHtml((lab.stamp.top ?? "").toUpperCase()),
  stamp_middle: escapeHtml((lab.stamp.middle ?? "").toUpperCase()),
  stamp_bottom: escapeHtml((lab.stamp.bottom ?? "").toUpperCase()),
  entries: labEntries.join("\n\n"),
  site_header: headerFor("../", "ai-lab"),
  site_footer: withRoot(siteFooter, "../"),
};
const labHtml = labTemplate.replace(/\{\{(\w+)\}\}/g, (_, key) => {
  if (!(key in labValues)) throw new Error(`templates/ai-lab.html: unknown placeholder "${key}"`);
  return labValues[key];
});
fs.mkdirSync(path.join(root, "ai-lab"), { recursive: true });
fs.writeFileSync(path.join(root, "ai-lab/index.html"), fingerprint(labHtml));

// --- Resume page ---
// content/resume.json becomes /resume/index.html using templates/resume.html and components/resume.css.
const resumeTemplate = stripComment(read("templates/resume.html"));
const resume = JSON.parse(read("content/resume.json"));
for (const key of ["name", "headline", "summary", "contact", "experience", "education", "sidebar"]) {
  if (!resume[key]) throw new Error(`content/resume.json: missing "${key}"`);
}
// Flags are decoration next to the language name: hidden from screen readers and kept on the same line as the name.
const withFlags = (s) => escapeHtml(s).replace(/([\u{1F1E6}-\u{1F1FF}]{2}) /gu, '<span aria-hidden="true">$1</span>&nbsp;');
// An item is plain text, or { text, href } with an optional link_text for the part of the text that is the link.
const resumeItem = (item) => {
  if (typeof item === "string") return withFlags(item);
  if (item.email) return emailLink();
  const label = item.link_text ?? item.text;
  const external = /^https?:/.test(item.href);
  const link = `<a href="${escapeHtml(item.href)}"${external ? ' target="_blank" rel="noopener"' : ""}>${escapeHtml(label)}${external ? '<span class="sr-only"> (opens in a new tab)</span>' : ""}</a>`;
  return escapeHtml(item.text).replace(escapeHtml(label), () => link);
};
const resumeList = (items) => `<ul class="resume-list">${items.map((x) => `<li>${resumeItem(x)}</li>`).join("")}</ul>`;
// Date ranges ("June 2022 – Present") stay on one line, so on phones the whole range wraps together.
const keepDates = (s) => escapeHtml(s).replace(/(?:[A-Z][a-z]+ )?\d{4} – (?:Present|(?:[A-Z][a-z]+ )?\d{4})/g, '<span class="resume-dates">$&</span>');
const resumeEntry = (e) => `          <div class="resume-entry">
            <h3>${escapeHtml(e.name)} <span class="resume-place">| ${escapeHtml(e.place)}</span></h3>
${e.lines.map((l) => `            <p class="resume-line">${keepDates(l)}</p>`).join("\n")}${e.points ? `\n            <ul>${e.points.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>` : ""}${e.achievement ? `\n            <p class="resume-achievement"><strong>Achievement:</strong> ${escapeHtml(e.achievement)}</p>` : ""}
          </div>`;
const resumeValues = {
  name: escapeHtml(resume.name),
  headline: escapeHtml(resume.headline).replaceAll(" | ", "&nbsp;| "),
  summary: withFlags(resume.summary),
  contact: resumeList(resume.contact),
  experience: resume.experience.map(resumeEntry).join("\n"),
  education: resume.education.map(resumeEntry).join("\n"),
  sidebar: resume.sidebar
    .map((s) => `        <section>\n          <h2>${escapeHtml(s.title)}</h2>\n          ${resumeList(s.items)}\n        </section>`)
    .join("\n"),
  site_header: headerFor("../", "resume"),
  site_footer: withRoot(siteFooter, "../"),
};
const resumeHtml = resumeTemplate.replace(/\{\{(\w+)\}\}/g, (_, key) => {
  if (!(key in resumeValues)) throw new Error(`templates/resume.html: unknown placeholder "${key}"`);
  return resumeValues[key];
});
fs.mkdirSync(path.join(root, "resume"), { recursive: true });
fs.writeFileSync(path.join(root, "resume/index.html"), fingerprint(resumeHtml));

// --- About page ---
// content/about.json becomes /about/index.html using templates/about.html and components/about.css.
const aboutTemplate = stripComment(read("templates/about.html"));
const about = JSON.parse(read("content/about.json"));
for (const key of ["title", "description", "sections", "photos"]) {
  if (!about[key]) throw new Error(`content/about.json: missing "${key}"`);
}
// Answers are plain text; a blank line (\n\n) starts a new paragraph. [words](https://…) becomes a link that opens in a new tab, with the external link icon.
// A word joiner after the link keeps any punctuation on the same line as the icon.
const aboutIcon = externalIcon.replace(' class="lab-cta-icon"', "");
const aboutText = (s) =>
  withFlags(s)
    .replace(/^(\p{Extended_Pictographic}) /u, '<span aria-hidden="true">$1</span> ')
    .replace(/\[([^\]]+)\]\((https:[^)\s]+)\)/g, (_, words, href) => {
      const cut = words.lastIndexOf(" ") + 1;
      return `<a class="about-link" href="${href}" target="_blank" rel="noopener">${words.slice(0, cut)}<span class="about-link-end">${words.slice(cut)}${aboutIcon}</span><span class="sr-only"> (opens in a new tab)</span></a>&#8288;`;
    });
const aboutPhoto = (ph) => {
  for (const key of ["spot", "src", "alt", "caption"]) if (!ph[key]) throw new Error(`content/about.json: photo missing "${key}"`);
  return `<figure class="polaroid polaroid-${escapeHtml(ph.spot)}">${tape().replace("lab-tape", "about-tape")}<img src="../${escapeHtml(ph.src)}" alt="${escapeHtml(ph.alt)}" width="${ph.width}" height="${ph.height}" style="object-position: ${escapeHtml(ph.focus ?? "50% 50%")}" loading="${ph.spot.startsWith("page2") ? "eager" : "lazy"}"><figcaption><span>${escapeHtml(ph.caption)}</span>${ph.place ? `<span>${escapeHtml(ph.place)}</span>` : ""}</figcaption></figure>`;
};
// The page is a journal: two open spreads, four pages. Page 1 has the title and question 1, page 2 photos,
// page 3 questions 2 and 3, page 4 question 4 and photos. Each photo's "spot" says where it is taped.
if (about.sections.length !== 4) throw new Error("content/about.json: the journal layout needs exactly 4 questions");
const aboutSpots = ["page2-first", "page2-feature", "page2-second", "page4-first", "page4-second"];
const aboutPhotos = (page) =>
  aboutSpots
    .filter((spot) => spot.startsWith(page))
    .map((spot) => {
      const ph = about.photos.find((x) => x.spot === spot);
      if (!ph) throw new Error(`content/about.json: no photo for spot "${spot}"`);
      return aboutPhoto(ph);
    })
    .join("\n          ");
// the opening "Why" gets a marker highlight
const aboutQuestion = (s) => `<section class="about-qa">
          <h2>${escapeHtml(s.question).replace(/^Why\b/, '<span class="about-why">Why</span>')}</h2>
          ${s.answer.split("\n\n").map((t) => `<p>${aboutText(t)}</p>`).join("\n          ")}
        </section>`;
const aboutValues = {
  title: escapeHtml(about.title),
  description: escapeHtml(about.description),
  question_1: aboutQuestion(about.sections[0]),
  question_2: aboutQuestion(about.sections[1]),
  question_3: aboutQuestion(about.sections[2]),
  question_4: aboutQuestion(about.sections[3]),
  photos_page_2: aboutPhotos("page2"),
  photos_page_4: aboutPhotos("page4"),
  site_header: headerFor("../", "about"),
  site_footer: withRoot(siteFooter, "../"),
};
const aboutHtml = aboutTemplate.replace(/\{\{(\w+)\}\}/g, (_, key) => {
  if (!(key in aboutValues)) throw new Error(`templates/about.html: unknown placeholder "${key}"`);
  return aboutValues[key];
});
fs.mkdirSync(path.join(root, "about"), { recursive: true });
fs.writeFileSync(path.join(root, "about/index.html"), fingerprint(aboutHtml));

// --- Contact page ---
// content/contact.json becomes /contact/index.html using templates/contact.html and components/contact.css.
const contactTemplate = stripComment(read("templates/contact.html"));
const contact = JSON.parse(read("content/contact.json"));
for (const key of ["title", "description", "intro", "email", "linkedin"]) {
  if (!contact[key]) throw new Error(`content/contact.json: missing "${key}"`);
}
const contactValues = {
  title: escapeHtml(contact.title),
  description: escapeHtml(contact.description),
  intro: escapeHtml(contact.intro),
  email: emailCode,
  email_link: emailLink("contact-link"),
  linkedin: `<a class="contact-link" href="${escapeHtml(contact.linkedin.href)}" target="_blank" rel="noopener">${escapeHtml(contact.linkedin.text)}${aboutIcon}<span class="sr-only"> (opens in a new tab)</span></a>`,
  site_header: headerFor("../", "contact"),
  site_footer: withRoot(siteFooter, "../"),
};
const contactHtml = contactTemplate.replace(/\{\{(\w+)\}\}/g, (_, key) => {
  if (!(key in contactValues)) throw new Error(`templates/contact.html: unknown placeholder "${key}"`);
  return contactValues[key];
});
fs.mkdirSync(path.join(root, "contact"), { recursive: true });
fs.writeFileSync(path.join(root, "contact/index.html"), fingerprint(contactHtml));

console.log(`built index.html: hero with ${hero.pairs.length} pair(s), ${files.length} boarding pass card(s), ${recFiles.length} recommendation card(s), ${pageFiles.length} case study page(s), AI Lab with ${labEntries.length} entr${labEntries.length === 1 ? "y" : "ies"}`);
