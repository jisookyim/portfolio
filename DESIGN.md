# Design system

Status: foundation v2. Swiss direction with the Departure Board color palette.

## Direction
- Style: Swiss (International Typographic Style). Strict grid, flush-left text, clear hierarchy, bold flat color blocks.
- Feel: TBD (three words from Ji-Sook still pending)
- Concept layer: the homepage project cards are boarding passes (FROM → TO). This is a component, not a style.
- Avoid: common AI-template looks (purple gradients, glassmorphism, generic Inter-everywhere layouts).

## Colors
Base:
- Ink: #111111 (primary text, rules, card borders)
- Paper: #FFFFFF (passport and card surfaces)
- Muted text: #5C5C5C (secondary copy on white)
- Grey: #ECECEC (initials circle when a recommendation has no photo)
- Mist: #F4F5FF (case study reading area only; a very pale tint of periwinkle)

Departure Board palette (`components/theme-departure-board.css`):
- Mint: #5FF0C0, kept brighter than the logo green on purpose (page background: passport and Featured Work)
- Periwinkle: #9AA8FF (Recommendations and Reviews section)
- Indigo: #2F2F85, matched to the JSY logo (passport header, footer, name, impact numbers, links)
- Case study route colors, one per project, used on its boarding pass trim and case study header: Coral #FF8A4C, Signal Yellow #FFD400, Pink #FF9BE0, Periwinkle #9AA8FF, Lime #B4E85C. All are bright, with ink text.
- Postcard frames use Coral, Signal Yellow, Pink, Periwinkle and Mint.

Stamp inks (dark enough for text on white): Indigo #2F2F85, Magenta #C2108C, Teal #00686B, Rust #C2410C, Plum #7A1F5C, Violet #4F3BC9.

Usage rules:
- Sections are full-width color blocks, with no trim around them.
- Each boarding pass has its own route color on its top band. Each stamp has its own ink and postcard color.
- Bright colors are backgrounds. Text on them is ink, and text must meet WCAG AA contrast.
- Do not add new colors ad hoc.

## Typography
- Headings and body: Archivo (neo-grotesque sans-serif, Helvetica-like, free on Google Fonts). Swap only if Ji-Sook asks.
- Do not use Inter, system defaults, or serif display faces unless added here.
- Headings: medium weight (500), slightly wide (`font-stretch: 112%`), tight tracking and leading. Hierarchy comes from clear size steps, not heavy weight.
- Heading scale (desktop / tablet / phone): hero and passport name 48 / 48 / 32; section headers and case study headlines 40 / 34 / 28; boarding pass titles 28 / 28 / 24.
- Body: regular (400), 17px, line height about 1.5.
- Labels and data (FROM, TO): uppercase, small, letter-spaced.
- Passport machine-readable lines only: Courier New (monospace), as a stand-in for the OCR-B type on real passports. Not used anywhere else.
- Handwriting: Caveat (600–700, free on Google Fonts), only in two places: the writing side of the stamp postcards (notes, place names, mentor quotes and sender details), and the AI Lab field notebook's small labels (note number, type, arrival card answers). Never next to a link, never for body copy.

## Layout
- Maximum content width: 1120px. Two-column card grid on desktop, one column on mobile.
- Text: flush-left, ragged-right. Never center long text.
- Spacing: multiples of 8px.
- Sections: no rules above section headings. Separate sections with space (96px desktop, 56–64px mobile) and color blocking. Section headings follow the heading scale.
- Color blocking: mint for who Ji-Sook is and the work (passport, Featured Work); a full-width periwinkle section for what others say (Recommendations + Reviews by My Mentees); then a slim indigo footer bar. Passport and cards stay white with black borders.
- Rules inside components (FROM → TO, recommendation divider, passport dividers) stay, inset inside the card padding.

## Components
- Corners and elevation (applies everywhere; keep borders at 2px):
  - 14px corners on the main objects: passport, boarding passes, case study ticket. Only these three get a bold, solid 5px black shadow offset down and to the right (`box-shadow: 5px 5px 0 var(--ink)`). The AI Lab notebook pages get a lighter version (see AI Lab page). Ticket notches cover the shadow beneath them, so each notch reads as a clean cut-out. No soft or blurred shadows on objects. On hover the boarding passes keep their shadow (they tip slightly instead); only the AI Lab notes grow theirs as they lift. The one exception is the global header, which is interface rather than an object (see Global header).
  - 12px corners on supporting cards (recommendations, case study callout cards, ADPList frame), with no shadow.
  - 8px corners on images and image plates (4px on the image inside a plate); 6px on the passport photo.
  - Stamp postcard popup: 14px corners and the 5px solid shadow on the colored frame, 8px on the postcard inside and on the arrow and close buttons. The perforated postage stamp keeps its edge. Color bands at the top of a card follow its corners.
