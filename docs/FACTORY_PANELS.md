# The Factory tab: stores, data lines and the info panel

Operon `docs/PROJECT_DECLARATIONS_PLAN.md` D4. The picture answered "what is in this project"; it did not
answer "how do the flows work together" or "what is the thing in the middle". Three changes.

| | Before | After |
|---|---|---|
| Where it is | a button in the Flow canvas bar | **Factory**, the first tab of the Flow section; a project opens on it (it remembers if you left it on the editor) |
| The middle | "Core" | "Shared — what the flows have in common": shared blocks, resources, and now **stores** |
| How flows cooperate | not shown | a store is a part in the middle; each flow that reads or writes one has an amber line to it, and the light on the line runs the way the data goes |
| The card | name, counts, lists | what it is (its own description), who it gets data from, who it passes data to, what it reads and writes, how work comes in, what it is built from |

```mermaid
flowchart LR
  news_flow -- writes --> news[(news)]
  research_flow -- writes --> news
  market[market_flow · 13 jobs] -- writes --> news
  news -- read by --> pages_flow
  news -- read by --> review_flow
```

That is the `news` store of mr-finance as its card lists it: written by, read by, with the ops that do it.

## The card, by kind

- **Flow**: purpose (first paragraph of the `@graph` docstring) → *Gets data from* / *Passes data to* (the
  flows and jobs on the other side of its stores, with the store names) → *Reads* / *Writes* → *Comes in
  through* (services and jobs, each with its description) → shared blocks → resources.
- **Store**: its `[stores.<name>] description` → *Written by* / *Read by*, each row with the ops.
- **Shared block**: the op's description → the flows that use it.
- **Resource**: what a resource is → the flows that need it.

## Code

- `operonx_studio_toolkit/extract.py`: `_job_nodes` — a job whose graph is in no service is walked too, so a
  job that seeds a store is its writer; jobs that run one graph are one entry, named after the graph.
- `static/factorymodel.js`: `stores` (`t:<name>`), `writes`/`reads` links, descriptions on flows, doors and blocks.
- `static/factory3d.js`: the store part, the `data` strand, the card (`describe`).
- `static/factory.js`, `project.html`, `factory.css`: the Factory tab; the one warm colour (`--fx-sig-store`).

## Where the card is, and lines

- The card is the side panel's **Inspect** tab (`#fx-inspect`, beside the op inspector), not a box over the
  picture: a selection opens the panel the way a click on an op does, Esc lets it go, and the assistant is the
  tab next to it. What was picked slides out from under the panel.
- A **line can be clicked** (`pickLine`): its card says what kind of connection it is and lists what is at its
  far end — for a data line, the stores written and read, with the ops that do it.
- A store that only jobs use stands in the middle too, without a line; its card lists the jobs.

## Clear glass (Flow section)

The owner's reference: glass you can see through, drawn by its edge. On the Flow section (the picture and the
editor) the studio's panes change from frosted to clear — `factory.css`, last block:

| | frosted (before) | clear (now) |
|---|---|---|
| tint | nearly opaque | 20–34% dark; 50% where nothing is blurred (no GPU), 66% for the side panel's running text |
| blur | 6 / 10 / 24 px | 2 / 5 / 8 px |
| edge | one rim line | bright upper rim, hairline all round, a fainter line below, a slanting sheen |

A name on the picture that falls under the side panel steps back, so it does not read through the text.
Not done: the bending of what is behind the glass (refraction). In a browser that is an SVG displacement filter
on the backdrop — Chromium only, and redone on the CPU for every frame on a machine with no GPU.

**A little blur, at rest only.** With no blur at all the picture under a pane competes with its text. On a machine with no
GPU a blurred pane costs nothing while what is behind it stands still, so: `fx-rest` (factory3d.js, 320 ms after the last
move) turns on `blur(1.5px)` for the rail, the flows list and the side panel; any move turns it off; the sparks are clipped
out from under the panes, so nothing behind them changes at rest. Measured on the software renderer: 60 frames a second at
rest with and without it. Names under the flows list step back like those under the side panel.

