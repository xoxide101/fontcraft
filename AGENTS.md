# AGENTS.md — notes for coding agents

FontCraft is an offline font studio that runs in the browser: draw glyphs,
import `.ttf`/`.otf` fonts, set spacing and kerning, preview, and export
`.ttf`, `.woff` and `.woff2` (or send the font to the Craft Fonts store).
The **Library…** dialog browses the FontLib fonts and emoji packs (from the
FontCraft app for Android, `RipperHybrid/FontCraft`) and imports fonts; it
needs a network link, so it loads only when the user opens it. The **Element**
menu and ribbon group (FontForge's Element tools: Transform, Add extrema,
Cleanup glyph, Correct direction, Validate font) live in `js/clean.js` and
work offline. The Shift-style studio tools (Build 11: Snap to metrics and
points, Handle angle and length, Outlines list, Copy / Paste outline,
Languages, Appearance themes) live in `js/snap.js`, `js/langs.js`,
`js/curve.js` and `js/app.js`. The font manager studio tools (Build 12, from
ZFontManager: command palette, specimen sheet PNG export, character map, and
accent colour and interface font) live in `js/palette.js`, `js/specimen.js`,
`js/style.js` and `js/app.js`. The font manager utility tools (Build 13,
from Font Manager: font categories, Font properties dialog, character map
language filter) live in `js/classify.js` and `js/app.js`. The Typestash
library tools (Build 14, from Typestash: preview presets with script
samples, the Scripts coverage list and glyph details in the character map)
live in `js/scripts.js` and `js/app.js`. The font set tools (Build 15, from
FontWizard: project Backups, preflight Checks in Font properties, Copy
characters from the source font) live in `js/backup.js`, `js/preflight.js`,
`js/sourcecopy.js` and `js/app.js`. The Font Manager metadata tools (Build
16, from Font Manager: licence type and extra source font facts in Font
properties, and the character map search by character, code point or glyph
name) live in `js/fontinfo.js`, `js/cmfind.js`, `js/sfnt.js` and `js/app.js`.
The ZFontManager organize and compare tools (Build 17, from ZFontManager:
tags, favorite star and notes on each family with Export and Import data,
the compare view for two to four fonts, and the Copy buttons for the family
and PostScript names in Font properties) live in `js/organize.js`,
`js/compare.js` and `js/app.js`.