- Boarding pass card (`components/boarding-pass.html` and `.css`): used on the homepage under "Featured Work". Solid 2px black border, 14px corners, 5px solid black shadow, 36px padding. Desktop: two columns. Left column, top to bottom: case study title (28px, medium), FROM ✈ TO on one line (TO right-aligned; rule above and dashed rule below, both inset inside the padding), then the CTA sentence (17px). Right column: image in a fixed 4:3 frame. Mobile: one column: title, FROM ✈ TO, CTA sentence, image. Do not add labels such as "Boarding pass" or case study numbers, and do not add a separate CTA button.
  - Ticket cues: a route-color trim band across the top inside the black border (12px desktop, 10px mobile; no text in it), a different color per card. Open half-circle notches cut into the edges like a tear-off stub (each one paints over the border, so no line closes the curve): top and bottom edges at the middle of the column gap on desktop (32px), left and right edges just above the image on mobile (24px). No perforation line: it competed with the dashed route line and split the image off. Notches are decorative (aria-hidden).
  - CTA sentence: a descriptive sentence (e.g. "Explore how an analytics portal helps build efficiency for benefits administrators") ending in →, which stays on the same line as the last word. It is the card's only link, so link text is unique per card (WCAG 2.4.4).
  - With a case study URL: the sentence is indigo and underlined (the underline runs continuously under descenders, sitewide), and the link is stretched over the whole card so the whole card is clickable. Hover/focus: underline thickens to 2px, the plane flies straight (level, no arc or trail) from FROM to TO and stays there, the arrow nudges right, and the ticket tips about half a degree (rotate −0.6°, soft ease over 0.35s) as if picked up off the counter. The border stays black and the shadow does not change (no colored border, no lift). Keyboard focus adds an indigo outline around the card. Reduced motion: no flight, nudge or tip.
  - Without a URL yet: the sentence is muted grey and not a link. Every featured card should have its case study page before launch.
  - Plane icon: Material Icons "flight" (Apache 2.0), rotated to point right, in ink. Used between FROM and TO on the boarding pass. Not an emoji.
- Passport (`components/passport.html` and `.css`): the homepage hero, styled as a passport data page. Indigo header bar with a five-color route stripe below it (one color per case study), 2px black border, 14px corners, the same 5px solid black shadow as the boarding passes. No FROM → TO line: that journey lives only on the boarding passes, so the passport stays about who Ji-Sook is.
  - Cover opening (`components/passport-intro.js`): on the first homepage visit in a session, a passport-sized closed booklet (portrait, 88:125, up to 280px wide; under half the screen on phones) settles in at the top and holds for about 1.3s. Cover, all in mint "foil" on indigo: name at the top, the JSY logo as the crest with a thin ring, "PASSPORT" and "Product design" under it, an e-passport chip symbol at the foot. Then, like reading a real passport: the cover opens like a book (1.1s), showing the inside cover (kept simple, since it is only seen for a moment: a fine mint security pattern and the crest, no text) and the photo page printed sideways; the open passport turns a quarter clockwise (0.85s) so the photo page reads landscape, inside cover above. The photo page holds an exact miniature of the real passport (a scaled copy; a simple drawing is the fallback). Then the real passport takes that page's place with no visible change and the whole scene zooms in like a camera (1.15s, ease in and out): the page and the booklet grow by the same amount, so the inside cover rides up and eases out of view while the photo page lands exactly as the static passport. No tilt and no fades on the content. About 5 seconds in all. Clicking the booklet opens it at once; scrolling or any key skips to the end. It does not play with reduced motion, on repeat visits in the same session, when a link points further down the page, or when the page reloads partway down. Decorative, hidden from screen readers.
  - Security print: a faint guilloche pattern (thin concentric circles at about 4% ink) behind the whole page. Keep it faint so text keeps full contrast.
  - Data fields: small uppercase labels (NAME, PROFESSION, EXPERIENCE, FOCUS) above the values, next to the photo.
  - Impact: the first field, under one inset 2px rule below the personal details. Big bold number (+56%, +4.9 pts, 35M, 4) followed by a short plain description; no category tags. Desktop: two columns (2 x 2), each number column only as wide as its widest number, 20px to the text, no dividers inside. Phones: one column with thin rules between rows. "pts" is read to screen readers as "percentage points".
  - Interests are six entry stamps, each in its own ink, tilted a few degrees, each with one detail of its own: framed with a plane (Mentorship), round seal with curved text (SXSW), dashed with stars (Solo travel), perforated postage edge with a monochrome Swiss flag (Swatch), two-ring oval with curved text (Piano), puzzle piece (Jigsaw). Stamps are real text in a list; seals and ovals are SVG with a screen-reader label. Wide screens: one row. Tablets: two rows of three. Phones: three rows of two. Each stamp opens a stamp postcard.
  - Machine-readable lines: two lines of small, muted fine print at the foot of the page (15px desktop, 12px phone, 10px smallest phones). They span the full width by running long and cutting off on a whole character at the edge. Decorative, hidden from screen readers.
