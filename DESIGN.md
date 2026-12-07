# Design brief

How mohdshayan.com looks, and the rules that keep it that way. Read this before changing anything visual, and update it when a rule changes.

The rules come from two Instagram reels and from the decisions made while applying them to this site:

- **Reel 1**, [muhammadalim_s](https://www.instagram.com/reel/DgJsZRpztOv/): 20 tells that make a site read as AI-made, and 6 editorial steps that make it read as designed. Its point: removing all 20 tells only gets a site to "clean, still forgettable". The editorial steps are what give it a point of view.
- **Reel 2**, [charles.unemployed](https://www.instagram.com/reel/DgS-GIaSB0z/): 10 website effects that don't feel like AI slop. Two are used here.

In one sentence: a black stage with a silver name and one person standing in front of it, then plain, well-set pages; emphasis comes from size, weight and width, and the one yellow marks things and never decorates.

---

## Colour

Mostly black and silver. Greys carry secondary text and lines. One yellow: every heading in dark mode, plus five small marks.

### Tokens

Defined in `src/site.css` (`:root` for light, `html[data-theme="dark"]` for dark). Tailwind names in `tailwind.config.js` (`paper`, `panel`, `ink`, `body`, `muted`, `ondark` and the old `gold` and `cream` names) point at these.

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--paper` | `#eef0f2` silver | `#000000` black | page background, inputs |
| `--panel` | `#e1e4e8` | `#131517` | code, image wells, segmented controls |
| `--ink` | `#000000` | `#e8ebee` | headings, strong text, links |
| `--body` | `#23262a` | `#c3c8ce` | running text |
| `--muted` | `#5c6268` | `#8b9198` | meta lines, labels, captions |
| `--faint` | `#949aa1` | `#5d636a` | placeholders, separators |
| `--rule` | `#d5d9de` | `#25282c` | hairlines between rows |
| `--rule-strong` | `#a9afb6` | `#43484e` | input borders, table heads |
| `--focus` | `#000000` | `var(--signal)` | keyboard focus ring |
| `--heading` | `var(--ink)` | `var(--signal)` | headings, lead lines, row labels |
| `--btn-primary-bg`, `-fg`, `-hover` | `#000000`, `#eef0f2`, `#2e3236` | `#d8dce1`, `#000000`, `#bcc1c7` | primary buttons |
| `--stage` | `#000000` | `#000000` | the homepage stage |
| `--stage-ink`, `--stage-muted` | `#dde1e5`, `#8a9097` | same | text on the stage |
| `--signal` | `#ffd21f` | `#ffd21f` | the yellow, see below |

Surfaces that stay dark in both modes (the stage, the neural engine, the tools' result panels, the lightbox) use fixed values: silver `#dde1e5` for text and buttons, `#e8ebee` for the brightest figures, grey `#9aa0a7` for labels.

### Rules

- Black is `#000000`. Never a tinted near-black such as `#0b0b0b` or `#111` standing in for black.
- Silver replaces white for text, buttons and backgrounds. White stays only in translucent overlays on black (the dock's glass, hairlines) and where data or a file format needs it.
- The greys are cool, with a touch of blue, and never warm beige (tell 4). Take a new grey from the table rather than inventing one.
- The stage name is lit silver: a gradient from `#f6f7f8` through `#d8dbdf` and `#a2a7ad` to `#646970`, brightest where the key light falls.

### The yellow

`#ffd21f`, token `--signal`.

**Headings, in dark mode.** Every heading takes its colour from `--heading`, which is yellow in dark mode and black in light mode, because yellow on the silver background can't be read. That covers page titles (`.h2`), sub-headings (`.h3`, `.h3-serif`, `.card-title`), headings inside posts, the group headings on the blog and tools indexes, the lead line under a title (`.lead`), the labels in definition rows (`.rows dt`, such as "Running on" and "Education"), FAQ questions, chart titles, and the two fellowship lines under FRSA and FRGS. The homepage's left-column section titles (`.h-sec`: About, Experience, Philanthropy and the rest) stay silver, as do the big SHAYAN on the stage, the company lines under the Experience roles and tool results set in `.display-m`.

**Small marks**, in exactly these places:

1. The ring around the selected face in the homepage dock.
2. The speed line in the neural engine.
3. Digits the neural engine reads wrong: they fly through the tunnel on yellow.
4. Selected text: yellow behind black text, in both modes.
5. Keyboard focus rings on black: dark mode, the stage, the engine and the tools' result panels. On silver the ring stays black, because yellow on silver is too faint to see.

Beyond headings and these five marks, don't use it: not for body text, links, buttons, large fills, borders around content or hover states. A new mark has to point at something the visitor needs to notice; take an old one out rather than adding a sixth, and list it here.

### Colours outside the palette, on purpose

These carry data or state, so they keep distinct hues:

- Chart series in posts and tools (`--viz-1` to `--viz-4`: ink, blue, green, red) and the tools' share bars (`#4b89e6`, `#22987a`, `#bdbdbd`).
- Success and error (`--ok` green, `--bad` red), the password strength meter, and the colouring of digits and symbols in generated passwords.
- The QR tool's default colours (black code on white) and the white behind compressed JPEGs.

### Where colour is set

- `src/site.css`: the tokens, and the fixed values on the stage, dock, engine, result panels, lightbox and image compare slider.
- `assets/home.js`: the browser-bar colour while the stage is on screen, the tunnel's stars (`rgba(214,220,228)`), its digit tiles (silver `230,234,238`) and the yellow behind misread digits.
- `assets/site.js`, `scripts/build-pages.mjs`, `404.html`: the browser-bar colour (`theme-color`: `#000000` dark, `#eef0f2` light).
- `index.html`: the stroke of the engine's speed line, and the two fellowship lines (`color:var(--heading)`).

After changing any of them: `npm run build && npm test`.

---

## Typography

- Archivo, a variable font (width 62 to 125%, weight 100 to 900), for the interface, headings and the stage. Newsreader only for long-form blog prose. JetBrains Mono only for code.
- No display serif such as Instrument Serif (tell 12), and no italic or tinted accent word in a heading (tell 5). Emphasis comes from size, weight and width.
- Section titles: weight 760, width 116%, tracking -0.042em, line height 0.98.
- Sentence case for labels and buttons, and no all-caps eyebrow labels (tell 3). The one uppercase word is the stage's SHAYAN.
- Figures use tabular numbers.

## Layout

- A 12-column Swiss grid inside 90rem, with `--pad` side padding. From 1024px, a section's title takes columns 1 to 4 and sticks while its body runs in columns 5 to 12.
- Lists are ruled rows: definition rows, post rows, tool columns. No card around every block (tell 7) and never three icon cards in a row (tell 14). A border marks an actual boundary only: a tool panel, an input, a table.
- No section numbers (tell 9) unless the content is an actual sequence, such as steps.
- Leave space empty. The stage keeps about 60% of its area empty (editorial step 4).

---

## Reel 1: the 20 tells, and the rule for each

| # | Tell | Rule on this site |
|---|---|---|
| 1 | Arrows on every button | Buttons and links are words only. No `→` or `↗` added. |
| 2 | Little dots between words (interpuncts) | Meta lines use commas and words: "17 November 2025, 5 minute read, filed under DevOps & Cloud". No `·`. |
| 3 | Overusing eyebrows | No small label above a heading. Context goes in the heading or the line under it. |
| 4 | Cream backgrounds (often `#F4F1EA`) | No warm beige. Light mode is silver `#eef0f2`. |
| 5 | One italic word in the headline | A heading is one weight and one colour. |
| 6 | Sparkle icons | No sparkles anywhere, AI features included. |
| 7 | Everything in a card | Ruled rows and the grid; borders only at actual boundaries. |
| 8 | The word "quiet" | Not used to describe design or tone. The QR tool's "quiet margin" is the technical term and stays. |
| 9 | Numbered sections | No 01, 02, 03 markers. |
| 10 | Pulsing green dots | No "live" dots. The engine shows it is running with numbers that change. |
| 11 | Blurry glows behind the hero | No gradient orbs. The stage's only light is a key light with a direction and a falloff. |
| 12 | Instrument Serif | Not used. Archivo for display. |
| 13 | Coloured left borders | No thick bars on quotes or callouts. Quotes are set in italic. |
| 14 | Three icon cards in a row | Never. Write the points as rows or prose. |
| 15 | Pills above the headline | No "New" or "v2.4" badges. Tags are plain muted text. |
| 16 | The word "real" | Not as an intensifier ("real impact"). Only where it contrasts with something that isn't real. |
| 17 | Made-up stats | Only numbers that are measured or can be checked. The engine's numbers are measured on the visitor's device; the stage's corners hold facts. |
| 18 | Two-word sentences | No slogan fragments such as "Pure sound. Every moment." Write full sentences. |
| 19 | Sections fading on scroll | No scroll-triggered entrances. Content is simply there. |
| 20 | Dithered photos | Photos stay photographs. No dither or halftone filters. |

## Reel 1: the 6 editorial steps, applied to the homepage stage

1. **Monumental type scale.** One bold typeface, edge to edge: SHAYAN in Archivo 900 at 125% width, sized with container query units (`calc(100cqi / var(--name-k))`). `--name-k` is 5.49 on desktop, 4.54 below 1024px (at 100% width) and 3.36 below 640px (at 72% width).
2. **Image over text: break the z-axis.** The portrait cutout stands dead centre, in front of the name.
3. **Studio light, real shadow.** One key light, a soft box above and left of frame (`.stage-light`), falling off towards the floor, and the figure's own shadow thrown down and right, visible where it lands on the letters.
4. **Swiss grid, 60% empty space.** Four facts pinned to the corners (Based in, Building, Studied, Fellow of) and nothing else on the stage.
5. **Liquid glass control dock.** One frosted dock holds the only controls: the two faces, Work, Email me.
6. **One living hero moment.** The liquid reveal is the only motion on the stage.

The reel's recipe, in short: a cutout over giant type, with 60% negative space.

## Reel 2: the 10 effects

| # | Effect | Here |
|---|---|---|
| 1 | Liquid cursor reveal | **Used on the stage.** The pointer wipes through to the second portrait in a liquid blob; the dock's faces do the same wipe on touch screens. |
| 2 | 3D page flythrough | Not used |
| 3 | Object click momentum | Not used |
| 4 | Particle disintegration | Not used |
| 5 | Genie scroll | Not used |
| 6 | 3D product flip | Not used |
| 7 | Hyperspace tunnel | **Used on the neural engine.** Each digit the network reads flies past, and the flight speed follows the measured rate on a log scale. |
| 8 | Clip-path reveal | Not used |
| 9 | Cylinder carousel | Not used |
| 10 | Agentic build | Not used |

Rules for effects:

- At most two, both on the homepage, and each shows something true: the reveal shows the other portrait, and the tunnel's speed is the visitor's own measured inference rate.
- None on other pages.
- Each has a still fallback. Without WebGL, or with reduced motion, the stage shows the photograph and the dock still swaps it, and the tunnel stops.
- To add an effect, take one out.

The reel's caption credits its examples to @offbrand.studio, @lando, @shopify, jhey.dev, @lusionltd, igloo.inc, @synchronized.studio, @manayerbamate, joshpuckett.me, @metalab, outpacestudios.com, @sahirveerancheri and joelcalifa.com.

---

## Motion

- At most one orchestrated moment per page: the stage's reveal. Otherwise motion only answers an action: the drawer opening, the dock's wipe, the image compare slider.
- No fade or slide entrances, and no hover animation on every card.
- `prefers-reduced-motion` turns all of it off.
- The neural engine runs only while its section is on screen and the tab is visible.

## Copy

- Plain verbs, active voice, sentence case. A button says what happens: "Email me", "Pause", "Copy link".
- Facts only: no invented numbers or claims. Dates are written "17 November 2025".
- Full sentences. No slogan fragments and no alliterative triplets such as "Engineering, Enterprise & Empathy".
- Avoid "quiet" and "real" as filler (tells 8 and 16).
- No em dashes in interface copy; use a comma, a colon or a new sentence.

## The homepage stage, in the code

- Markup: `index.html`, `section#home.stage`. Styles: `src/site.css`, "Homepage stage" and "The dock". Script: `assets/home.js` (the WebGL reveal, and the neural engine below it).
- Portraits: `assets/hero/shayan-a-1400.webp` and `-800` (jacket), `shayan-b-*` (sunglasses), and `face-a.webp` and `face-b.webp` for the dock. Both portraits share one 913 by 1400 frame, aligned on the eyes, so the reveal lines up. Any recut has to keep that alignment.
- To clean up a cutout's edge by hand: `npm run hero:touchup` (see the README).
- Neural engine: `assets/engine/digits-mlp.bin` and `cpu-worker.js`, with the WebGPU path in `assets/home.js`.

## Before shipping a visual change

1. Check it against the 20 tells. A quick search for the characters: `grep -rn --include=*.html --exclude-dir=node_modules "·\|→\|↗\|✨" .`; the arrows in the tools' "input → output" examples are content and stay. Then read any new copy for "quiet", "real" and fragments.
2. Yellow only on headings in dark mode and the five marks above.
3. Light and dark mode, on desktop and on a phone.
4. Reduced motion.
5. `npm run build && npm test`.