**Every page.** The clear-glass tokens moved from `factory.css` (Flow section only) to the last block of
`studio-dark.css`, on `body`: the bar, the rail, the side panel, the page panes, the home page's cards. Menus keep more
tint (40%) because they open over running text. `factory.css` keeps only what belongs to the picture (the unblurred tint,
the blur at rest, the names). On the other pages the change is mostly the lit edge: their backdrop
(`canvas-bg-dark.webp`) is nearly flat, and clear glass shows only what is behind it.

**The backdrop.** Clear glass shows only what is behind it, and `canvas-bg-dark.webp` was made quiet on purpose (a graph
runs over it). So the pages get their own: `backdrop-dark.webp` — the operonx glyph large and lit in the lower right,
the lavender glows about doubled, the centre still calm (`docs/img/canvas/backdrop.html?m=dark&g=lit`, 2560×1440, 45 KB).
The flow canvas keeps the quiet one; the Factory picture has its own ground.

**What was still solid.** The ask bar (its own rule outranked the glass list), the home page's composer, starter
buttons and project buttons (they lie straight on the backdrop, in no pane), the flows find box, and the chosen row
(`--accent-soft` was an opaque `#231e38`; on glass it is lavender at 17%). All in the last block of `studio-dark.css`.

**The backdrop, second version (the owner's): the cosmos.** `backdrop-dark.webp` is now deep space with one figure in it:
a DNA double helix as the backbone; an arch springing from it and returning to it; five junctions evenly spaced on the
arch, operonx-glyph constellations seated at them; three ribs falling from the arch onto three lit points of the backbone
(the middle one runs on through it to a node below); a faint inner arc and a faint keel. Lines pass behind what they
join: the network is drawn on its own sheet, cut away along the strands and over each constellation's footprint, and
laid down first. Drawn by `docs/img/canvas/cosmos.html` (canvas 2D, seeded; open it and save the canvas as WebP,
2560×1440, 264 KB). On the home page the arch's crown and middle rib run behind the centre column.


**The backdrop, third version (the owner's): the night sea and the word.** Over the cosmos above, untouched: a plain
near-black ink gradient laid on with `screen` (it lifts only the dark; the first deep navy mixed with the lavender into grey, and violet tinted the whole studio purple; no shapes, which read as
brush strokes), and the word *operonx* in lavender star dust (gold was a second colour in the sky) as wide as the sky — Charmonman, each letter its own size, lean
and height, faint enough that it is seen only when the whole picture is. Stars are left out wherever a strand or the
arch runs, and the eight accent stars that burst like the helix's nodes stay 150 px clear of them. Drawn by
`docs/img/canvas/sea/sea.html` over `backdrop-base.webp` (the second version) — `python render.py sea.html out.png`,
then save as WebP .86 (2560×1440, 218 KB) — and `soft.py` makes `backdrop-dark-soft.webp` from it (blur 8, saturate
165%, as the live glass would). A page of text tints the picture by .50 (`--glass-page`; .68 read
as too dark), home's middle shade by .45. Home shows the full picture; every framed page lies on a quieter copy, `backdrop-dark-dim.webp` (`dim.py`: colour .7, every light above luminance .2 kept at 40%, so the stars and their glow are texture behind the text; its soft copy `backdrop-dark-dim-soft.webp` from `soft.py`). Rejected on the way: letters filled with dust (dirty), a small constellation word on the
arch (looked assembled), glowing clouds in the sea (smeared), a bright core along every stroke (too even).

**Back to the second version (the owner's, 2026-11-30).** The sea and the word are gone: `backdrop-dark.webp` is the
cosmos again, byte for byte `docs/img/canvas/sea/backdrop-base.webp` (257 KB). Tried and dropped on the way: a lens-blur
close-up with only the word sharp, the word moved to the top, the arch drawn lower to clear it; the word kept fighting
the arch or the home title. `sea.html` stays as the record of the third version and no longer makes the shipped file.
Home shows the full cosmos; every framed page lies on a quieter copy than before, `backdrop-dark-dim.webp` (`dim.py`
defaults: colour .6, every light above luminance .16 kept at 30%), and `soft.py` makes both soft copies.

**Only the arch and the helix (the owner's, 2026-11-30).** The ribs, the inner arc, the keel, the orbit ring and the nine
small stray constellations are gone: they broke the picture up and littered the screen. What is left: the DNA helix with
its lit points, one arch springing from it and coming back to it, and the four constellations seated on the arch.
`cosmos.html` now draws exactly that (`ARCH0.cx` 1520 — the shipped picture since #223 was rendered at 1520 while the file
said 1250; the arch's left foot drops straight to the helix, its right end lies on it). Saved as WebP .86 straight to
`backdrop-dark.webp` (156 KB); `dim.py` and `soft.py` remade the other three. `sea/backdrop-base.webp` stays the record of
the second version that `sea.html` drew over.

**The brain (the owner's picture, 2026-12-01).** `backdrop-dark.webp` is now the owner's picture: a brain in a plexus on
black, the brain right of centre (75.5% across). `docs/img/canvas/brain/make.py source.png out.webp` turns its blue to the
brand lavender (hue 252°, saturation ×.78, light ×.7), fades the top and bottom edges into black and centres it in
2560×1440 (195 KB); `dim.py` and `soft.py` remade the other three as before. The source is 1888 px wide, so on a screen
wider than that it is enlarged; a sharper file would need a source of 2560 or more.

Home is laid out to it from 1100 px up: **two zones of the same width, centred on 25% and 75% of the screen**. Projects
on the left, the assistant (its heading and one prompt box) on the right under the brain, and the picture is shifted so
the brain's centre sits on the 75% line. What holds the two together is one bottom line: the project card stretches down
to it whatever the count (1, 3 or 100 — it scrolls inside), and the prompt box ends on it. The list shows the five most
recently opened, with `All N projects` under them. Sending a message gives the conversation the whole screen: the home
page under it is put away (`body.page.ax-focus main.home`) and the stage lies on the dim copy. Below 1100 px the page is
one column as before, the assistant reduced to its heading and box once there are projects. The team and login pages keep
the centred picture under the even tint.

## Backdrop polish (after the owner's look at the live pages)

- **The three spheres are gone.** Under glass they were dim discs nobody could name. `cosmos.html` no longer draws them.
- **A page of text is darker.** `--glass-page` went from a .30 to a .50 tint, then to .68 (#229): at .50 the backdrop's bright nodes still sat behind the words in the lower right of a page (the Prompts samples). Bars and panels keep the clear glass.
- **Home has a shade down the middle.** The arch and the backbone cross exactly where the column of text is. Moving the figure right was tried and was worse (a constellation landed behind the title), so the figure stays and `body.page` gets a soft dark band behind the column, clear at the sides.
- **The Factory keeps its own ground.** A sheet of fog over the cosmos was tried (#223) and taken out again: with little blur the backdrop's fine lines fought the cables, with more it was a smear. The picture is busy enough to want a plain ground.

## No GPU: the glass is drawn beforehand

The owner found every page slow to come up. Server and network were not it (a project opens in 1.7 s on the box, static files under 1 s through the tunnel). Drawing was: on a software renderer a live blur (`backdrop-filter`) is recomputed every frame.

| page | live blur | blur off | baked (now) |
|---|---|---|---|
| home | 19 fps | 61 | 60 |
| Services | 10 | 61 | 60 |
| Flow canvas | 29 | 56 | 56 |
| Factory | 50 | 60 | 53 |

The fixed backdrop and the shadows cost nothing. So where there is no GPU — `data-gpu="soft"` on `<html>`, asked of WebGL once by the head script and kept in `localStorage["ox:gpu"]` — nothing is blurred live. Pages of text, the bar and the rail lie on `backdrop-dark-soft.webp`, a 12 KB copy of the backdrop blurred once (`fixed`, so it lines up with the backdrop behind): the same look, only loaded. Menus are nearly solid. With a GPU nothing changes. To re-ask after a hardware change: remove `ox:gpu` from localStorage.