The tuna-fonts collection, category and feature tools (Build 18, from
tuna-fonts: `.ttc` / `.otc` collections opened face by face, the automatic
category of the source font and its OpenType features from GSUB in Font
properties, and dropping a font or a project on the window to open it) live
in `js/collection.js`, `js/category.js`, `js/sfnt.js`, `js/fontinfo.js` and
`js/app.js`.
The Typestash pairing and compare tools (Build 19, from Typestash: View › 
Pair fonts… sets a heading font with a body font, with Suggest and Swap roles;
the compare dialog adds the Rows and Overlay views and metric bars; and four
more Appearance themes: GitHub Light, Tokyo Night, Catppuccin Mocha, Rosé Pine
Dawn) live in `js/pairing.js`, `js/compare.js` and `js/app.js`.
The mtpFontManager app font tools (Build 20, from mtpFontManager: View › App
font… sets one font for the whole app, a font for each of the nine weights, a
weight for each of the eleven text styles, and the Dynamic Type content
sizes) live in `js/appfont.js` and `js/app.js`.
The yunatype QuickLook tool (Build 21, from yunatype: View › QuickLook… is
a large preview of one font at a time, with sample text and presets, the
weights of the family, the character set and details, and the arrow keys
move through the fonts and the weights) lives in `js/quicklook.js` and
`js/app.js`.
The UFO package tools (Build 22, from FontForge: the ribbon UFO button and
File › Export UFO (.zip) write a UFO 3 package of plists and one `.glif` per
glyph; File › Open… reads a UFO zip, stored or deflate, as the project)
live in `js/ufo.js`, `js/zip.js` and `js/app.js`.
The direct-editing and built-in font tools (Build 23: shape anchors and
whole-shape dragging, smooth-point tweaks, the View › Grid reference grid,
crisp device-pixel canvas drawing at 2×/3×, and the built-in Hack styles for
Load, Reference and QuickLook trials) live in `js/curve.js`, `js/view.js`,
`js/builtin.js`, `js/builtin/hack-*.js`, `js/quicklook.js` and `js/app.js`.
Default fonts load their data script (`js/builtin/<id>.js`, base64 of the
TrueType file) on demand; nothing comes from the network.
The Unicode range and picture-to-glyph tools (Build 24: Add characters
with codes, ranges and 19 block chips; 4,096 glyph slots; `uniXXXX` and
`uXXXXX` glyph names; Image to font with one picture per character or a sheet
cut into cells) live in `js/unicode.js`, `js/imgfont.js`, `js/model.js` and
`js/app.js`. The tracer stays in `js/trace.js`.
Image to font opens from the ribbon (#imgfont-btn), the start screen (#start-imgfont) and File (Build 25), all through openImgFont.
Build 26 (UI details): `.glyph-group h3` has no uppercase transform, so the lowercase group reads `a–z`; `loadBuild` sets `#build-rev` to ` · Build N` (the same number as `#status-build`); the top pill reads `Works offline` in muted colors.
Build 27 (Windows 11 look, window controls and the center stroke line): `js/stroke.js` (`FontCraftStroke`: `skeleton(contours, { resolution })`, `stats(paths)`, `pathLength(points, closed)`) draws a smooth center line through the middle of every stroke of a glyph — nonzero fill raster, Zhang-Suen thinning, spur pruning, endpoint extension to the fill edge, RDP + Chaikin ×2 + RDP, whole font units. `js/app.js` (`?v=29`) draws it in the accent colour with a paper halo and the label `Center stroke` under the shape preview (`state.showStroke`, saved as `stroke` in `fontcraft.ui.v1`; ribbon `#stroke-btn`, View › Center stroke line, `S`; hidden while a glyph-changing drag runs; `strokeCache` keyed by picked glyph and `strokeVersion`, bumped by `refresh()`). The top bar is a title bar (`#titlebar`: `.brand`, `h1`, `.title-sep`, `#project-name`, `#palette-btn`, `.pill`, `#build-rev`, `#win-min`, `#win-max`, `#win-close`); `setWindowState('min' | 'closed' | 'open')` hides `#app` and shows `#desktop` (`#task-app`, `#desk-icon`, `#task-clock`); `toggleMaximize` uses the Fullscreen API; the ribbon collapses with `#ribbon-collapse` or `Ctrl+F1` (`state.ribbonOpen`, saved as `ribbon`); `#zoom-slider` (25–800) sets the zoom; `updateInspector` sets `document.title` to `<family> — FontCraft`. The light and dark tokens are Windows 11 colours with the Segoe UI font stack first.
Build 28 (center stroke follows the pen): `js/stroke.js` reads the skeleton as a graph — junction clusters joined across short bridges (4.5 × the half stroke width) act as one point, arms at a junction pair straightest-first (≥ 66°), corners split chains (square corners end a stroke when the part has a junction, pointed corners stay, a ring with two square corners is cut for D), the direction rules start a cornered stroke at its left end and a smooth stroke at its top end, closed loops run counter-clockwise from the top, and strokes sort into writing order (dots last); `5`, `J`, `j` start high through `skeleton(contours, { char })`. Tiny chains (≤ 4 cells) are dots. `stats` reports `strokes` (was `lines`). `js/app.js` (`?v=31`, `js/stroke.js` `?v=29`) passes `{ char }`, draws numbered start discs (accent, paper ring, 5.6 px radius, 9 px bold number) and the label `Center stroke · writing order`; the flash says `N strokes · L units through the middle, in writing order. Numbered dots mark where each stroke starts.` Tests 364 (`stroke` 16).
Build 29 (lines trimmed where they meet): `js/stroke.js` (`?v=30`) — junctions joined by a short bridge merge only when every arm at the merged node pairs straight through (`CROSS_PAIR` 2.6 rad: x, X, &, $, the waist of 8); a bridge that is part of one line (stem of a, arm of K, leg junction of k) leaves the junctions apart and the bridge is an ordinary chain. Arms at a junction pair greedily (most opposite first, `MIN_PAIR` 1.15 rad) with the direction read `ARM_CELLS` = 18 cells along the chain. In a part with junctions a pointed corner joins only below `CROSS_TURN` (2.25 rad; flag of 1, corner of 4); a sharper point trims both lines there (apex of A: left diagonal, right diagonal, crossbar = 3 strokes). A straight stroke that ends at a corner node starts at its left end (diagonals of A). Results: A 3, a 2 (stem + bowl, bowl starts and ends on the stem), K 3, k 3, y 2, 8 1 closed, X/x 2, 4 2, B 3, 1 2. Tests 365 (`stroke` 17).
Build 30 (two lines: true shape and follow): `js/stroke.js` (`?v=31`) takes `line: 'follow'` (default `'shape'`). In follow mode: a corner in a part with junctions joins from `FOLLOW_TURN` 1.65 rad (e is one stroke) and a stroke may close a loop back at the junction where it ends (the repeat rule); a junction with three arms where a short dead-end arm (≤ `CUSP_CELLS` 40 cells) leaves opposite (`CUSP_TURN` 2.09 rad) to two arms that leave together (≤ `CUSP_OPEN` 1.75 rad) is a cusp (the middle of 3): the stroke that goes out along the cusp is merged with the stroke that starts at the junction, out to the tip (carried to the fill edge) and back, and the turn is put back at the edge of the ink after smoothing; a smooth stroke that grows out of another stroke starts at the junction end unless its free end is the top end (in the upper half above the junction: the shoulder of r starts at the stem; the stem of T, the arms of K and y, the arches of h, n, m, the top of 6 and the hooks of 9, Q, & stay). Hack: the follow line differs from the true shape line on e (2 → 1 stroke), 3 (2 → 1 stroke) and r (arch direction) only; the true shape line is identical to Build 29. `js/app.js` (`?v=32`) adds `state.strokeLine` (saved as `line` in `fontcraft.ui.v1`, default `'shape'`), `setStrokeLine('shape' | 'follow')`, the ribbon select `#stroke-line` (`True shape`, `Follow line`; a change turns the line on), View › `Line: true shape` / `Line: follow (calligraphy)`, the `strokeFor` cache key includes the line, the canvas label `Follow line · writing order` and the flash `Follow line on: … in writing order: the pen path to follow with a brush or nib.` and `Follow line off.`; `strokeOnFlash()` and `strokeLabel()` hold the texts. Tests 366 (`stroke` 18).
Build 31 (art layer and Layers panel): `js/model.js` (`?v=5`) keeps an optional `glyph.art = { name, visible, line, strokes }` (`cleanArt`: name ≤ 40 chars, default `Art`; visible default true; line `'shape'` or `'follow'`; at most 128 strokes × 2048 points, ints clamped to ±16384; dropped when it has no stroke; `glyph.art` is absent otherwise, so older projects are unchanged). Export (`ttf.js`, `woff.js`, `ufo.js`, `send.js`) reads only `contours`, and `glyphBounds` ignores art. `js/app.js` (`?v=34`) adds `glyphArt`, `copyLinePaths`, `applyLineToArt` (`Apply line`: `mutate` sets `target.art` with a copy of `strokeFor(glyph)`; one Undo step), `refreshArtFromLine`, `removeArt`, `toggleArt`, `toggleOutlines`, `updateLayersPanel`; the line is live until the letter has an art layer, then the art layer strokes are drawn (when `state.showStroke` and `art.visible`, also during drags) with the label `Art layer · writing order`; `toggleStroke` also turns the layer on, `setStrokeLine` flashes `… selected. Use Refresh in Layers to copy it into the art layer.`; `state.showOutlines` (session only) hides outlines, points, handles, anchors, picked shape and reference ghost. `index.html`: Layers block `#layers-block` first in the Inspector (`#layer-outlines-eye`, `#layer-art-eye`, `#layer-apply`, `#layer-refresh`, `#layer-remove`, `#layer-hint`), ribbon `#layer-apply-btn`, View items `art-apply`, `art-refresh`, `art-remove`, `outlines`; CSS `?v=27`. Tests 369 (`model` 25).
Build 33 (flare and curl ends for the brush): `js/brush.js` (`?v=2`) adds `flare` and `curl` (whole percents, 0 to 100; `DEFAULTS` 0 / 0, `LIMITS` 0…100) to `cleanOptions`. At each open end of a stroke `endSwash` builds a 26-sample tail from the end point along the outward tangent: it turns toward the nib edge direction `u` with `dot(u, t) >= 0` by `toNib + curl × 2π × 0.95` (log spiral that closes up: heading `theta0 + s × total × ln(1 − 0.72u) / ln(0.28)`), width `wJoin × (1 − u)^0.85 × (1 + 1.1 × flare × sin(π × min(1, u / 0.85)))` clamped to 1.6 × the turning radius, length `width × (0.35 + 3.0 × flare + 4.2 × curl)` capped at half the stroke length; the stroke meets the tail at `joinF = 0.28 + 0.72 × (1 − curl)` of its width instead of the 0.12 tip. Closed strokes and dots ignore flare and curl. `js/model.js` (`?v=7`): `cleanBrush` keeps `flare` and `curl` (0…100 int, defaults 0 / 0). `js/app.js` (`?v=36`): `state.brush { nib, width, thin, flare, curl }`, sliders `#brush-flare`, `#brush-curl`, flash `…, flare N%, curl N%` when not 0, `made` brush carries both. `index.html`: two more Brush rows, Build 33. No CSS change (`?v=28`).

Build 34 (card behind the letter for the art layer): `js/card.js` (`?v=1`, `FontCraftCard`, new 44th script) — `card(box, { pad, radius, border, pattern })` takes the bounds of the outlines `{ x0, y0, x1, y1 }` and returns closed filled paths `[{ closed: true, fill: true, points: [{ x, y }] }]`. The inner rectangle is the bounds plus `pad`; the frame sits outside it (`border` wider, corners rounded by `radius`, `ARC_STEPS` 5 samples per corner); the frame is one ring path (outer loop counter-clockwise + inner loop clockwise, `roundedRect`), so it fills with a hole. The pattern (`stripes`: horizontal bars `cell / 2` tall one cell apart; `dots`: a `cols × rows` grid of 12-point discs of radius 0.22 × cell; `checks`: one square in two of a gingham board, gap 3) is cut to the rounded inner rectangle (`insetAt` for bars, `insideRounded` for dots and checks); `cell = max(24, round(min(w, h) / 7), ceil(sqrt(w × h / 96)))` keeps at most ~96 pattern cells (under the 128-stroke limit). `DEFAULTS { pad: 80, radius: 60, border: 24, pattern: 'stripes' }`, `LIMITS { pad: [0, 300], radius: [0, 240], border: [0, 80] }`, `PATTERNS ['none', 'stripes', 'dots', 'checks']`, `cleanOptions`; a box with no size or a card with `border: 0` and `pattern: 'none'` returns `[]`. `js/model.js` (`?v=8`): `cleanCard` keeps `pad` 0…300, `radius` 0…240, `border` 0…80 (ints, defaults 80 / 60 / 24) and `pattern` (default `'stripes'`); `cleanArt` keeps `style: 'card'` with `card`. `js/app.js` (`?v=37`): `state.card { pad, radius, border, pattern }` (saved as `card` in `fontcraft.ui.v1`), `cardOptions`, `setCard`, `applyCardToArt` (`Card to art layer`: `Card.card({ x0: b.xMin, y0: b.yMin, x1: b.xMax, y1: b.yMax }, opts)` → `art = { name: 'Art', visible: true, line: 'shape', style: 'card', card, strokes }`, one Undo step), `refreshArtFromLine` redraws a card layer with its stored card, `drawArtFills` helper (filled paths, nonzero, accent 0.86, paper keyline 1.2 px) also draws the card behind the outlines, `artFlash` / `artLineName` / `updateLayersPanel` know card layers (`Art · Card · N shapes`, flash `Card drawn in the art layer around the outlines: 1 card · pad P units, corner R, border B, stripes. The outlines are unchanged.`, canvas label `Art layer · card`). `index.html`: Layers Card block (`#card-pad`, `#card-radius`, `#card-border`, `#card-pattern` with `#card-*-out`, `#layer-card`), ribbon `#layer-card-btn`, View `art-card`, script `js/card.js?v=1`, CSS `?v=29`; Build 34. Tests 386 (`card` 6, `model` 27).

Build 35 (icons and the right-click point menu): `js/icons.js` (`?v=1`, `FontCraftIcons`, 45th script) — `ICONS` (47 names → inner SVG on a 16 × 16 grid, `currentColor` stroke 1.4), `NAMES`, `svg(name, className)` → the `<svg class="btn-ico" …>` string or `''`, `apply(root)` → puts the icon of every `[data-ico]` element before its label (skips an element that has one, skips unknown names, returns the count; 0 without a DOM). `index.html` has `data-ico` on 86 buttons (no inline SVG) and `#point-menu`; `js/app.js` (`?v=38`) calls `Icons.apply(document)` at start. `js/pointmenu.js` (`?v=1`, `FontCraftPointMenu`, 46th script) — `KINDS` (`node, handle, anchor, curve, shape, empty`), `title(hit, info)` (`Point 4 · outline 1`, `Handle 2 · outline 1`, `Shape 2 · anchor`, `Outline 1`, `Shape 1`, `Glyph A` / `Canvas`), `items(hit, info)` → rows `{ cmd, label, key?, hint?, disabled? }` and `{ sep: true }`, `COMMANDS`. `js/app.js`: `hoverHit`, `hoverOptions`, `hitAnchor`, `hitCurve` (adds `dist`), `hitAt` (point or handle first; the outline line wins when `curve.dist × view.scale + 2 <` the distance to the point; then anchor, line, inside of a shape), `sameHit`, `openPointMenu`, `closePointMenu`, `onCanvasMenu` (`contextmenu` on the canvas), `pointMenuInfo`, `runPointCommand`, `deleteNodeAt` (finds the node by place in `Curve.normalize` before `Curve.deletePoint`, so implied on-curve points are safe; the Delete point tool calls it too), `convertNodeAt`, `addPointAt`, `deleteShapeAt`, `nodeIsSmooth`. Hover ring drawn in `drawGlyphCanvas` after the points (r 9 point, 6.5 handle, 11 anchor, 7 dashed line); the cursor is `pointer` over a hit; `#point-menu` closes on Esc, a click outside, a wheel turn, a mouse press, `refresh()` and a tool or character change. CSS `?v=30`: `.btn-ico`, `.btn:not(.icon):not(select)` inline-flex with gap 5, `.ctx-key`, `.ctx-head`, `.ctx-sep`, `.ctx-item` flex with `:disabled`. Tests: `test/icons.test.js` 4, `test/pointmenu.test.js` 7. No storage key; no project format change.

Build 36 (condensed ribbon, hover tips and distort effects): the `index.html` ribbon is one 35 px row of 34 28 px icon-only buttons (labels stay in the HTML and are hidden by CSS; `#effects-btn` in the Element group; undo, redo and effect icons in `js/icons.js`, `?v=2`, 50 names, 90 `data-ico` buttons); `#ribbon-tip` (group, name, key badge, detail) shows on hover and focus through `initRibbonTips()` in `js/app.js` (`?v=39`), which moves the button `title` to `data-tip-title` while the tip shows and sets `aria-describedby`; the wheel over the ribbon scrolls it sideways. `js/effects.js` (`?v=2`, `FontCraftEffects`, 47th script) — `PARAMETERS`, `WARP_STYLES` (15), `defaults`, `cleanOptions`, `apply(contours, kind, options)`, `bounds`, `puckerBloat`, `roughen`, `tweak`, `twist`, `zigZag`, `warp`, `warpPoint`; curved effects flatten, densify, map, simplify and fit back to curves (whole font units); Warp uses the VectorCraft WarpNet Bézier patch. `js/app.js` adds `Effects`, the Effects dialog (`#effects-dialog`: `#fx-kind`, `#fx-target`, `#fx-fields`, `#fx-status`, `#fx-apply`, `#fx-close`), `openEffects`, `fxReadOptions`, `fxSummary`, `fxOverflows`, `applyEffects`, the Element menu items, `runCommand` cases `effects`, `fx-pucker`, `fx-roughen`, `fx-tweak`, `fx-twist`, `fx-zigzag`, `fx-warp`, and `paletteDisabled` reads `currentGlyph()` so `need: 'outline'` commands are enabled for source glyphs. CSS `?v=31`: compact ribbon, `#ribbon-tip`, `.tf-field select`, `#fx-status`. Tests: `test/effects.test.js` 9; `test/icons.test.js` expects `js/icons.js?v=2`. No storage key; no project format change.

Build 37 (Vegan Style built-in font, My fonts shelf, glyph-fit view box): `js/builtin.js` (`?v=24`) adds the fifth entry `vegan-style` (family `Vegan Style Personal Use`, style `Regular`, file `js/builtin/vegan-style.js`, fileBase `VeganStylePersonalUse-5Y58.ttf`, 196,432 bytes, sha256 `2085c78f…`, its own `source` record: Billy Argel Fonts, billyargel.com, `Personal use only`, copyright, note, page) and `sourceOf(entry)`, `licenceOf(entry)`, `sourceText(entry)`; the intact font is base64 in `js/builtin/vegan-style.js` (loaded on demand) and its verbatim terms are in `js/builtin/licenses/vegan-style-terms.txt`. `js/myfonts.js` (`?v=1`, `FontCraftMyFonts`, 48th script) — `DB_NAME` `fontcraft.myfonts`, `DB_STORE` `fonts`, `PREFIX` `myfont:`, `EXTENSIONS` (ttf, otf, woff, woff2), `MAX_BYTES` 32 MB, `SAMPLE`, `extension`, `accepts`, `idOf`, `isId`, `keyOf`, `kindName`, `label`, `kb`, `meta`, `clean`, `cleanList`, `sort` (newest first, then label), `makeRecord(name, bytes, sfnt, added)` (keys by `sfnt.key`, copies the sfnt bytes into an ArrayBuffer, refuses < 12 bytes, > 32 MB or a font without a key), `list`, `get`, `put`, `remove` (IndexedDB store, keyPath `key`; Node rejects with `no local database`). `index.html`: the dialog `#defaults-dialog` is titled `Fonts` with the sections Default fonts and My fonts (`#defaults-list`, `#defaults-source`, `#myfonts-title`, `#myfonts-add`, `#myfonts-file`, `#myfonts-status`, `#myfonts-list`, `#start-myfonts`); `js/myfonts.js?v=1`, `js/quicklook.js?v=23`, `js/builtin.js?v=24`, `js/app.js?v=40`, CSS `?v=32` (`.default-source`, `.myfonts-bar`, `.myfonts-status`, the empty My fonts note). `js/app.js`: `MyFonts`; `glyphBox` and `fitBox` (the canvas view box grows to hold the picked glyph's outlines and advance + 60 units margin when they reach past the font box; `drawGlyphCanvas` uses `VIEW = fitBox(glyph)`); `samplePromises`, `defaultFaceObjs`, `myFontCache`, `myShelf`, `myParsed`, `fontRow`, `showSampleFont`, `tryInQuickLook`, `refreshMyShelf`, `renderMyFonts`, `addMyFontFiles` (checks the extension and size, unpacks WOFF and WOFF2 with `WOFF.toSfnt`, parses with `Sfnt.parse`, makes the record, skips a font already in the shelf, reports skipped files), `loadMyFont`, `removeMyFont` (turns a reference to it off), `setReference` takes built-in ids and `myfont:<key>`, `openDefaults(section)`, `updateDefaultsUI` over the whole dialog, `renderDefaults` per-font source line; `laneBytes` and `fontLanes` add kind `myfont`; File › My fonts… (`cmd: 'myfonts'`), `#start-myfonts`, `#myfonts-add`, `#myfonts-file`; `refreshMyShelf()` at start; `loadSaved` accepts `myfont:` refs. `js/quicklook.js`: `KINDS.myfont` = `'My font (this browser)'`. Tests: `test/builtin.test.js` 6, `test/myfonts.test.js` 7 (415 total), `test/quicklook.test.js` KINDS. No new localStorage key (`ui.ref` may hold `myfont:<key>`); no project format change.

Build 39 (phrase preview dialog): new `js/phrase.js` (`?v=1`, `FontCraftPhrase`, 52nd script) — `DEFAULT_PHRASE` ('The quick brown fox jumps over the lazy dog.'), `SIZES` [12, 18, 24, 36, 48, 72, 96, 120], `MIN_SIZE` 4, `MAX_SIZE` 255, `MAX_ROWS` 12, `MAX_CHARS` 200, `MIN_TRACKING` -100, `MAX_TRACKING` 300, `MIN_WORD` -50, `MAX_WORD` 200, `MIN_LEADING` 0.8, `MAX_LEADING` 2.5, `DEFAULT_LEADING` 1.25, `ALIGNS` ['left', 'center', 'right']; `cleanPhrase` (CRLF to LF, one space between words, trimmed lines, no empty end lines, no two empty lines in a row, at most 200 characters, default when empty), `cleanSizes` (whole points 4–255, sorted, no repeats, at most 12, default when empty or bad), `cleanTracking`, `cleanWordSpace`, `cleanLeading` (steps of 0.05), `cleanAlign`, `clean`, `spacing(size, opts)` (`{ size, label, fontPx, letterSpacingPx, wordSpacingPx, lineHeightPx, fontKerning }`: em units × size / 1000, line height = size × leading, 2 decimals), `plan`, `summary`, `defaults`. `index.html`: `#phrase-dialog` (h2 Phrase preview; `#ph-font`, `#ph-text` textarea maxlength 200, `#ph-sizes`, `#ph-kern`, `#ph-track`, `#ph-word`, `#ph-leading`, `#ph-align`, `#ph-wrap`, `#ph-status`, `#ph-paper`, `#ph-reset`, `#ph-close`), `js/phrase.js?v=1` before `js/app.js?v=42`, CSS `?v=34` (`.ph-*`), static Build 39 ×3, `build.json` revision 40 build 39. `js/app.js`: `Phrase`; File menu `Phrase preview…` (command `phrase` → `openPhrase`); `ph` state, `phStatus`, `phFillFonts` (`fontLanes(true)`), `phLoadLane` (`laneBytes`, new `FontFace` `FontCraftPhrase<N>` per load, old face deleted), `phOptions`, `phRender` (one `.ph-row` with `.ph-size` and `.ph-line` per size: inline font-family, font-size, line-height, letter-spacing, word-spacing, font-kerning normal or none, text-align, white-space pre-wrap or pre, overflow-wrap break-word or normal), `phCommit` (cleans and writes values back on change), `phReset`, listeners. Dialog values stay in the page until reload; no storage key; no project format change. `FontFace` kerning comes from the font's own kern/GPOS tables (the project TTF includes `font.kerning` pairs). Tests 442 (`phrase` 6).

Build 38 (previews and archive for every font, SVG letters, art colour, Image to font resolution): new `js/sheets.js` (`?v=1`, `FontCraftSheets`, 49th script) lays out US Letter preview pages — `cleanSizes` (4–255 pt, sorted, no repeats, ≤ 40, default 17 sizes), `cleanDpi` (36–1200, default 150), `cleanRes` (4–255, default 96), `cleanSample`, `workSize(w, h, pct, max)` (1–255 % before tracing, long side cap), `pagePx`, `rowHeight`, `mapCell`, `mapLabel`, `plan({ family, style, sample, sizes, dpi, res, cps, include })` (size rows and 64-cell map pages, at most 8 map pages), `summary`. New `js/pdf.js` (`?v=1`, `FontCraftPDF`, 50th script): `build(pages, meta)` writes a multi-page PDF 1.4, one JPEG `/DCTDecode` DeviceRGB picture per page over the whole MediaBox (points = pixels × 72 / dpi), `pageSize`, `cleanText`. New `js/glyphsvg.js` (`?v=1`, `FontCraftGlyphSVG`, 51st script): `svg({ contours, art, color, artColor, paper, padding, title })` writes one letter as an SVG file (M/L/Q/Z vector paths, y flipped, viewBox, optional paper rect, art layer fills/strokes in colour), `pathData`, `bounds`, `artParts`, `cleanColor`, `letterName`. `js/model.js` (`?v=9`) `cleanArt` keeps optional `color` (`#rrggbb`); `js/trace.js` (`?v=6`) adds the `ornate-initials` preset (Ornate Initials: threshold 150, paths 88, corners 35, noise 2, no snap). `index.html` adds `#previews-dialog` (opened by File › Previews & archive…, command `previews`), the Layers panel art colour row (`#layer-color-row`, `#layer-color`, `#layer-color-theme`) and Image to font fields `#imgfont-res` (1–255 %), `#imgfont-svg`, `#imgfont-color`; File › Export letter as SVG… is command `export-svg`. `js/app.js` (`?v=41`) adds the previews and archive functions (`pf*`, `openPreviews`, PNG pages ZIP, PDF, archive ZIP with TTF/OTF, WOFF, WOFF2, PNG, PDF, README/fonts.css/LICENCE options), the resolution proof, `exportGlyphSVG`, `artTintChanged`, `artTintTheme`, the art layer tint in `drawGlyphCanvas` (`drawArtFills(..., colour)`), vector SVG letters from Image to font (`<slug>-letters-svg.zip`), and `pictureCanvas(file, max, scalePct)` via `Sheets.workSize` (Image to font long side 2048 px). The art layer colour is never read by font export; no storage key and no project format change. No new CSS variables; CSS `?v=33`.

Build 32 (brush ribbon for the art layer): `js/brush.js` (`?v=1`, `FontCraftBrush`, new 43rd script) — `ribbon(paths, { nib, width, thin })` takes the Follow line paths (`Stroke.skeleton` output) and returns closed filled paths `[{ closed: true, fill: true, points: [{ x, y }] }]`. The smooth line is flattened like the canvas (midpoint quadratic, `FLAT_STEPS` 6), resampled evenly (`STEP_MIN` 2, `SAMPLES` 360 per stroke → at most 720 points per ribbon), then at each sample the tangent gives the width: `nibFactor = |cross(t, nib edge)|` (0 along the nib), `down = (1 − ty) / 2`, `edge = nibFactor × (0.35 + 0.65 × down)`, `w = width × (thin + (1 − thin) × edge)`; open strokes taper to `TIP` 0.12 of the width over `min(0.16 × length, 1.1 × width)`. Open strokes: left edge forward + right edge back in one ring. Closed strokes: two loops with opposite winding (outer edge and hole); loops with area < 4 are dropped. A one-point path becomes a 14-point dab of radius 0.36 × width. `DEFAULTS { nib: 30, width: 70, thin: 0.2 }`, `LIMITS { nib: [0, 180], width: [10, 400], thin: [0, 0.8] }`, `cleanOptions`. `js/model.js` (`?v=6`): `cleanArt` keeps `fill: true` on a stroke (only when true), `style: 'brush'` and `brush: { nib, width, thin }` (`cleanBrush`: nib 0…180 int, width 10…400 int, thin 0…0.8 rounded to 2 places, defaults 30 / 70 / 0.2; style and brush only for `'brush'`, other styles dropped). `js/app.js` (`?v=35`): `state.brush { nib, width, thin }` (thin in percent, saved as `brush` in `fontcraft.ui.v1`), `brushOptions`, `setBrush`, `applyBrushToArt` (`Brush to art layer`: `Brush.ribbon(copyLinePaths(strokeFor(glyph, 'follow')), opts)` → `art = { name: 'Art', visible: true, line: 'follow', style: 'brush', brush, strokes }`, one Undo step), `strokeFor(glyph, kind)` takes a forced line, `refreshArtFromLine` redraws a brush layer with its stored brush, `artFlash` / `artLineName` / `updateLayersPanel` know brush layers (`Art · Brush · N ribbons`, flash `Brush drawn in the art layer from the Follow line: N ribbons · nib X°, W units wide, thin T%. The outlines are unchanged.`), canvas draws filled paths (nonzero, accent 0.86, paper keyline 1.2 px) then open strokes, label `Art layer · brush`; `index.html`: Layers brush block (`#brush-nib`, `#brush-width`, `#brush-thin` with `#brush-*-out`, `#layer-brush`), ribbon `#layer-brush-btn`, View `art-brush`, scripts `js/brush.js?v=1`; CSS `?v=28`. Tests 376 (`brush` 6, `model` 26).
This file is the short guide for an agent that changes code here. Read
[docs/HANDOFF.md](docs/HANDOFF.md) first for the state and history. The
product spec is [docs/SPEC.md](docs/SPEC.md); the module API is
[docs/API-MAP.md](docs/API-MAP.md).

## Layout

The repo root IS the app folder and the live site: GitHub Pages serves `main`
from the root. There is no build step — plain HTML, CSS and classic JavaScript.

    index.html              the studio shell; holds the ?v= marks and the dialogs
    css/fontcraft.css       one stylesheet (colour tokens and the Appearance themes)
    js/model.js ... app.js  classic UMD-style scripts (browser global window.FontCraft*,
                            Node require); tests load the same files
    js/builtin/             built-in default font data (base64 TrueType, one script per style; loaded on demand)
    js/unicode.js           Unicode code points, codes, ranges and block list (Build 24)
    js/imgfont.js           picture file names to characters, plans and sheet cells (Build 24)
    js/model.js             also keeps glyph.art, the art layer of a letter, apart from the outlines (Build 31)
    js/brush.js             the brush ribbon for the art layer: Follow line to filled ribbon paths; flare and curl swashes at the open ends (Build 32; Build 33)
    js/card.js              the card behind the letter for the art layer: frame, rounded corners, pattern of stripes, dots or checks (Build 34)
    js/icons.js             button icons (Build 35): 16 x 16 line icons in FontCraftIcons.ICONS; apply() puts the icon of data-ico before the button label
    js/pointmenu.js         the right-click menu of the canvas (Build 35): title and rows for a point, handle, anchor, outline line, shape or empty canvas (plain data)
    js/effects.js           distort effects (Build 36): Pucker & Bloat, Roughen, Tweak, Twist, Zig Zag and 15 Warp styles in FontCraftEffects (plain math, no DOM)
    js/myfonts.js           My fonts (Build 37): the font files the user adds, kept in this browser's IndexedDB fontcraft.myfonts; rules and database layer
    js/pdf.js               preview PDF writer (Build 38): multi-page PDF 1.4, one JPEG DCTDecode picture per page at pixels x 72 / dpi
    js/sheets.js            preview page layout for any font (Build 38): sizes 4-255 pt, DPI, resolution, workSize, plan, summary
    js/glyphsvg.js          one letter as an SVG file (Build 38): vector M/L/Q/Z outlines, art layer colour, viewBox, letterName
    js/phrase.js            phrase preview rules (Build 39): phrase clean-up, sizes 4-255 pt, kerning, letter/word/line spacing, alignment, plan
    js/stroke.js            center stroke line of a glyph: skeleton, stats (Build 27; pen strokes Build 28; lines trimmed where they meet Build 29; follow line Build 30)
    js/vendor/              vendored code (polygon clipper, Brotli encoder) — do not edit by hand
    test/*.test.js          node --test tests, one file per module
    docs/                   SPEC, HANDOFF, API-MAP, TTF-PLAN
    build.json, VERSION     build number (revision, build) and one note per build
    launcher.json           entry for the Craft Hub

## Rules

- `index.html` must open offline by double-click (`file://`): classic scripts
  only, no ES modules, no network calls on load. The only fetch at load is
  `./build.json` in `loadBuild()`; `loadBuild()` returns early on `file:`, so
  keep the static fallback values in the HTML (`#build-rev`, `#status-build`,
  `#about-build`) in step. The font library (`js/fontlib.js`) and the Craft
  Fonts import fetch only after the user opens the library or clicks Import.
- Keep `build.json`, `VERSION`, `docs/` and the `?v=` marks in `index.html` in
  step. Bump the `?v=` mark of a script or stylesheet when it changes.
- One user action = one undo step. Export, save and the Send dialog never
  change the project. The project stays in this browser unless the user
  exports or saves it.
- Simple English, short sentences, in UI text, docs and comments.
- Build only what the task asks for. No new libraries or tools unless the
  project already uses them; no framework, no bundler for app code.
- Do not commit downloads, screenshots or `node_modules`.

## Check

    for f in js/model.js js/sfnt.js js/ttf.js js/vector.js js/curve.js js/trace.js \
             js/craft-fonts.js js/fontlib.js js/clean.js js/snap.js js/langs.js \
             js/palette.js js/specimen.js js/style.js js/classify.js js/scripts.js \
             js/backup.js js/preflight.js js/sourcecopy.js js/fontinfo.js js/cmfind.js js/organize.js js/compare.js js/pairing.js js/appfont.js js/quicklook.js js/ufo.js js/category.js js/collection.js \
             js/view.js js/woff.js js/stroke.js js/effects.js js/icons.js js/pointmenu.js \
             js/myfonts.js js/pdf.js js/sheets.js js/glyphsvg.js js/phrase.js js/spacing.js js/zip.js js/starter.js js/send.js js/app.js; do node --check "$f"; done
    npm test

`npm test` runs `node --test` (see `docs/HANDOFF.md` for the test count).
Run it after changing any module or test. For a UI change, open the page and
try the flow; in your report say what you checked and what you did not.

## Browser storage

- localStorage `fontcraft.project.v1` — the open project (`serializeFont` JSON)
- localStorage `fontcraft.ui.v1` — UI marks (`picked, tool, shape, tab, zoom, gridCols, grid, ref, stroke, line, ribbon, trace`)
- localStorage `fontcraft.library.v1` — library source: `{ source: 'auto' | 'custom', url }`
- localStorage `fontcraft.theme.v1` — colour theme id: `system` (default) or `light`, `dark`, `solarized`, `dracula`, `nord`, `gruvbox`, `one-dark`, `github`, `tokyo`, `catppuccin`, `rose-pine` (Build 19: the last four)
- localStorage `fontcraft.appearance.v1` — accent colour and interface font: `{ accent: null | '#rrggbb', font: 'default' | 'serif' | 'mono' }` (Build 12)
- localStorage `fontcraft.backups.v1` — project backups: array of `{ id, at, family, style, glyphs, chars, size, text }`, newest first, at most 3 (Build 15)
- localStorage `fontcraft.organize.v1` — organizer data: map of family → `{ favorite, tags, note, at }` (at most 12 tags of 24 characters, 1000 characters of notes) (Build 17)
- localStorage `fontcraft.appfont.v1` — app font mapping: `{ app, category, weights, roles }` (Build 20)
- No localStorage key (Build 21): QuickLook keeps its state and its `FontCraftLook<N>` `FontFace`s in memory
- Build 27 adds no key: the center stroke line on/off (`stroke`) and the ribbon open/collapsed state (`ribbon`) ride in `fontcraft.ui.v1`; the window state (open, minimized, closed) stays in memory
- Build 28 adds no key: the pen strokes come from the outlines; nothing new is saved
- Build 29 adds no key: the trimmed lines come from the outlines; nothing new is saved
- Build 30 adds `line` to `fontcraft.ui.v1` (`'shape'` or `'follow'`, default `'shape'`); no other key: the follow line comes from the outlines
- Build 31 adds `glyph.art` to each glyph (the art layer: `name`, `visible`, `line`, `strokes` [{ `closed`, `points`: [{ `x`, `y` }] }]); it is absent when a letter has no art layer. No new ui key: `showOutlines` is a view setting for the session
- Build 32 adds `fill: true`, `style: 'brush'` and `brush: { nib, width, thin }` to `glyph.art`, and `brush: { nib, width, thin }` (thin in percent) to `fontcraft.ui.v1`.
- Build 33 adds `flare` and `curl` (whole percents, 0 to 100) to `brush` in `glyph.art` and in `fontcraft.ui.v1` (defaults 0 / 0); no other key.
- Build 34 adds `style: 'card'` and `card: { pad, radius, border, pattern }` to `glyph.art`, and `card` (`{ pad, radius, border, pattern }`, defaults 80 / 60 / 24 / `'stripes'`) to `fontcraft.ui.v1`; no other key.
- Build 35 adds no key: the icons come from `js/icons.js` (the `data-ico` names in `index.html`) and the point menu is stateless (its rows come from `js/pointmenu.js` and the outlines under the pointer); nothing new is saved.
- Build 36 adds no key: the effects change only the outlines of the glyph (one Undo step each); the ribbon tips and the Effects dialog keep nothing.
- No localStorage key (Build 23): the grid on/off (`grid`) and the reference font id (`ref`) ride in `fontcraft.ui.v1`; the built-in font bytes are scripts in `js/builtin/` (no setting, no download)
- No localStorage key (Build 24): the Add characters and Image to font dialogs keep their lists in memory (`chars`, `imgfont` in `js/app.js`); new characters and converted glyphs are ordinary project glyphs. The model holds at most 4,096 glyphs.
- No localStorage key (Build 22): a UFO import replaces the project like Open (it is saved at once as `fontcraft.project.v1`); UFO export has no setting
- IndexedDB `fontcraft` → object store `sources` — imported source font bytes

## Ship

1. Make the change in this folder (`apps/fontcraft/` in the Craft workspace;
   the live repo `xoxide101/fontcraft` holds the same files).
2. Update `build.json`, `VERSION`, `README.md`, `docs/SPEC.md`,
   `docs/HANDOFF.md` (state, checks, build history row) and `docs/API-MAP.md`.
3. Run the checks above.
4. Commit on `main` with a message `Build N: …` and a short body, and push.
   GitHub Pages publishes the repo root; poll
   `https://xoxide101.github.io/fontcraft/build.json` for the new revision.
5. Put the commit hash in the `docs/HANDOFF.md` build history and commit the
   docs update.

Never stage or commit the Craft workspace root repo for FontCraft work.