- Stamp postcard (`components/stamp-postcards.css` and `.js`, content in `content/stamps.json`): one shared popover for every passport stamp. Every postcard keeps the same layout, so the writing side never shifts. Photos always show whole (no crop); any space around a tall or narrow photo is filled with a soft, light blur of the same photo (blurred enough that faces and details are not recognizable, at about 90% strength over white), never a flat color. Video posters fill the picture side using YouTube's widescreen thumbnail; playing switches the card to full-width 16:9. Hover eases the stamp straight with no bounce; click, tap or Enter opens the postcard over a dark overlay. Shared shell: colored frame, stamp, postmark, arrows, count, optional link and close button.
  - Picture variant (Solo travel, SXSW, Swatch, Piano, Jigsaw): uncropped photo or video on the left, handwritten note and label on the right. A playing video fills the card.
  - Letter variant (Mentorship): handwritten mentee quote on the left, "From" details on the right.
- Strengths row: three columns, each with a top rule and no numbers.
- From → To hero: below the intro, one rule above it, values cycle through pairs in `content/hero.json`. No CTA.
- Recommendation card (`components/recommendation.html` and `.css`): structure follows the cards on the current Squarespace site, visuals follow this system. Solid 2px black border, 12px corners, no shadow, 32px padding. Quote (17px) on top, then a 1px black divider inside the padding, then a round 48px headshot (initials on grey if no photo) with name (bold) and title (muted). Two columns on desktop, one on mobile.
- Section heading: medium weight, 40px on desktop, no top rule.
- Case study page (`templates/case-study.html`, `components/case-study.css`, content in `content/case-study-pages/`): the Swiss index template.
  - POV: color is the ticket, white is the work. The header takes that project's boarding pass color; the reading area stays a quiet mist tint, with images and cards on white. Do not color-block individual reading sections.
  - Header: a white ticket on the route color with no trim band (the background already carries the color). Main area: title, FROM ✈ TO, summary. Stub: Role, Team and Timeline as small print, with open notches at the tear line. The cover below is that case study’s own image from the original site, not the homepage card image. Transparent device mockups sit directly on the color with no frame; photos keep the black border. Phones: stub drops below and notches move to the side edges.
  - Sections: a narrow 176px rail holds the section name as a small tracked label (12px, indigo). Everything else shares one wide column with a single left edge. Hairlines separate sections.
  - Type steps: label, then 40px subheading, then body. All body copy is one size (18px desktop, 17px phone); do not enlarge opening paragraphs.
  - Blocks: text, subhead, list, image, gallery (two images side by side), video, cards and compare. Images and video sit on a white plate at full column width; tall or small images use the portrait option (natural size, up to 640px high). Case study images keep up to 2200px for sharp Retina display, with a 1100px version for phones (`name-1100.webp`); the build serves the right one. Images can have a small label above them (such as Initial Wireframe or Final Design) or a caption below. A video with no usable still shows a grey placeholder. Cards have the route trim and a line icon, no emoji; 2 or 4 cards use two columns, 3 use three.
  - Case study pages use the same 1120px width and 24px side padding as every other page, so the header, content and footer share one left edge.
