# Project instructions for Claude

This repository holds the portfolio website for Ji-Sook Yim (Product & UX Design).

## Before any change
- Read `DESIGN.md` for the visual rules. Do not invent colors, fonts, or spacing that are not in it.
- Read `content/` for the words on each page. Keep the wording unless Ji-Sook asks for a change.

## Structure
- `templates/index.html`: homepage layout (editable source).
- `index.html`: generated homepage. Do not hand-edit.
- `components/`: reusable pieces. `boarding-pass.html` and `.css` are the case study cards; `site.css` is the shared base styling.
- `content/case-studies/`: one JSON file per Featured Work card (title, from, to, cta_text, cta_href, image_src, image_alt). Filename prefix (01-, 02-) sets the order. Leave `cta_href` empty until the case study page exists; the card then shows the sentence as plain text.
- `assets/case-studies/`: card cover images (WebP, about 1000px wide).
- `content/problems.json`: the homepage airport signs (gates A, B, C; each entry has an icon, problem, action and outcome). Styled by `components/airport-signs.css`; rebuild after editing.
- `content/recommendations/`: one JSON file per recommendation (quote, name, title, optional photo). Filename prefix (01-, 02-) sets the order.
- `components/recommendation.html` and `.css`: the recommendation card, shared by every recommendation.
- `content/homepage.md`: homepage text.
- `content/case-study-pages/`: one JSON file per case study page (summary, details, sections made of reusable blocks). Each builds to `/<file-name>/index.html`; do not hand-edit those generated pages.
- `components/site-header.html` and `site-footer.html`: the nav and footer shared by every page. The footer also loads analytics on every page.
- `components/analytics.js`: light, cookie-free analytics (Umami, counting only on jisookyim.com). Adds named clicks, time on page, and the `/?skip-me` link that stops counting visits from that browser. Ji-Sook chose not to have a privacy sentence in the footer (too long).
- `content/ai-lab.json`: the AI Lab page (title, intro, arrival card and stamp wording, and one entry per experiment: title, type, source, cta_text, href, image). Builds to `/ai-lab/index.html` with `templates/ai-lab.html` and `components/ai-lab.css`; images live in `assets/ai-lab/`.
- `content/resume.json`: the Resume page. Builds to `/resume/index.html` with `templates/resume.html` and `components/resume.css`. Public, so keep private details out of it.
- `content/about.json`: the About page journal (exactly four questions and answers, plus five taped photos; each photo's `spot` says which page and position it goes in). Builds to `/about/index.html` with `templates/about.html` and `components/about.css`; photos live in `assets/about/`, except the gold puzzle, which is shared with the homepage (`assets/stamps/`).
- `content/contact.json`: the Contact page. Builds to `/contact/index.html` with `templates/contact.html` and `components/contact.css`.
- `scripts/build-site.mjs`: builds the homepage, case study pages, the AI Lab page, the Resume page, the About page and the Contact page.
- `DESIGN.md`: the visual system.

## Components (required)
- Boarding pass cards appear on the homepage only. They are built from `components/boarding-pass.html` and `.css`. Do not write a new card or restyle it on one page.
- To add or change a homepage card, edit or add a file in `content/case-studies/`, then run `node scripts/build-site.mjs`.
- To change how every card looks, edit `components/boarding-pass.css` or `.html`, then rebuild.
- To add or change a recommendation, edit or add a file in `content/recommendations/`, then rebuild. To change how every recommendation card looks, edit `components/recommendation.css` or `.html`. Without a photo, the card shows the person's initials.
- To change the homepage layout, edit `templates/index.html`, then rebuild.
- Case study pages use `templates/case-study.html` and `components/case-study.css`. To add one, create `content/case-study-pages/<url-slug>.json` (its `card` points to the homepage card file), set that card's `cta_href` to `<url-slug>/`, then rebuild. Keep the wording from Ji-Sook's current site unless asked to change it.
- To add or change an AI Lab entry, edit `content/ai-lab.json` (entries show in list order), then rebuild.

## Rules
- Reuse shared components and styles instead of one-off styling.
- Make small, focused commits with clear messages.
- Ask before deleting content or changing the site's navigation.
- Page titles, section headings and card titles use initial caps (title case). See "Capitalization" in `DESIGN.md`.