- AI Lab page (`templates/ai-lab.html`, `components/ai-lab.css`, content in `content/ai-lab.json`): a field notebook. AI Lab is open-ended exploring, so it uses notebook pages instead of boarding passes (those are for finished trips with a FROM and TO).
  - Paper: warm off-white (#FFFEFA) with a faint indigo graph-paper grid. Each sheet is torn from a spiral notebook: a ragged top with the ripped binding holes, slightly uneven sides and bottom. No black border. Elevation: a solid, unblurred shadow 5px right and 5px down at 40% ink (the same offset as the boarding pass shadow, lighter), which follows the torn edge. It's drawn as a copy of the torn outline behind the paper, not a CSS filter, so it redraws cleanly while the page moves (a quieter cousin of the boarding pass shadow; it grows on hover, see below). Each sheet sits at its own small tilt (under 1.5°). The build draws each torn outline and tape tear from a seed, so every sheet differs but never changes between builds.
  - Title page: one wide torn sheet across the full width (like the case study ticket), title (56 / 56 / 32) and intro flush left. On the right, decoration only (hidden from screen readers): a small arrival card (Destination, Purpose, Length of stay, answered in handwriting) taped down at its top corners, with a magenta "Admitted" entry stamp inked over its bottom-right corner. Narrower screens: the card moves below the intro. Phones: it is hidden.
  - Notes: one torn sheet per entry, two columns on desktop, one on narrower screens. Pages in a row share one height: the photo centers in the free space and the title and link sit at the bottom. Top line in handwriting: "note 01" left (indigo), type right (muted). Then the photo with a white print border, tilted a few degrees and held by two strips of washi tape in that note's route color (coral, signal yellow, pink, periwinkle, lime, in order). Then the title (26 / 26 / 24) and the link sentence.
  - Washi tape: see-through route color (multiply), faint fibers and sheen, straight long edges and torn ends. Tape always holds something down.
  - The link sentence is the page's only link, stretched over the whole page. Every AI Lab link goes to another site (YouTube, LinkedIn), so it opens in a new tab and ends in an external link icon (Material Icons "open_in_new") instead of →. Screen readers hear where it goes and that it opens a new tab. Hover and focus: the page straightens to level and lifts a little (2px up and left) while its solid shadow grows to 7px right and 8px down at 40% ink, as if picked up off the table; the underline thickens and the icon nudges up and right; keyboard focus adds an indigo outline around the page. Reduced motion: only the underline changes. Links within the site keep the →.
- Global header (`components/site-header.html`, shared by every page): a full-width white bar with a 2px black bottom rule, pinned to the top while scrolling. At the top of the page it sits flat; once the page scrolls, a soft shadow (0 6px 16px, 14% ink) fades in so the header reads as an overlay above the content. This is the only blurred shadow on the site, allowed because the header is interface, not an object. Reduced motion: the shadow appears without fading. Navigation stays neutral so it separates cleanly from every section and project color. The JSY mark (indigo circle with mint outline, `assets/brand/`) sits beside the name as one home link and is also the favicon. Every link has a 32px-tall tap target. The header is identical on every page (same 1120px width and positions). The current page's nav link has a 2px ink underline (6px below the text) and is announced to screen readers as the current page; no color change, so the nav stays neutral. Phones: one slim row, with the mark standing in for the name (still read by screen readers).
- Footer bar: slim full-width indigo (#2F2F85) band at the bottom, white text. Minimal: 20px vertical padding, one line (15px, regular weight), then email and LinkedIn icons at 24 x 24, with 24 x 24 tap targets spaced 16px apart (meets WCAG 2.5.8), each with a readable name. Icon hover turns yellow; keyboard focus shows a white outline. Icons sit right after the line (not pushed to the far edge). Mobile: still one row, 13px text. Replaces the old large closing section and button.

- Cursor (`components/cursor.css` and `.js`, image `assets/cursor/jet.svg`, shared by every page): a small top-down jet in indigo with a white outline, drawn for the cursor (not the boarding pass plane). A normal cursor image pointing up and to the left; the nose is the click point. Mouse and trackpad only; touch screens are unchanged.
  - Jetstream: two thin parallel lines (1.4px, about 5px apart) in indigo at up to 30%, starting at the jet's tail and following the path in smooth curves. Each bit fades out within 0.6s; it only appears while moving. Moving up and to the left it streams straight out of the tail; in other directions it follows the tail's path, partly under the plane.
  - Clickable things (cards, links, stamps, buttons) show the usual pointing hand and the jetstream pauses, as if the plane has landed. Text fields keep the text cursor.
  - Reduced motion: the jet cursor without the jetstream.

## Tone
- Direct, confident, plain. Short sentences. No hype words.
- Warm where it counts: the values (FROM ambiguity TO clarity) carry the personality.

## Capitalization
- Page titles, section headings and case study card titles use initial caps (title case): capitalize every major word, e.g. "Recommendations from Senior Leaders", "Leave of Absence Request".
- Keep these lowercase unless they are the first or last word: articles (a, an, the), short conjunctions (and, but, or, nor), and short prepositions (at, by, for, from, in, of, on, to, with).
- Always capitalize nouns, verbs, adjectives, adverbs and pronouns (including "My", "Your", "Is").
- Not covered: body text, CTA sentences and the footer line stay in sentence case; small labels (FROM, TO, field labels, stamps) stay uppercase.
