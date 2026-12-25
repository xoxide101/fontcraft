# FontCraft — API map

Last update: December 25, 2026 (Build 45).

FontCraft keeps the font project in one plain object and loads its scripts as
classic UMD-style files: in the browser each sets a `window.FontCraft*`
global; in Node `require('./js/…')` returns the same API.

| File | Browser global | Node |
| --- | --- | --- |
| `js/model.js` | `window.FontCraftModel` | `require('./js/model.js')` |
| `js/sfnt.js` | `window.FontCraftSfnt` | `require('./js/sfnt.js')` |
| `js/ttf.js` | `window.FontCraftTTF` | `require('./js/ttf.js')` |
| `js/vector.js` | `window.FontCraftVector` | `require('./js/vector.js')` |
| `js/curve.js` | `window.FontCraftCurve` | `require('./js/curve.js')` |
| `js/stroke.js` | `window.FontCraftStroke` | `require('./js/stroke.js')` |
| `js/brush.js` | `window.FontCraftBrush` | `require('./js/brush.js')` |
| `js/card.js` | `window.FontCraftCard` | `require('./js/card.js')` |
| `js/effects.js` | `window.FontCraftEffects` | `require('./js/effects.js')` |
| `js/myfonts.js` | `window.FontCraftMyFonts` | `require('./js/myfonts.js')` |
| `js/pdf.js` | `window.FontCraftPDF` | `require('./js/pdf.js')` |
| `js/sheets.js` | `window.FontCraftSheets` | `require('./js/sheets.js')` |
| `js/glyphsvg.js` | `window.FontCraftGlyphSVG` | `require('./js/glyphsvg.js')` |
| `js/fillmiss.js` | `window.FontCraftFillMiss` | `require('./js/fillmiss.js')` |
| `js/phrase.js` | `window.FontCraftPhrase` | `require('./js/phrase.js')` |
| `js/trace.js` | `window.FontCraftTrace` | `require('./js/trace.js')` |
| `js/vendor/craft-polyclip.js` | `window.polygonClipping` | `require('./js/vendor/craft-polyclip.js')` |
| `js/craft-fonts.js` | `window.FontCraftCatalog` | `require('./js/craft-fonts.js')` |
| `js/view.js` | `window.FontCraftView` | `require('./js/view.js')` |
| `js/woff.js` | `window.FontCraftWOFF` | `require('./js/woff.js')` |
| `js/spacing.js` | `window.FontCraftSpacing` | `require('./js/spacing.js')` |
| `js/zip.js` | `window.FontCraftZip` | `require('./js/zip.js')` |
| `js/ufo.js` | `window.FontCraftUFO` | `require('./js/ufo.js')` |
| `js/starter.js` | `window.FontCraftStarter` | `require('./js/starter.js')` |
| `js/send.js` | `window.FontCraftSend` | `require('./js/send.js')` |
| `js/fontlib.js` | `window.FontCraftLibrary` | `require('./js/fontlib.js')` |
| `js/clean.js` | `window.FontCraftClean` | `require('./js/clean.js')` |
| `js/snap.js` | `window.FontCraftSnap` | `require('./js/snap.js')` |
| `js/langs.js` | `window.FontCraftLangs` | `require('./js/langs.js')` |
| `js/classify.js` | `window.FontCraftClassify` | `require('./js/classify.js')` |
| `js/scripts.js` | `window.FontCraftScripts` | `require('./js/scripts.js')` |
| `js/backup.js` | `window.FontCraftBackup` | `require('./js/backup.js')` |
| `js/preflight.js` | `window.FontCraftPreflight` | `require('./js/preflight.js')` |
| `js/sourcecopy.js` | `window.FontCraftSourceCopy` | `require('./js/sourcecopy.js')` |
| `js/fontinfo.js` | `window.FontCraftFontInfo` | `require('./js/fontinfo.js')` |
| `js/cmfind.js` | `window.FontCraftCharmapFind` | `require('./js/cmfind.js')` |
| `js/organize.js` | `window.FontCraftOrganize` | `require('./js/organize.js')` |
| `js/compare.js` | `window.FontCraftCompare` | `require('./js/compare.js')` |
| `js/palette.js` | `window.FontCraftPalette` | `require('./js/palette.js')` |
| `js/specimen.js` | `window.FontCraftSpecimen` | `require('./js/specimen.js')` |
| `js/style.js` | `window.FontCraftStyle` | `require('./js/style.js')` |
| `js/vendor/brotli-encode.js` | `window.FontCraftBrotli`, `window.FontCraftBrotliDecode` (browser only) | — |
| `js/app.js` | the studio (no global) | — |

Script order in `index.html`: model, sfnt, ttf, vendor/craft-polyclip, vector,
curve, trace, craft-fonts, view, vendor/brotli-encode, woff, spacing, zip,
starter, send, fontlib, clean, snap, langs, palette, specimen, style,
classify, scripts, backup, preflight, sourcecopy, fontinfo, cmfind, organize, compare, stroke (Build 27; pen strokes Build 28; lines trimmed where they meet Build 29; follow line Build 30; art layer Build 31; brush ribbon Build 32; swash ends Build 33; card Build 34), then icons and pointmenu (Build 35), effects (Build 36) and myfonts (Build 37), app.

## `js/model.js`

### Constants

| Name | Value | Meaning |
| --- | --- | --- |
| `FORMAT` | `'fontcraft.font'` | Project file marker |
| `FORMAT_VERSION` | `1` | Shape of the project object |
| `UNITS_PER_EM` | `1000` | Default design units in one em |
| `DEFAULT_METRICS` | `{ ascender: 800, capHeight: 700, xHeight: 500, descender: -200 }` | Default metric lines (at 1000 upm) |
| `DEFAULT_ADVANCE` | `600` | Advance width of a new glyph |
| `SPACE_ADVANCE` | `300` | Advance width of space |
| `LIMITS` | `family 64`, `style 32`, `designer 80`, `licence 240`, `glyphs 4096`, `contours 128`, `nodesPerContour 2048`, `advance 16384`, `coordinate 16384`, `unitsPerEm { min: 16, max: 16384 }`, `kerningPairs 2048`, `kerningValue 2000`, `note 2000` | Hard caps on load and edit |
| `CHAR_GROUPS` | `[{ id, label, chars }]` | Rows of the Characters panel (A–Z, a–z, 0–9, punctuation) |

### Functions

| Function | Returns | What it does |
| --- | --- | --- |
| `glyphName(cp)` | string | Glyph name: `A`, `z`, `zero`…`nine`, `space`, `period`; `uniXXXX` in the rest of the BMP (`uni20AC`, `uni2701`, `uniE000`); `uXXXXX` above it (`u1F600`, `u10FFFD`); `notdef` for a bad codepoint |
| `isCodepoint(cp)` | boolean | True for an integer code point 0…0x10FFFF that is not a UTF-16 surrogate (U+D800…U+DFFF) |
| `defaultAdvance(cp)` | number | 300 for space, 600 for everything else |
| `createGlyph(cp, advance?)` | glyph | Empty glyph `{ name, cp, advance, contours: [] }` |
| `createFont({ family?, style? }?)` | font | New project with `.notdef` and the default characters |
| `glyphFor(font, cp)` | glyph or `null` | Glyph for a codepoint |
| `addGlyph(font, cp)` | glyph or `null` | Add a glyph once; returns the existing glyph if the font has it |
| `setAdvance(font, cp, advance)` | number or `null` | Set the advance width; rounds and clamps to 0…16384 |
| `glyphList(font)` | glyph[] | `.notdef` first, then by codepoint |
| `rectangleContour(x0, y0, x1, y1)` | node[] | Closed rectangle, 4 on-curve nodes, clockwise (y up), clamped |
| `ellipseContour(cx, cy, rx, ry)` | node[] | Closed ellipse: 4 on-curve points + 4 off-curve controls, clockwise |
| `glyphBounds(glyph)` | `{ xMin, yMin, xMax, yMax }` or `null` | Box around all contour nodes (the art layer is ignored) |
| `cleanArt(raw)` | art or `null` | Build 31: the art layer `{ name, visible, line, strokes }`; `name` ≤ 40 chars (default `Art`), `visible` default true, `line` `'shape'` or `'follow'`, at most 128 strokes × 2048 points `{ x, y }` clamped to ±16384; `null` when it has no stroke. Build 32: a stroke keeps `fill: true` (only when true); `style: 'brush'` adds `brush`; Build 34: `style: 'card'` adds `card`; Build 38: an optional `color` (`#rrggbb`, lower case) is kept for the art layer, any other value is dropped |
| `cleanBrush(raw)` | `{ nib, width, thin, flare, curl }` | Build 32: brush settings: `nib` 0…180, `width` 10…400 (whole numbers), `thin` 0…0.8 rounded to 2 places; defaults 30 / 70 / 0.2. Build 33: `flare` and `curl` 0…100 (whole percents), defaults 0 / 0 |
| `cleanCard(raw)` | `{ pad, radius, border, pattern }` | Build 34: card settings: `pad` 0…300, `radius` 0…240, `border` 0…80 (whole numbers; defaults 80 / 60 / 24), `pattern` `'none'`, `'stripes'`, `'dots'` or `'checks'` (default `'stripes'`) |
| `cleanFont(raw)` | font or `null` | Check and clamp a project; keeps a native `unitsPerEm`, clamps metrics to `min(32767, upm × 2)`, validates `designer`, `licence`, `source`, and each glyph's art layer |
| `serializeFont(font)` | string | Clean, then write pretty JSON |
| `parseFont(text)` | font or `null` | Read `.fontcraft.json` text |

### The project object

    {
      "format": "fontcraft.font",
      "version": 1,
      "family": "BIZ UDPGothic",
      "style": "Regular",
      "designer": "TypeBank Co., Ltd.",
      "licence": "This Font Software is licensed under the SIL Open Font License…",
      "unitsPerEm": 2048,
      "ascender": 1802,
      "capHeight": 1567,
      "xHeight": 1108,
      "descender": -246,
      "glyphs": {
        "notdef": { "name": "notdef", "cp": null, "advance": 600, "contours": [] },
        "A": { "name": "A", "cp": 65, "advance": 1556, "contours": [] }
      },
      "kerning": [],
      "meta": { "note": "" },
      "source": { "key": "ffe0a15a50ca22fd-4740f8", "file": "BIZUDPGothic-Regular.ttf", "format": "truetype", "glyphs": 13932 }
    }

`source` is `null` for a drawn font. For an imported font, `glyphs` holds the
overlay only: the glyphs the user edited or added. A contour is a closed list
of nodes `{ x, y, on }`: `on: true` on-curve, `on: false` quadratic off-curve
control. Outer contours run clockwise, holes counter-clockwise.

Build 31: a glyph may also carry `art`: `{ "name": "Art", "visible": true, "line": "follow", "strokes": [{ "closed": false, "points": [{ "x": 892, "y": 1495 }, …] }] }`,
the art layer of the letter. The key is absent when the letter has no art
layer. Export (TTF, WOFF, WOFF2, UFO, Send) reads only `contours`.

Build 32: a stroke may have `fill: true` (a closed filled shape, as the brush
ribbons are), and the art layer may be a style: `"style": "brush"` with
`"brush": { "nib": 30, "width": 70, "thin": 0.2 }` (nib degrees, width in
font units, thin as a part of the width). Other style names are dropped.
Build 33 adds `flare` and `curl` (0…100 whole percents) to `brush`.
Build 34 adds the second style: `"style": "card"` with `"card": { "pad": 80,
"radius": 60, "border": 24, "pattern": "stripes" }` (pad, corner radius and
border in font units; pattern `none`, `stripes`, `dots` or `checks`). A card
layer keeps no `brush`, and a brush layer keeps no `card`.

## `js/sfnt.js`

- `parse(bytes)` → `SfntFont`; throws `Error` with a clear message for bad
  input (too short, not a font, `.ttc`, `.woff`/`.woff2`). Build 18: `.ttc`
  collections are opened face by face with `js/collection.js` first; `parse`
  also reads the GSUB FeatureList (`opentypeFeatures`: the tags once each,
  lower case, `[]` when there is no GSUB or it is broken) and the rest of
  OS/2 (`familyClass`, `unicode` four words, `codepages` or `null`).
- `keyFor(bytes)` → short content hash string (used as the store key and the
  `source.key`).
- `cubicToQuadratics(p0x, p0y, c1x, c1y, c2x, c2y, p3x, p3y, tolerance, out?)`
  → `[{ cx, cy, x, y }, …]` quadratic pieces within the tolerance.
- `cubicError(p0x, p0y, c1x, c1y, c2x, c2y, p3x, p3y)` → error bound of the
  one-quadratic approximation.
- `CURVE_TOLERANCE` = `0.25` font units.

A `SfntFont` has: `key`, `size`, `sfntVersion`, `outline` (`'truetype'` or
`'cff'`), `tables`, `unitsPerEm`, `glyphCount`, `family`, `style`, `fullName`,
`postScriptName`, `designer`, `licence`, `version`, `copyright`,
`description`, `vendor`, `vendorUrl`, `designerUrl`, `licenceUrl`, `fsType`,
`panose`, `vendorId` (Build 16: name IDs 0, 8, 10, 11, 12 and 14, and the OS/2
table; `fsType` is null and `panose` `[]` when the font has no OS/2 table;
Build 18 adds `familyClass`, `unicode`, `codepages` and `opentypeFeatures`),
`bold`, `italic`, `ascender`, `descender`, `lineGap`, `capHeight`, `xHeight`,
bounds, `cmap`
(`{ format, codepoints }`), and the functions `codepoints()`, `gidForCp(cp)`,
`cpForGid(gid)`, `hasCp(cp)`, `glyphName(gid)`, `advance(gid)`, `lsb(gid)`,
`metrics(gid)`, `hasOutline(gid)`, `contours(gid)` (cached; `[]` when empty),
`rawGlyph(gid)`, `glyphHeader(gid)`.

The module keeps no large state; each `SfntFont` closes over its own bytes.
Parsed glyph contours are cached on the instance (a browser session holds only
the glyphs that were looked at).

## `js/ttf.js`

- `buildTTF(font, { now?, source? })` → `Uint8Array`. `now` is a `Date` or
  epoch ms (default: now) for `head.created`/`modified`. `source` is a parsed
  `SfntFont` from the same font as `font.source`; its glyphs are merged with
  the overlay (`font.glyphs`). Tables: `OS/2`, `cmap`, `glyf`, `head`,
  `hhea`, `hmtx`, `loca`, `maxp`, `name`, `post`, plus `kern` (Build 6) and
  `GPOS` (Build 8) when the project has at least one usable kerning pair
  (12 tables with kerning). A font with no outlines at all gets a 4-byte
  zero `glyf` table (OTS refuses a zero-length `glyf`).
- `kernPairs(font, entries)` (internal): the pair list both kerning tables
  use — `[{ key, left, right, value }]` with glyph ids, sorted by pair key;
  value 0, unknown glyphs and duplicates skipped.
- `kern` (internal `buildKern(font, entries)`): version 0, one horizontal
  format 0 subtable (coverage `0x0001`), subtable header 14 bytes + 6 bytes
  per pair; pairs sorted by glyph id.
- `GPOS` (internal `buildGPOS(font, entries)`): version 1.0; ScriptList
  `DFLT` and `latn` (shared default LangSys, feature 0), FeatureList tag
  `kern`, LookupList one lookup type 2 (PairPos), flag 0, one subtable,
  valueFormat1 `0x0004` (XAdvance), valueFormat2 0. Subtable: class-based
  PairPos **format 2** when it is not larger than format 1 (left glyphs with
  the same row of values share a class, right glyphs with the same column
  share a class; layout = 16-byte header, value matrix, Coverage format 2
  ranges, ClassDef format 2 ranges — OTS reads the matrix right after the
  header and wants the class tables after it), else PairPos **format 1**
  (Coverage format 2, one PairSet per left glyph).
- `tableChecksum(bytes)`, `signedArea(nodes)`, `cleanContours(contours,
  reverseSingle)`.

## `js/vector.js`

- `removeOverlap(contours, { tolerance? })` → contour nodes (Pathfinder
  Unite). Clockwise contours are outer shapes, counter-clockwise contours
  are holes; outer shapes are united and holes subtracted with the plugin
  polygon clipper. Returns `[]` when nothing is left.
- `subtractShape(contours, index, { tolerance? })` → contour nodes, or
  `null` for a bad index or fewer than two contours. Cuts the picked contour
  (`index`) out of all the others.
- `intersectShapes(contours, { tolerance? })` → contour nodes: the area every
  contour covers.
- `excludeShapes(contours, { tolerance? })` → contour nodes: the area covered
  by an odd number of contours.
- `flattenContour(nodes, tolerance?)` → ring `[[x, y], …]`.
- `signedArea(ring)`, `ringToNodes(ring, clockwise)`, `DEFAULT_TOLERANCE`
  (`0.15` font units).

## `js/curve.js`

The curve and path tools taken from VectorCraft (`storytold/vectorcraft`).
A contour is the model's closed list of nodes `{ x, y, on }`.

- `normalize(nodes)` → a copy that starts on an on-curve point and makes
  TrueType's implied on-curve midpoints explicit, so each segment is a line
  (on, on) or one quadratic (on, off, on). The outline does not change.
- `segments(nodes)` → `[{ from, ctrl, to, type, x0, y0, cx, cy, x1, y1 }]`
  for the normalized contour (`ctrl` is `null` for a line).
- `pointAt(seg, t)` → `[x, y]` on a segment.
- `nearestPoint(nodes, x, y, maxDist)` → `{ seg, t, x, y, dist }` or `null`:
  the point on the contour nearest to `(x, y)`, within `maxDist` font units.
- `addPoint(nodes, segIndex, t)` → new nodes: splits a line or (de Casteljau)
  a quadratic at `t`; the outline keeps its shape.
- `deletePoint(nodes, index)` → new nodes. A deleted on-curve point takes
  its handles with it (the neighbours join with a line); a deleted control
  leaves a line. May return fewer than two nodes.
- `togglePoint(nodes, index)` → `{ nodes, kind }`: corner → smooth (two
  mirrored handles along the line between the neighbours), smooth → corner
  (handles removed). `kind` is `'smooth'` or `'corner'`.
- `isSmooth(nodes, index)` → true when an on-curve node has controls on both
  sides.
- `smoothContour(anchors)` → nodes on, off, on…: a closed smooth curve
  through every anchor (Catmull-Rom cubic tangents converted to quadratic
  controls), used by the Curve tool.
- `fitPolygon(points, { cornerDeg? })` → nodes: closed ring fitting (sharp
  turns stay on-curve corners, runs between them become quadratic curves).
- `flattenRing(nodes, tolerance?)` → dense ring `[[x, y], …]`;
  `simplifyRing(ring, tol)` → closed RDP.
- `simplify(nodes, tolerance?)` → flatten, closed RDP, fit again; returns the
  original normalized nodes when the fit would not reduce the node count.
- `flipX(contours, axis)`, `flipY(contours, axis)` → mirrored contours
  (each outline reversed, so outer shapes stay clockwise).
- `rotateQuarter(contours, turns, cx, cy)`, `translate(contours, dx, dy)`.
- `countNodes(contours)` → `{ nodes, anchors }`.
- `anchorOf(nodes)` → `{ x, y }`: the centre of the bounding box of one
  outline in whole font units (the shape anchor of the Select tool), or null
  for an empty outline (Build 23).
- `movePoint(nodes, index, x, y)` → a new node list (Build 23): moves one
  point as a designer expects. An on-curve point between two off-curve
  handles takes both handles with it; a corner moves alone. An off-curve
  handle whose own on-curve anchor (the first on-curve point before it) is
  smooth stays opposite its other handle: that handle turns around the anchor
  and keeps its length. A bad index gives a copy of the list.
- `handleOf(nodes, index)` → `{ index, anchorIndex, anchor, point, angle, length }`
  for an off-curve control point (the anchor is the nearest on-curve point
  before it in the contour, wrapping around; angle in degrees,
  counter-clockwise from +x, 0–360; length in font units), else null
  (Build 11).
- `moveHandle(nodes, index, angleDeg, length)` → a new node list with that
  control point at the angle and length around its anchor, whole font units;
  null when the index is not a handle, the numbers are not finite, or the
  length is 0 or less (Build 11).

## `js/stroke.js`

The center stroke line of a glyph, in the order and direction a person writes
it, trimmed where lines meet (Build 27; Build 28 adds the pen strokes; Build 29
trims the lines at intersections; Build 30 adds the follow line for
calligraphy). `window.FontCraftStroke`; in
Node `require('./js/stroke.js')` needs `./curve.js` next to it (UMD). Fresh
JavaScript, no copied code. Input: the model's `contours`
(`[{ nodes: [{ x, y, on }] }]`).

- `RES` (220), `PAD` (3): grid cells across the glyph box and padding.
- `skeleton(contours, { resolution?, char?, line? })` → `[{ closed, points: [{ x, y }] }]`,
  whole font units, in writing order (stroke 1 first). `line` is `'shape'`
  (the default: the true shape line) or `'follow'` (the follow line for
  calligraphy, see step 8); any other value is the true shape line. The contours are
  flattened and rasterized with the nonzero winding rule (TrueType), thinned
  to a one-cell skeleton (Zhang-Suen), and corner spurs shorter than `PRUNE`
  (1.15) × the local half stroke width are pruned. The skeleton is then read
  as a graph of chains between junction clusters and free endpoints, pure
  loops and single-pixel dots:
  1. **Crossings as one node:** two junction clusters joined by a candidate
     bridge chain shorter than `BRIDGE` (4.5) × the smaller local half stroke
     width are merged only when every arm at the merged node pairs straight
     through at `CROSS_PAIR` (2.6 rad, about 149°): x, X, &, $, the waist
     of 8. When a bridge is part of one line (the stem of a, the arm of K,
     the leg junction of k) an arm is left without a straight partner, so the
     junctions stay apart and the bridge is an ordinary chain.
  2. **Trim at junctions:** at a junction the arms are paired greedily, most
     opposite first, when the angle between the arriving directions (read
     `ARM_CELLS` = 18 cells along the chain, away from the junction blob) is
     at least `MIN_PAIR` (1.15 rad). A line passes straight through the
     junction and ends where it meets the next line (the crossbar of H ends
     on the stems, the arm of K ends on the stem, the stem of a runs through
     both junctions, the bowl of a starts and ends on the stem). A ring whose
     arms arrive in the same direction stays open at the stem (`b`, `d`, `p`,
     `q`).
  3. **Corners:** a corner turns the line by at least `CORNER_TURN` (1.3 rad)
     between the straight parts before and after it, with the turn inside the
     window (`CORNER_LOCAL` 0.72 rad over `CORNER_WIN` = 0.9 half stroke
     widths), or by `CORNER_POINT` (2.2 rad). Corners in a part of the glyph
     with no junction are joined (L, V, W, M, N, Z, 2, 5, 7, 1); in a part with
     junctions a pointed corner is joined only when it is at least
     `SHARP_TURN` (1.9 rad) and below `CROSS_TURN` (2.25 rad; the flag of 1,
     the corner of the diagonal and bar in 4), so a sharper point where two
     lines meet trims both lines there (the apex of A: left diagonal, right
     diagonal and crossbar are three strokes) and square corners end a stroke
     (E, F, P, B, R, 5). A closed loop with exactly two square corners is cut
     into a stem and a bowl (D); other loops stay closed (O, o, 0, 8).
  4. **Direction:** an open stroke with a joined corner, or a straight stroke
     that starts or ends at a corner node (the diagonals of A), starts at its
     left end (higher on a tie); a smooth stroke starts at its top end (left
     on a level tie). `char` `5`, `J` or `j` starts at the top end. Closed
     loops run counter-clockwise from the top-most point (right-most on a flat
     top).
  5. **Walking:** strokes start at half-ends that nothing pairs with; cycles
     with every half-end paired become closed strokes. A stroke that comes
     back to the same junction through a joined corner is split at its
     sharpest joined corner (the stem and the diagonal plus bar of 4).
  6. **Shape:** raw pen ends are carried out to the fill edge, each stroke is
     simplified (RDP, 0.7 cells), smoothed (Chaikin, twice), simplified again
     (0.4 cells) and rounded. A tiny chain of four cells or fewer (or shorter
     than 1.6 cells) is a dot: one point, `points.length === 1`.
  7. **Writing order:** dots last; then top-most point, higher first (4 cells
     of tolerance); then start x, left first; then stems (a stroke that begins
     straight down) before bars; then longer first.
  8. **Follow line (`line: 'follow'`):** the same graph read as a hand writes
     it for calligraphy and other styles. A corner in a part with junctions
     joins from `FOLLOW_TURN` (1.65 rad, about 95°) and below `CROSS_TURN`
     (e is one stroke), and a stroke may come back to the junction where it
     ends (the loop of e closes there; the repeat rule allows it in follow
     mode). At a junction with three arms, a dead-end arm shorter than
     `CUSP_CELLS` (40) cells that leaves opposite (`CUSP_TURN` 2.09 rad) to
     both other arms, which leave together (`CUSP_OPEN` 1.75 rad), is a cusp
     (the middle of 3): the stroke that starts at the tip of the cusp is
     merged with the stroke that ends at the junction, so the pen goes out
     along the cusp to its tip (carried to the fill edge like a free end)
     and back on the same line, and the turn is put back at the edge of the
     ink after smoothing. A smooth open stroke with one end at a junction and
     one free end starts at the junction end unless its free end is the top
     end (in the upper half of the stroke above the junction end: the
     shoulder of r starts at the stem; the stem of T, the arms of K and y,
     the arches of h, n, m, the top of 6 and the hooks of 9, Q and & keep
     their starts). Every other glyph gives the same line as the true shape
     line. Hack Regular: e 1 stroke (true shape 2), 3 1 stroke (2), r 2
     strokes with the arch from the stem to the right, 291 units longer for
     3 (the middle arm is run twice).
- `stats(paths)` → `{ paths, strokes, dots, closed, open, points, length }`:
  number of paths, strokes (two or more points; was `lines` in Build 27), dots
  (one-point paths, a filled shape or a small spot with no stroke to follow),
  closed and open paths, points and total length in font units (`length` is
  rounded).
- `pathLength(points, closed)` → length of one polyline in the units of the
  points; a closed loop counts the edge from its last point back to its
  first once.

In `js/app.js`, `strokeFor(glyph)` caches the result per picked glyph,
`strokeVersion` (`refresh()` bumps it) and the kind of line (`state.strokeLine`:
`'shape'` or `'follow'`, saved as `line` in `fontcraft.ui.v1`, default
`'shape'`) and passes `{ char, line }` (the picked character).
`drawGlyphCanvas` draws each path as a smoothed quadratic curve (midpoint
smoothing) with a paper halo (5.5 px, 0.82) and an accent line (2.2 px
round), a 3 px dot for a one-point path, a numbered start disc for every
stroke with two or more points (paper ring 7 px, accent disc 5.6 px, 9 px
bold number), and the label `Center stroke · writing order` (shape) or
`Follow line · writing order` (follow). The flash text uses `strokes` and
says the strokes are in writing order (`strokeOnFlash()`): in follow mode
`Follow line on: N strokes · L units in writing order: the pen path to
follow with a brush or nib. Numbered dots mark where each stroke starts.`
and `Follow line off.` when hidden. Build 30 adds the ribbon select
`#stroke-line` (`True shape`, `Follow line`), View › `Line: true shape`
(`line-shape`) and `Line: follow (calligraphy)` (`line-follow`) with ticks,
and `setStrokeLine(line)`, which turns the line on and flashes the text.
Build 31 adds the art layer of a letter (`glyph.art`, see `js/model.js`):
`glyphArt(glyph)` returns it or `null`; `copyLinePaths(paths)` copies
`{ closed, points: [{ x, y }] }`; `applyLineToArt()` (`Apply line` in Layers
and the ribbon `#layer-apply-btn`) copies the live line into `glyph.art` in
one `mutate` step (one Undo step); `refreshArtFromLine()` copies the line
again and records the kind; `removeArt()` deletes `glyph.art`;
`toggleArt()` / `toggleOutlines()` flip `art.visible` (saved, undoable) /
`state.showOutlines` (session only); `updateLayersPanel()` fills
`#layer-outlines-info`, `#layer-art-info`, the eyes, the buttons and
`#layer-hint`. `drawGlyphCanvas` draws the live line while the letter has no
art layer; with a layer it draws `art.strokes` when `state.showStroke` and
`art.visible` (also during drags), with the label `Art layer · writing
order`. View items `art-apply`, `art-refresh`, `art-remove`, `outlines`.
Build 32 adds the brush ribbon: `applyBrushToArt()` (`Brush to art layer`, the
ribbon `#layer-brush-btn` and View › `Brush to art layer` / `art-brush`) takes
the Follow line (`copyLinePaths(strokeFor(glyph, 'follow'))`),
`Brush.ribbon(paths, { nib, width, thin })` makes the ribbons, and one
`mutate` sets `glyph.art = { name: 'Art', visible: true, line: 'follow',
style: 'brush', brush: { nib, width, thin }, strokes }` (one Undo step).
`refreshArtFromLine()` redraws a brush layer from the outlines with its stored
brush; `brushOptions()` / `setBrush()` read and clamp `state.brush { nib,
width, thin }` (thin in percent, saved as `brush` in `fontcraft.ui.v1`);
`artFlash` / `artLineName` / `updateLayersPanel` name brush layers (`Art ·
Brush · N ribbons`, flash `Brush drawn in the art layer from the Follow line:
N ribbons · nib X°, W units wide, thin T%. The outlines are unchanged.`).
`drawGlyphCanvas` fills filled paths first (nonzero, accent 0.86, paper
keyline 1.2 px) then draws open line strokes, with the label `Art layer ·
brush` for a brush layer. `strokeFor(glyph, kind)` accepts a forced line.
Build 33 adds `flare` and `curl` (percent, default 0) to `state.brush`, the
sliders `#brush-flare` and `#brush-curl`, and `…, flare N%, curl N%` (only
when not 0) in `brushFlash`; `applyBrushToArt` passes both to `Brush.ribbon`
and to the stored `art.brush`.

Build 34 adds the card: `applyCardToArt()` (`Card to art layer`, the ribbon
`#layer-card-btn` and View › `Card to art layer` / `art-card`) takes
`Model.glyphBounds(glyph)` as `{ x0: xMin, y0: yMin, x1: xMax, y1: yMax }`,
`Card.card(box, cardOptions())` makes the paths, and one `mutate` sets
`glyph.art = { name: 'Art', visible: true, line: 'shape', style: 'card',
card: { pad, radius, border, pattern }, strokes }` (one Undo step).
`refreshArtFromLine()` redraws a card layer around the outlines with its
stored `art.card`; `cardOptions()` / `setCard()` read and clamp `state.card`
(saved as `card` in `fontcraft.ui.v1`); `cardFlash` / `artFlash` /
`artLineName` / `updateLayersPanel` name card layers (`Art · Card · N
shapes`, flash `Card drawn in the art layer around the outlines: 1 card ·
pad P units, corner R, border B, stripes. The outlines are unchanged.`).
`drawArtFills(ctx, map, paths, col)` holds the filled-path drawing; for a
card layer `drawGlyphCanvas` calls it behind the outlines (the letter is
drawn on top) and labels the layer `Art layer · card`.

## `js/brush.js`

The brush ribbon for the art layer (Build 32; swash ends Build 33).
`window.FontCraftBrush`; in
Node `require('./js/brush.js')` (no other module needed). It turns the center
line paths of `js/stroke.js` (the Follow line) into closed, filled ribbon
paths in font units. Fresh JavaScript, no copied code.

- `DEFAULTS { nib: 30, width: 70, thin: 0.2, flare: 0, curl: 0 }`; `LIMITS {
  nib: [0, 180], width: [10, 400], thin: [0, 0.8], flare: [0, 100], curl: [0,
  100] }`; `cleanOptions(options)` clamps and fills the defaults (flare and
  curl as whole percents).
- `ribbon(paths, { nib?, width?, thin?, flare?, curl? })` → `[{ closed: true,
  fill: true,
  points: [{ x, y }] }]`. Skips a path with no points; a closed one-point
  path is skipped.
  1. **Smooth line:** the path is flattened like the canvas draws it — the
     control points joined through their midpoints with quadratic curves
     (`FLAT_STEPS` 6 samples each) and the loop closed for a closed path.
  2. **Samples:** evenly spaced along the line, `STEP_MIN` 2 units apart and at
     most `SAMPLES` 360 per stroke (so a ribbon has at most 720 points).
  3. **Width:** at each sample the tangent `t` gives `nibFactor = |tx·sin φ −
     ty·cos φ|` (0 when the path runs along the nib edge, φ = nib degrees) and
     `down = (1 − ty) / 2` (1 straight down, 0 straight up, 0.5 sideways);
     `edge = nibFactor × (0.35 + 0.65 × down)`, `w = width × (thin + (1 −
     thin) × edge)`. On a straight downstroke the edge is 1 at nib 30°; an
     upstroke is thin; along the nib it is `thin × width`.
  4. **Taper:** an open stroke tapers over `min(0.16 × length, 1.1 × width)`
     at both ends down to `TIP` 0.12 of the width. With a swash (step 7) the
     end tapers to `joinF = 0.28 + 0.72 × (1 − curl)` instead.
  5. **Edges:** left and right edge = the path point ± half the width along
     the normal. Open stroke: left edge forward + right edge back in one
     closed ring. Closed stroke: the left loop and the right loop with
     opposite winding (outer edge and hole); a loop with area < 4 is dropped.
  6. **Dot:** a one-point path becomes a 14-point round dab of radius 0.36 ×
     width.
  7. **Swash (Build 33, open strokes only):** with `flare > 0` or `curl > 0`
     each open end gets a tail (`endSwash`, `SWASH_STEPS` 26 samples). The
     tail starts at the end point with width `wJoin = base width × joinF`
     (continuous with the stroke edges), heading out along the tangent `t`,
     and turns by `total = toNib + curl × 2π × CURL_TURN (0.95)` toward the
     nib edge direction `u` with `dot(u, t) ≥ 0` (`toNib` = angle from `t` to
     it; sign `s` = side of that turn). The heading follows a log spiral that
     closes up: `θ(u) = θ0 + s × total × ln(1 − SPIRAL·u) / ln(1 − SPIRAL)`
     (`SPIRAL` 0.72), so the turn tightens toward the tip. Length `Ls =
     width × (SWASH_BASE 0.35 + SWASH_FLARE 3.0 × flare + SWASH_CURL 4.2 ×
     curl)`, at most `max(0.8 × width, 0.5 × length)`. Width at `u`: `wJoin ×
     (1 − u)^0.85 × (1 + SWELL 1.1 × flare × sin(π × min(1, u / SWELL_AT
     0.85)))`, clamped to 1.6 × the turning radius `R = −ln(1 − SPIRAL) × Ls
     × (1 − SPIRAL·u) / (SPIRAL × total)`; it ends at width 0, so the tail
     ends in one sharp point. With no curl the tail is a long swelled wedge;
     with curl it winds about 340° at 100 %. A tail is dropped when its
     length is under 1 unit. Closed strokes and dots have no ends and ignore
     flare and curl.
  8. Coordinates are rounded to whole font units; loops with fewer than 3
     points or area < 2 are dropped.
- `flatten(points, closed)` is exported for tests; `ribbon` is deterministic.

## `js/card.js`

The card behind the letter for the art layer (Build 34).

Node `require('./js/card.js')` (no other module needed). It takes the bounds
of the outlines and returns closed, filled paths in font units for the art
layer: `[{ closed: true, fill: true, points: [{ x, y }] }]`. It never reads
or changes the outlines.

- `DEFAULTS` `{ pad: 80, radius: 60, border: 24, pattern: 'stripes' }`;
  `LIMITS` `{ pad: [0, 300], radius: [0, 240], border: [0, 80] }`; `PATTERNS`
  `['none', 'stripes', 'dots', 'checks']`; `cleanOptions(options)` rounds and
  clamps the numbers and keeps a known pattern (anything else is `'stripes'`).
- `card(box, options)` with `box = { x0, y0, x1, y1 }` (the bounds of the
  outlines) returns the paths:
  1. **Inner rectangle:** the box plus `pad`. **Outer rectangle:** the inner
     one plus `border` on each side.
  2. **Frame** (`border > 0`): one closed path, the outer rounded rectangle
     (`roundedRect`, `ARC_STEPS` 5 samples per corner, radius cut to half the
     shorter side, 4 corners when the radius is 0) followed by the inner
     rounded rectangle with the opposite winding, so the frame fills with a
     hole. The inner radius is `max(0, radius − border)`.
  3. **Pattern** (`pattern` not `none`): shapes inside the inner rectangle,
     cut to its rounded corners. Cell size `cell = max(24, round(min(w, h) /
     7), ceil(sqrt(w × h / 96)))`, at most about 96 cells.
     - `stripes`: horizontal bars `max(6, round(cell / 2))` tall, one cell
       apart from the bottom; each bar is inset by the corner gap at its top
       and bottom (`insetAt`).
     - `dots`: a `cols × rows` grid (`cols = floor(w / cell)`) of 12-point
       discs of radius `max(4, round(0.22 × min(cw, ch)))`, kept when the
       disc fits inside the rounded rectangle with 6 units to spare
       (`insideRounded`).
     - `checks`: one square in two of a gingham board, 3 units of gap, kept
       when all four corners are inside the rounded rectangle.
  4. Paths with fewer than 3 points or area < 2 are dropped; coordinates are
     whole font units clamped to ±16384. A box with no size returns `[]`, and
     so does a card with `border: 0` and `pattern: 'none'`.

## `js/icons.js`

Button icons (Build 35; undo, redo and effect icons, Build 36).

Node `require('./js/icons.js')` (no other module needed).

- `ICONS`: map of name → inner SVG markup (paths, rects and circles on a
  16 × 16 grid, `currentColor` stroke 1.4; solid dots carry
  `fill="currentColor" stroke="none"`); `NAMES`: the 50 names in order
  (Build 36 adds `undo`, `redo` and `effect`).
  `SIZE` is 16.
- `svg(name, className)` returns the
  `<svg class="btn-ico" viewBox="0 0 16 16" aria-hidden="true"
  focusable="false" fill="none" stroke="currentColor" stroke-width="1.4"
  stroke-linecap="round" stroke-linejoin="round">…</svg>` of one icon, or
  `''` for an unknown name. `className` replaces `btn-ico`.
- `apply(root)` puts the icon of every `[data-ico]` element in `root` (the
  document by default) before its label with `insertAdjacentHTML('afterbegin')`
  and returns how many it added. An element that already has a `.btn-ico`
  child, or an unknown name, is skipped. With no DOM (Node) it returns 0.

## `js/effects.js`

Distort effects (Build 36, from GeoCraft / VectorCraft, `storytold/vectorcraft`).
Pure math, no DOM. Node `require('./js/effects.js')` (loads `js/curve.js`).

- `EFFECTS`: `[{ id, name }]` — `pucker` Pucker & Bloat, `roughen` Roughen,
  `tweak` Tweak, `twist` Twist, `zigzag` Zig Zag, `warp` Warp.
- `WARP_STYLES`: the 15 `[id, label]` pairs of Warp: `arc` Arc, `arcLower`
  Arc Lower, `arcUpper` Arc Upper, `arch` Arch, `bulge` Bulge, `shellLower`
  Shell Lower, `shellUpper` Shell Upper, `flag` Flag, `wave` Wave, `fish`
  Fish, `rise` Rise, `fisheye` Fisheye, `inflate` Inflate, `squeeze`
  Squeeze, `twist` Twist.
- `PARAMETERS[kind]`: the dialog fields `{ key, label, min?, max?, step?,
  options?, def }` — `pucker` amount −200..200 (def 40); `roughen` size
  0..200 (20), detail 1..100 (20), points `corner` / `smooth`; `tweak`
  moveH / moveV −300..300 (40); `twist` angle −360..360 (45); `zigzag`
  size 0..200 (30), ridges 1..20 (4), points `corner` / `smooth`; `warp`
  style, bend −100..100 (50), horizontal −100..100 (0), vertical
  −100..100 (0), orientation `horizontal` / `vertical`.
- `defaults(kind)` → the default options. `cleanOptions(kind, options)` →
  defaults filled, numbers clamped to their range, unknown choices back to
  the default; an unknown kind gives `{}`.
- `bounds(contours)` → `{ x0, y0, x1, y1, w, h, cx, cy }` of the flattened
  outlines, or `null` when there are none.
- `puckerBloat`, `roughen`, `tweak`, `twist`, `zigZag`, `warp` and
  `apply(contours, kind, options)` → a new contour list in whole font
  units; the input is not changed, an unknown kind copies the contours,
  `apply(null, …)` gives `[]`.
  - `puckerBloat`: positive amount moves anchors toward the centre and
    handles away (bloat); negative does the other way (pucker).
  - `roughen`: fixed-seed jitter (seed 1), spacing `max(6, 1000 / detail)`
    units, 6..240 points, corners at 20° (smooth at 150°).
  - `tweak`: points about 60 units apart (4..160) move by up to moveH and
    moveV (seed 7).
  - `twist`: points turn around the centre by the full angle there and
    none on the outer circle; curves refit with tolerance 1.2 and corners
    at 60°.
  - `zigZag`: `ridges` evenly spaced along each segment, pushed out along
    the normal, alternately in and out.
  - `warp`: the VectorCraft WarpNet Bézier patch from the bounds of the
    outlines (`u` across, `v` down from the top); the 15 styles build the
    net (`arcRow`, `arcRows`, `styleNet`, `bicubicNet`, `warpNetAt`);
    curves refit with tolerance 1.2 and corners at 60°. No bend and no
    distortion copies the contours.
- `warpPoint(style, b, dh, dv, aspect, x, y)` — the GeoCraft warp map on
  normalized coordinates (−1..1, y down); kept for the identity test, not
  used by `warp`.

## `js/pointmenu.js`

The right-click menu of the canvas (Build 35). Plain data, no DOM.

- `KINDS`: `['node', 'handle', 'anchor', 'curve', 'shape', 'empty']`.
- `title(hit, info)`: `Point 1 · outline 2`, `Handle 2 · outline 1`,
  `Shape 2 · anchor`, `Outline 1`, `Shape 1`, `Glyph <name>` (or `Canvas`).
- `items(hit, info)` with `hit = { kind, contour, node? }` and `info =
  { smooth, shapes, contours, clipboard, glyph, name }`: the rows
  `{ cmd, label, key?, hint?, disabled? }` and `{ sep: true }` between
  groups.
  - `node`: `convert` (label `Convert to corner` when `smooth`, else
    `Convert to smooth`), `delete-point` (`Del`), `select-shape`,
    `copy-outline`, `delete-shape`.
  - `handle`: `handle-block`, `delete-point` (`Delete handle`),
    `select-shape`, `copy-outline`, `delete-shape`.
  - `anchor`: `select-shape`, `reverse`, `simplify`, `merge` (off under
    two shapes), `copy-outline`, `paste-outline` (off without a clipboard),
    `delete-shape`.
  - `curve`: `add-point`, `select-shape`, `copy-outline`, `delete-shape`.
  - `shape`: `select-shape`, `copy-outline`, `paste-outline`,
    `delete-shape`.
  - `empty`: `fit` (`F`), `zoom-in`, `zoom-out`, `paste-outline` (off
    without a clipboard or a glyph), `copy-outline` (off without outlines).
  An unknown hit gives `[]`.
- `COMMANDS`: every `cmd` the rows use (`convert`, `delete-point`,
  `add-point`, `select-shape`, `reverse`, `simplify`, `merge`,
  `copy-outline`, `paste-outline`, `delete-shape`, `handle-block`, `fit`,
  `zoom-in`, `zoom-out`); `js/app.js` `runPointCommand` has one branch for
  each.

## `js/trace.js`

Picture tracing, the Black and White half of VectorCraft's Image Trace
(`storytold/vectorcraft`, `crates/trace/src/params.rs`).

- `PRESETS`: the six Black and White presets with VectorCraft's values:
  `default`, `black-and-white-logo`, `sketched-art`, `silhouettes`,
  `line-art`, `technical-drawing` — `{ id, name, threshold, paths, corners,
  noise, snap }`.
- `DEFAULTS` = `{ threshold: 128, paths: 50, corners: 75, noise: 25, snap: false }`.
- `settings(options)` → clamped settings; `presetSettings(id)` → a preset's
  values.
- `buildMask(imageData, threshold, out?)` → `Uint8Array` ink mask: alpha > 127
  and luminance < threshold.
- `denoise(mask, W, H, noise)` → removes ink areas smaller than `noise`
  pixels and fills enclosed paper areas smaller than `noise` pixels.
- `edgeLoops(mask, W, H)` → boundary rings of pixel corners (ink on the
  right), outer loops and holes.
- `trace(imageData, placement, options)` → `{ contours, paths, anchors }`.
  `imageData` is `{ width, height, data }` (RGBA); `placement` is
  `{ x, y, width, height }` in font units (lower-left corner and size). The
  pixel edge is simplified with closed RDP (0.75 px at Paths 100, 1.10 px at
  50, 1.75 px at 0 — wider than VectorCraft's 0.08 / 0.33 / 0.78 because
  FontCraft fits the bare pixel staircase), fitted with
  `Curve.fitPolygon` (corners `90 − 55 × corners / 100` degrees) and, with
  Snap, straightened (2.5°, 0.5 px; near-straight curves become lines).
  Outer contours come out clockwise, holes counter-clockwise.

## `js/vendor/craft-polyclip.js`

Copy of PluginsCraft `include/craft-polyclip.js` (polygon-clipping 0.15.7,
MIT). Browser global `window.polygonClipping`; in Node it is required by
`js/vector.js`. Do not edit it here; update it from the plugin when the plugin
updates.

## `js/craft-fonts.js`

The catalog of fonts used by the other Craft apps, from `xoxide101/craft-fonts`
at a pinned commit:

- `repo` = `'xoxide101/craft-fonts'`, `commit` = full 40-character hash,
  `rawBase` = pinned `raw.githubusercontent.com` URL ending in `/`.
- `fonts`: 7 entries `{ family, style, file, bytes, scripts, licence,
  licenceFile, sha256, source, used }`.
- `urlFor(entry)`, `licenceUrlFor(entry)`, `labelFor(entry)`.

To move the catalog to a newer commit of `craft-fonts`, edit `commit`, the
`file` and content fields together (the tests check the shape, the seven
entries and that the URL base is pinned).

## `js/builtin.js`

The built-in default fonts (Build 23): real TrueType files inside the app, so
Load, Reference and QuickLook trials work without a network link. The bytes
are base64 in `js/builtin/<id>.js` (one classic script per style, loaded on
demand; they fill `globalThis.FontCraftBuiltinData[id]`). Browser global
`window.FontCraftBuiltin`; Node `require('./js/builtin.js')`.

- `SOURCE` — `{ repo: 'source-foundry/Hack', commit, url, licence: 'MIT',
  copyright: 'Copyright 2018 Source Foundry Authors' }`.
- `FONTS` — 5 entries `{ id, family, style, file, fileBase, bytes, sha256,
  source? }`: `hack-regular`, `hack-bold`, `hack-italic`, `hack-bolditalic`
  (Hack; TrueType, 2048 upm, 1,573 to 1,655 glyphs) and, from Build 37,
  `vegan-style` (Vegan Style Personal Use Regular, Billy Argel Fonts; TrueType,
  1000 upm, 284 glyphs, 196,432 bytes, sha256 `2085c78f…`) with its own
  `source` record (`name`, `site`, `page`, `url`, `licence: 'Personal use
  only'`, `copyright`, `note`). The data is in `js/builtin/hack-*.js` and
  `js/builtin/vegan-style.js`; the Vegan terms are verbatim in
  `js/builtin/licenses/vegan-style-terms.txt`. `file` is the data script,
  `fileBase` the source name after Load.
- `find(id)` → the entry, or null; `label(entry)` → `'Hack Regular'` ('' for
  null).
- `sourceOf(entry)` → `entry.source`, else `SOURCE`; `licenceOf(entry)` →
  `'MIT'` or `'Personal use only'`; `sourceText(entry)` → the one-line source
  and licence note of the Fonts dialog.
- `decode(base64)` → `Uint8Array` (works in the browser and in Node).
- `load(id)` → `Promise<Uint8Array>`: resolves from the loaded data, else a
  script tag loads `entry.file` (Node requires the data script); rejects for an
  unknown id or a script error.
- `loadSync(id)` → `Uint8Array` now (Node requires the data script; throws for
  an unknown id or missing data).

## `js/myfonts.js`

My fonts (Build 37): the font files the user adds to FontCraft, kept in this
browser only. Browser global `window.FontCraftMyFonts`; Node
`require('./js/myfonts.js')` loads the rules only (there is no database in
Node, so the database calls reject with `no local database`).

- `DB_NAME` = `'fontcraft.myfonts'`, `DB_STORE` = `'fonts'`, `PREFIX` =
  `'myfont:'`, `EXTENSIONS` = `['ttf', 'otf', 'woff', 'woff2']`, `MAX_BYTES` =
  32 MB, `SAMPLE` = `'Handgloves 0123 {} <> //'`.
- `extension(name)`, `accepts(name)`; `idOf(key)` → `'myfont:<key>'`,
  `isId(id)`, `keyOf(id)`.
- `kindName(format)` → `'TrueType'` or `'OpenType (CFF)'`; `label(rec)` →
  family and style, else the file name, else `'Font'`; `kb(size)`; `meta(rec)`
  → `'192 KB · TrueType · 284 glyphs'`.
- `clean(rec)` → good record or null (`key` and `name` non-empty, bytes at
  least 12; `format` `'truetype'` or `'cff'`; `upm` 1000 fallback);
  `cleanList(list)`; `sort(list)` newest first, then by label.
- `makeRecord(name, bytes, sfnt, added)` → a record `{ key: sfnt.key, name,
  family, style, format, glyphs, upm, size, added, bytes }` with the sfnt
  bytes copied into an ArrayBuffer (vector font bytes, never a picture);
  throws for no data, more than 32 MB or a font without a key.
- `list()` → `Promise<record[]>`; `get(key)` → `Promise<record|null>`;
  `put(rec)` → `Promise<record>`; `remove(key)` → `Promise<void>`. IndexedDB
  store `fonts` with keyPath `key`.

## `js/pdf.js`

Preview PDF writer (Build 38). Browser global `window.FontCraftPDF`; Node
`require('./js/pdf.js')`. No DOM.

- `build(pages, meta)` → `Uint8Array`: a PDF 1.4 file. `pages` is
  `[{ jpeg, width, height, dpi }]` (at least one page with non-empty JPEG
  bytes and positive width and height; other entries are skipped). Each page
  holds one JPEG image XObject (`/DCTDecode`, `/DeviceRGB`, 8 bits) drawn
  over the whole page (`q w 0 0 h 0 0 cm /Im0 Do Q`); `/MediaBox [0 0 w h]`
  with `w = width × 72 / dpi`. Objects: 1 Catalog, 2 Pages, 3 Info, then 3
  per page (Page, contents, image). Info: `/Producer (FontCraft PDF writer)`,
  `/Creator`, `/Title`, `/Author`, `/Subject` (ASCII, escaped) and
  `/CreationDate` from `meta.date` or now. The xref table has 10-digit
  offsets, `trailer`, `startxref`, `%%EOF`. Throws when there is no page.
- `pageSize(width, height, dpi)` → `{ w, h }` in points (2 decimals;
  `612 × 792` for a Letter page at any DPI; 72 DPI when dpi is missing or
  bad; `612 × 792` for bad width or height). `cleanText(value, max)` →
  ASCII-only text with backslash, `(` and `)` escaped.

## `js/sheets.js`

Preview page layout for any font (Build 38). Browser global
`window.FontCraftSheets`; Node `require('./js/sheets.js')`. Pure.

Constants: `MIN_SIZE` 4, `MAX_SIZE` 255, `SIZES` `[4, 5, 6, 8, 10, 12, 16,
24, 36, 48, 72, 96, 120, 144, 180, 216, 255]`, `MAX_SIZES` 40, `DPIS`
`[72, 96, 150, 300, 600]`, `MIN_DPI` 36, `MAX_DPI` 1200, `DEFAULT_DPI` 150,
`MIN_RES` 4, `MAX_RES` 255, `DEFAULT_RES` 96, `SAMPLE` `'Handgloves 0123'`,
`PAGE_PT` `{ w: 612, h: 792 }` (US Letter), `MARGIN` 36, `HEADER` 30,
`MAP_COLS` 8, `MAP_ROWS` 8, `MAX_MAP_PAGES` 8.

- `clampInt(value, min, max, fallback)`; `cleanSizes(input)`: a string or an
  array → whole points clamped to 4..255, sorted, without repeats, at most
  40; empty or bad input → `SIZES`. `cleanDpi`, `cleanRes`, `cleanSample`
  (single spaces, ≤ 80 chars, fallback `SAMPLE`).
- `workSize(width, height, pct, max)` → `{ width, height, k }` or null:
  picture size before tracing; `pct` 1..255 % gives `k = min(pct/100,
  max/longSide)`, so small pictures enlarge and the long side stops at
  `max`; without `pct`, `k = min(1, max/longSide)` (shrink only).
- `pagePx(dpi)` → `{ w, h }` pixels of one Letter page at dpi; `labelOf(size)`
  → `'12 pt'`; `rowHeight(size)`; `mapCell(col, row)`; `mapLabel(cp)` →
  `'U+0041'`.
- `plan({ family, style, sample, sizes, dpi, res, cps, include })` → `{ family,
  style, title, sample, sizes, dpi, res, pages, mapTotal, mapShown }`. Pages
  are in points from the page top-left corner: `{ kind: 'sizes', rows:
  [{ size, top, height, baseline, labelY, text }] }` (header 30 + margin 36,
  rows break to a new page before they pass the bottom margin) and `{ kind:
  'map', cells: [{ cp, ch, col, row, x, y, w, h, cx, base, labelY, glyphSize,
  labelSize }] }` (64 per page, sorted cps, at most 8 pages; the glyph
  baseline sits 24 pt above the cell bottom). Every page gets `number`,
  `count` and `title`. `include.sizes` / `include.map` false leave those
  pages out. `summary(plan, glyphs, upm)` → the one-line settings summary.

## `js/glyphsvg.js`

One letter as an SVG file (Build 38). Browser global
`window.FontCraftGlyphSVG`; Node `require('./js/glyphsvg.js')`. Pure.

- `INK` `'#111111'`, `ART` `'#2f6fed'`; `cleanColor(value, fallback)` →
  `'#rrggbb'` (accepts `#rgb` / `#rrggbb`, lower case) or the fallback.
- `bounds(contours)` → `{ xMin, yMin, xMax, yMax }` in font units or null.
- `pathData(contours, dx, dy)` → SVG path text (TrueType nodes: L for
  on-curve points, Q for control points, implied on-curve midpoints, Z per
  contour; y is flipped, dx/dy shift in SVG space).
- `artParts(art, dx, dy)` → `{ fills, lines, paths }` from `glyphArt()`
  strokes (`fill: true` closed paths fill; the rest stroke).
- `svg({ contours, art, color, artColor, paper, padding, title })` → SVG
  document text (`''` when there is nothing to draw): viewBox around the
  outlines plus art bounds plus padding (default 40), width/height
  attributes, optional `<title>`, optional paper `<rect>`, `<g id="art">`
  with fills and strokes in `artColor`, `<g id="outlines">` with one
  `<path>` in `color`.
- `letterName(cp)` → `'A.svg'` for `A-Z a-z 0-9`, else `'U+XXXX.svg'`;
  `'letter.svg'` without a code point.

## `js/fillmiss.js`

Drafts of missing characters for the Generate missing dialog (Build 41; more
sets, two marks and the horn in Build 42; twelve sets, three marks, mark gap
and size, and custom() for one character in Build 43).
Browser global `window.FontCraftFillMiss`; Node `require('./js/fillmiss.js')`.
Pure, no DOM; reads the font model only (and `Model.glyphName` for the draft
names). A font is a FontCraft project model (`unitsPerEm`, `glyphs` as an
object or an array of `{ name, cp, advance, contours }`).

- Constants: `SETS` twelve entries: `{ id: 'latin1', label: 'Latin-1 Supplement',
  ranges: [[0xa0, 0xff]] }` (96), `latinExtA` (U+0100–U+017F, 128),
  `latinExtB` (U+0180–U+024F, 208), `latinExtAdd` (U+1E00–U+1EFF, 256),
  `latinExtC` (U+2C60–U+2C7F, 32), `latinExtD` (U+A720–U+A7FF, 224),
  `latinExtE` (U+AB30–U+AB6F, 64), `latinExtF` (U+10780–U+107BF, 64),
  `greek` (U+0370–U+03FF, 144), `greekExt` (U+1F00–U+1FFF, 256), `cyrillic`
  (U+0400–U+04FF, 256), `cyrSupp` (U+0500–U+052F, 48) — 1,776 characters;
  `MARKS` (combining mark → spacing characters of a font that can stand for
  it: `0x300: [0x60, 0x2cb]`, `0x301: [0xb4, 0x2ca, 0x384]`,
  `0x302: [0x2c6, 0x5e]`, `0x303: [0x2dc, 0x7e]`, `0x304: [0xaf]`,
  `0x306: [0x2d8]`, `0x307: [0x2d9]`, `0x308: [0xa8]`, `0x30a: [0x2da]`,
  `0x30b: [0x2dd]`, `0x30c: [0x2c7]`, `0x313: [0x1fbf]`, `0x314: [0x1ffe]`,
  `0x327: [0xb8]`, `0x328: [0x2db]`, `0x342: [0x1fc0]`); `MARK_NAMES` names
  26 marks (the 16 of `MARKS` plus 10 drawn-only ones: Build 42: 0x309 hook
  above, 0x30f double grave, 0x311 inverted breve, 0x31b horn, 0x323 dot
  below, 0x325 ring below, 0x326 comma below, 0x331 macron below, 0x332 low
  line; Build 43: 0x345 iota subscript); `BELOW` `[0x323, 0x325, 0x326, 0x327,
  0x328, 0x331, 0x332, 0x345]`; `HORN` `0x31b`; `DIRECTIONS` `['none',
  'flipH', 'flipV', 'rot180']`; `DEFAULT_GAP_PCT` 3; `DEFAULT_SCALE_PCT` 100;
  `SIMILAR` (Ø 0xd8 → O, ø 0xf8 → o, Œ 0x152 → O, œ 0x153 → o, Ł 0x141 → L,
  ł 0x142 → l, Đ 0x110 → D, đ 0x111 → d, Ħ 0x126 → H, ħ 0x127 → h, Ŧ 0x166 →
  T, ŧ 0x167 → t, Ð 0xd0 → D, Æ 0xc6 → A, æ 0xe6 → a); `MAX_DRAFTS` 1800;
  `SOURCE_CPS` (sorted code points that matter: the twelve sets, the base
  letters, the spacing marks and the similar letters).
- `nameFor(cp)` → `Model.glyphName(cp)` (`uni00E9`), else `uniXXXX`.
- `coverage(font, setIds)` → `[{ id, label, total, missing }]` for the chosen
  set ids (all sets when `setIds` is not an array; unknown ids are ignored).
  A glyph for the code point counts as present with or without an outline.
- `missing(font, setIds)` → sorted code points of the chosen sets that have
  no glyph.
- `draft(font, cp, opts)` → one draft or `null` when no rule applies (it does
  not check whether the font already has the character). `opts`: `{ gapPct,
  scalePct }` (see below).
- `plan(font, setIds, opts)` → `{ drafts, missing, made, leftOut }`: `drafts`
  for the missing characters where a rule applies, at most `opts.limit`
  (whole number clamped to 0…`MAX_DRAFTS`; 1,800 by default), `missing` the
  number of missing characters, `made` the number with a draft, `leftOut`
  the drafts beyond the limit; `opts.gapPct` and `opts.scalePct` go to every
  draft.
- A draft: `{ cp, ch, name, method, note, advance, contours, base }`;
  `method` is `'composed'`, `'dotless'`, `'similar'` or `'custom'`;
  `contours` are FontCraft contours (arrays of `{ x, y, on }`, whole units
  inside ±16384, at most 128 outlines of 2048 nodes; outer outlines
  clockwise, holes counter-clockwise); `base` is `{ cp, ch, contours,
  advance }` of the letter the draft was built from, or `null` (the studio
  shows it beside the draft). `note` examples: `Built from e and a drawn
  acute mark. Check the mark position.`, `Built from e and the mark ´
  (U+00B4) in this font. Check the mark position.`, `Made from i by removing
  its dot.`, `Copied from O, a similar letter. Check the shape.`
- Rules in order: dotless i (0x131) = the outlines of i without the outline
  that holds its dot (i needs two outlines or more); composed letter = the
  NFD base letter plus one, two or three marks (NFD parts 2 to 4; the font's
  mark outline or a drawn mark: `synthMark(cp, w, s)` for the 26 marks, sized
  from the base width × 0.45 and the stem width of l or I, gap `max(1,
  round(upm × gapPct / 100))` with gapPct 0–15, default 3; `scalePct` 50–200,
  default 100, multiplies the drawn mark size); one mark is centred over the
  base or under its lowest point (`BELOW`); with two or three marks the above
  marks stack in NFD order (each one above the highest point so far), each
  below mark goes under the lowest point so far, and the horn (`HORN`) sits
  at the right side, its left end at the base right edge minus the gap,
  centred near 82 % of the base height and clipped to the top; the note for
  two or three marks is `Built from A and <m1>, <m2> and <m3>. Check the mark
  positions.` (NFD order); advance = the base advance; more than three marks
  gives no draft; similar letter = a copy of the source outline (a clockwise
  slash outline for Ø and ø).
- `defaultTemplate(font, cp)` → code point of the automatic base letter (NFD
  base, 0x69 for dotless i, `SIMILAR[cp]`) or `null`.
- `templates(font)` → `[{ cp, ch, name, advance }]` for every glyph of the
  font with an outline, sorted by code point.
- `custom(font, req)` → one draft or `null`: make or redo one character.
  `req` is `{ cp, template, markTemplate, direction, gapPct, scalePct }`:
  `template` is the code point of the base letter (null: `defaultTemplate`);
  `markTemplate` is a code point whose outline is stretched into the box of
  each drawn mark (null: the font's spacing mark or a drawn mark);
  `direction` (`DIRECTIONS`) mirrors left-right, mirrors top-bottom or turns
  the base 180° (a mirror reverses each outline so it stays clockwise); a
  character with no marks in its NFD form is a copy of the base. Notes:
  `Built from E (template) and …`, `Built from A and a macron mark copied
  from - (template). Check the mark position.`, `Copied from L (template)
  mirrored left-right. Check the shape.`
- Tests: `fillmiss` 20 (`test/fillmiss.test.js`) and `punct` 7 (`test/punct.test.js`).

Build 42 also updates the end paragraph: `js/fillmiss.js` is `?v=2` and
`js/app.js` `?v=46`, CSS `?v=37`. In `js/app.js`: `fmEdit(i)` adds the draft
(`mutate` + `fmAddDraft`, one Undo step), clears `fillmiss.drafts`, sets
`fillmiss.added = 0`, closes the dialog, calls `leavePen()`, sets
`state.picked = d.cp`, clears `state.selected`, `state.selectedShape` and
`state.tracePreview`, resets `pan`, calls `afterChange()` and flashes `Added
<char> (U+XXXX) to the font and opened it. Undo removes it.`; each row has a
`data-fm-edit` button (**Edit**) between **Accept** and **Reject** and the
`#fm-list` click handler routes it. `#fm-sets` label text still comes from
`FillMiss.coverage` (now six). Tests: `fillmiss` 17 (463 total).

Build 43 adds no storage key of its own: `js/fillmiss.js` is `?v=3`,
`js/app.js` `?v=47`, CSS `?v=38`. Module exports add `MARK_NAMES`,
`DIRECTIONS`, `DEFAULT_GAP_PCT`, `DEFAULT_SCALE_PCT`, `templates`,
`defaultTemplate`, `custom`; `draft(font, cp, opts)` and `plan(font, setIds,
{ limit, gapPct, scalePct })` take the mark settings; every draft carries
`base`. In `js/app.js`: `fillmiss` `{ drafts, added, preview, sets }`,
`fillone` `{ draft, cp, exists, msg }`, `fmOpts` `{ gapPct, scalePct }`
(saved in `fontcraft.ui.v1` as `fmGap`, `fmScale`); `fmSvg`,
`fmThumb(d)` (one draft), `fmBig()` and `fmPreview(i)` fill `#fm-big`
(`#fm-big-draft`, `#fm-big-base`, `#fm-big-cap1`, `#fm-big-cap2`,
`#fm-big-note`); each row's thumbnail is a `[data-fm-prev]` button;
`fmSyncOpts` and `fmOptsChanged(which)` wire `#fm-gap` / `#fm-gap-val` and
`#fm-scale` / `#fm-scale-val` (a change calls `fmMake` again when
`fillmiss.sets` is not empty); `fmMake` stores the sets and passes
`gapPct` / `scalePct`; `fmFillSets` keeps the boxes of `fillmiss.sets`
checked; drafts stay in the list on close and Edit (`fmEdit` splices its
row out and the flash adds `N drafts stay in the list.`), `openFillmiss`
reports kept drafts with `Kept N drafts from the last run.`; `fmSourceFont`
now includes every project glyph with a code point. Make or redo a
character: Edit menu `Make or redo a character…` (command `fillone`) and
`#cell-menu` row `Make or redo this character…` (`[data-makechar]`, calls
`openFillone(cp)`); `#fillone-dialog` (`#fo-char`, `#fo-template`,
`#fo-mark`, `#fo-dir`, `#fo-preview`, `#fo-status`, `#fo-add`, `#fo-edit`,
`#fo-close`); `foParse(text)`, `foGlyphFor(cp)`, `fmHasAnyOutline(cp)`
(project outline, or the source outline when the project has no glyph for
it), `foFillSelects()`, `foUpdate()`, `foPut()`, `foAdd(true|false)`
(`Add and edit`), `foOpenGlyph(cp)`, `openFillone(cp)`. The button reads
**Replace** when `fmHasAnyOutline(cp)`. CSS is `?v=38` (`.fm-opts`,
`.fm-big*`, `.fo-*`, sticky `menu` in both dialogs). Tests: `fillmiss` 20
(466 total).

Build 44 (font previewer, View menu `Preview all fonts…`, command
`fontbrowse`): new `js/fontbrowse.js` `?v=1`; `js/app.js` `?v=48`; CSS
`?v=39`. `#fontbrowse-dialog` (`#fb-sample`, `#fb-preset`, `#fb-size`,
`#fb-size-out`, `#fb-view`, `#fb-cols`, `#fb-grid`, `#fb-status`,
`#fb-close`); `fb` `{ lanes, text, size, view, cols, faces, counter, token }`;
`fbView`, `fbCols`, `fbSize` saved in `fontcraft.ui.v1`;
`fillFontBrowsePresets`, `fontBrowseSync`, `applyFontBrowseText`,
`fontBrowseFile(lane, part)`, `fontBrowseCard(lane)` (`.fb-card`, `.fb-head`,
`.fb-name`, `.fb-kind`, `.fb-main`, `.fb-sizes` with four `.fb-row`
(`.fb-sz`, `.fb-text`), `.fb-info` (`.fb-sum`, `.fb-facts`, `.fb-note`),
`.fb-foot` with the `QuickLook` button `[data-fb-open]`),
`fillFontBrowseCard(lane, card, token)` (faces named `FontCraftBrowse<n>` from
`laneBytes(lane)`, keyed by `quickLookKey(lane)`), `renderFontBrowse`,
`releaseFontBrowseFaces`, `openFontBrowse`; a click on `[data-fb-open]` sets
`ql.text = fb.text`, closes the dialog and calls `tryInQuickLook(id)`. The
grid uses `--fb-cols` and `data-view` (`tiles`/`columns`). Tests: `fontbrowse`
9 (475 total).

Build 45 (punctuation and symbols in `js/fillmiss.js`, Edit menu `Generate
missing…` and `Make or redo a character…`, no new command): `js/fillmiss.js`
`?v=4`; `js/app.js` `?v=49`; CSS stays `?v=39`. Module exports add `PUNCT`
(69 code points, sorted), `isPunct(cp)`, and `MAX_DRAFTS` is 2000 (the 13
sets hold 1,845 entries and 1,828 different characters). `SETS[0]` is
`{ id: 'punct', label: 'Punctuation and symbols', cps: PUNCT }`; `cpsOf(set)`
(`set.cps` or its ranges) is used by `coverage`, `missing` (a `Set`, so ¬ in
latin1 and punct counts once) and `sourceCps` (adds the marks and `j, o, O,
a, S, s, c, C, Y, y`). New rule `punct()`/`punctRule()` after `similar()`:
`stemThickness(font, map)` (scanline `spanAt` across `l` or `I` at 45 % of
the x-height, else 30/60/75 %, else `stemWidth`), `dotOf(map, xh)` (top
outline of `i` or `j` above 55 % of the x-height), `fitLetter`, `arcPts`,
`strokePts`/`stroke`, `barPts`, `rectPts`, `crossLineX`/`crossQuadX`; every
mark is built from the stem `s` (clamped to 30 % of the em), the dot, the
letters above and the heights; `draft()` gives method `'punct'`, notes
`Built from … Check the shape.` (with ` turned 180°`, ` mirrored left-right`,
` mirrored top-bottom` for a direction), `base` = the first letter used;
`custom()` with no template and a punctuation code point calls `punctRule()`
with the direction; `%` and `°` fall back to drawn rings, other marks draw
when the font has no stem or dot. In `js/app.js`: `PUNCT_NEEDS` (0x24 S, 0x40
o and a, 0xA2 c, 0xA5 Y), the `#fo-template` Auto option reads `Auto: the
base letter, or the font's stem for punctuation`, `foUpdate()` names the
missing letter for a mark with no draft, `fmMake()` says `No drafts from N
missing characters: none can be built from the letters in this font.`; CSS
not changed. New set text in `#fillmiss-dialog` and the `#fillone-dialog`
hint. Tests: `punct` 7 (`test/punct.test.js`); `fillmiss` 20 updated (13 sets,
1,845 / 1,828 counts, Latin-1 signs ¡ ¿ × ÷ drafted, an empty font drafts 15
Latin-1 signs). 482 total.

## `js/fontbrowse.js`

Font previewer rules (Build 44): browse all fonts in tiles or columns
(`?v=1`, 54th script, `FontCraftFontBrowse`; `test/fontbrowse.test.js` 9).

- Constants: `SIZE` 28 (the font test), `MIN_SIZE` 12, `MAX_SIZE` 72,
  `SAMPLE` `'Handgloves'`, `MAX_SAMPLE` 120, `VIEWS` `['tiles', 'columns']`,
  `DEFAULT_VIEW` `'tiles'`, `COLS` `[1, 2, 3, 4]`, `DEFAULT_COLS` 2,
  `SAMPLE_COUNT` 4, `KINDS` (the lane kind labels of QuickLook: project,
  source, backup, builtin, myfont), `FORMATS` (`truetype` → `TrueType`,
  `cff` → `OpenType (CFF)`).
- `clampSize(value)` → whole px 12…72, 28 for a bad value; `cleanView(v)` →
  tiles or columns; `cleanCols(v)` → whole 1…4, 2 for a bad value;
  `cleanSample(text)` → one trimmed line of at most 120 characters, `SAMPLE`
  when empty.
- `samples(size)` → the size samples of the font test, whole px 11…160 in
  order: half, three quarters, one and a half and twice the size, without a
  repeat of the font test size (28 → `[14, 21, 42, 56]`, 12 → `[11, 18,
  24]`).
- `kb(bytes)` → `'302 KB'` or `'1.5 MB'` (`''` for 0); `titleOf(lane)` →
  `lane.short` or `family style`; `kindOf(lane)` → the `KINDS` label.
- `rows(lane, info)` → the fact rows `{ label, value }`: Family, Style, From,
  Glyphs, Format (when `info.format` is known), File size (when `info.bytes`
  > 0), Units per em, Ascender, Cap height, x-height, Descender, Average
  width. `info` is `{ upm, glyphs, metrics, format, bytes }` with metrics of
  `Compare.metricsOf` (vertical metrics in font units, rounded × upm).
- `summary(lane, info)` → `'Hack Regular · Default font (built in) · 1,548
  glyphs · TrueType · 302 KB'`.
- `status(lanes, { view, cols, size })` → `'Font previewer: 3 fonts · Tiles,
  2 per row · 28 px.'`.

## `js/phrase.js`

Phrase preview rules (Build 39) and font coverage for the previews (Build 40).
Browser global `window.FontCraftPhrase`;
Node `require('./js/phrase.js')`. Pure, no DOM.

- Constants: `DEFAULT_PHRASE` `'The quick brown fox jumps over the lazy dog.'`,
  `SIZES` `[12, 18, 24, 36, 48, 72, 96, 120]`, `MIN_SIZE` 4, `MAX_SIZE` 255,
  `MAX_ROWS` 12, `MAX_CHARS` 200, `MIN_TRACKING` −100, `MAX_TRACKING` 300,
  `MIN_WORD` −50, `MAX_WORD` 200, `MIN_LEADING` 0.8, `MAX_LEADING` 2.5,
  `DEFAULT_LEADING` 1.25, `ALIGNS` `['left', 'center', 'right']`.
- `cleanPhrase(text)` → phrase text: CRLF / CR to LF, runs of spaces, tabs
  and no-break spaces to one space, each line trimmed, no empty lines at the
  ends, no two empty lines in a row, at most 200 characters; empty →
  `DEFAULT_PHRASE`.
- `cleanSizes(input)` → whole points 4–255 from a string (comma, space or
  `;` between; `18 pt` → 18) or an array: clamped, sorted, no repeats, at
  most 12; empty or bad → `SIZES`.
- `cleanTracking(v)` → −100…300 (default 0); `cleanWordSpace(v)` → −50…200
  (default 0); `cleanLeading(v)` → 0.8…2.5 in steps of 0.05 (default 1.25);
  `cleanAlign(v)` → `left`, `center` or `right` (default `left`).
- `clean(options)` → `{ phrase, sizes, kern, tracking, wordSpacing, leading,
  align, wrap }` with the limits applied (`kern` and `wrap` are true unless
  `false`).
- `spacing(size, options)` → `{ size, label, fontPx, letterSpacingPx,
  wordSpacingPx, lineHeightPx, fontKerning }` for one size: `fontPx` = size
  (4–255), `label` `'48 pt'`, `letterSpacingPx` = tracking × size / 1000,
  `wordSpacingPx` = wordSpacing × size / 1000, `lineHeightPx` = size ×
  leading (2 decimals), `fontKerning` `'normal'` or `'none'`.
- `plan(options)` → `{ options, rows }`: one `spacing` row for each size.
- `summary(options)` → `Kerning on · letter spacing +50 · word spacing -10 ·
  line spacing 1.25 · 4 sizes`.
- `defaults()` → `{ kern: true, tracking: 0, wordSpacing: 0, leading: 1.25,
  align: 'left', wrap: true }` (Reset spacing).
- Build 40: `charsOf(text)` → code points of the visible characters (no
  whitespace), once each, in first-seen order; `coverage(text, cps)` →
  `{ total, have, missing }` (missing: code points not in `cps`, in
  first-seen order); `runs(text, cps)` → `[{ ok, text }]`: a run with
  `ok: true` holds spaces, line breaks and characters the font has, a run
  with `ok: false` holds only characters the font lacks (`cps` a Set or an
  array; the text is unchanged); `usable(cps)` → drawable code points in
  code point order (no controls, no spaces); `sampleFor(cps, max)` → a
  sample of up to `max` characters (default 48, at most 200): letters and
  numbers first (`\p{L}`, `\p{N}`), else every usable character; words of 6
  joined by a space when the font has U+0020; `''` when there is nothing to
  draw; `outlined(glyphs)` → Set of code points of glyphs with an outline
  (a contour of 2 nodes or more): the characters a built project font can
  draw.

## `js/unicode.js`


The whole Unicode range (Build 24): code points, codes, ranges and block
chips for the Add characters dialog. Browser global `window.FontCraftUnicode`;
Node `require('./js/unicode.js')`. No dependencies.

- Constants: `MAX` = 0x10FFFF; `RANGE_MAX` = 20000 (the most code points one
  range token may name); `BLOCKS` = 19 `{ id, name, from, to }` blocks in
  code order (Arrows 2190, Math operators 2200, Misc technical 2300, Box
  drawing 2500, Block elements 2580, Geometric shapes 25A0, Misc symbols
  2600, Dingbats 2700–27BF, Braille patterns 2800, Misc symbols and arrows
  2B00, Private use E000–F8FF, Playing cards 1F0A0, Symbols and pictographs
  1F300, Emoticons 1F600, Transport and map 1F680, Geometric shapes extended
  1F780, Supplemental symbols 1F900, Symbols extended-A 1FA70, Legacy
  computing 1FB00).
- `isCode(cp)` → true for an integer 0…0x10FFFF that is not a surrogate.
- `label(cp)` → `'U+2701'`, `'U+1F600'` (4 digits minimum, uppercase hex);
  `rangeLabel(from, to)` → `'U+2701–U+27BF'` (en dash), or the single label
  when `from === to`.
- `next(cp)` → the next valid code point over the surrogate gap (U+D7FF →
  U+E000); `null` after U+10FFFF or for a bad code.
- `printable(cp)` → the character when it shows in a text field (`A`, `✁`,
  `😀`); `''` for space, controls (C0, DEL, C1), U+00A0 and U+00AD.
- `single(text)` → one code point or `null`. Accepts a single literal
  character; `uniXXXX` (case-insensitive); `uXXXX[XX]`; `U+hex`, `0xhex`,
  `&#xhex;`, `#xhex` (1 to 6 hex digits); `#decimal`, `&#decimal;`; and a
  bare 3 to 6 digit hex code (`2701`, `1F600`, `0041`). Surrogates and codes
  above U+10FFFF give `null`.
- `count(from, to)` → how many valid code points lie in the range.
- `parse(text)` → `{ cps, bad }`: tokens separated by spaces, commas or
  semicolons; each token is one code (`single`), a range (`A-Z`,
  `U+2700-U+27BF`, `U+2700–U+27BF`, `U+2700—U+27BF`, `U+2700..U+27BF`, ends
  in either order, up to `RANGE_MAX` code points), or a run of literal
  symbols or emoji (`✁✂❤`). `cps` is sorted and unique; `bad` lists the
  tokens not understood (words with ASCII letters or digits, unknown codes,
  surrogates, ranges above `RANGE_MAX`).

## `js/imgfont.js`

Pictures to glyphs (Build 24): the rules of the Image to font dialog.
Browser global `window.FontCraftImgFont`; Node `require('./js/imgfont.js')`;
uses `js/unicode.js`.

- Constants: `EXT` (`.png .jpg .jpeg .webp .gif .svg .bmp`), `MAX_ROWS` 64,
  `MAX_COLS` 64.
- `isImage(name)` → the name ends in a picture extension; `stemOf(name)` →
  the file name without folder and extension.
- `cpFromName(name)` → the code point a picture file name stands for, or
  `null`: `X.png` (one character: `A`, `✁`, `😀`), four to six hex digits
  (`2701.png`, `0041.png`, `1F600.png`), `U+2701.png`, `0x2701.png`,
  `uni2701.png`, `u1F600.png` (prefixes case-insensitive). Names like
  `home.png`, `AB.png`, `123.png`, `1.png` is `1` (one character) and
  invalid codes give `null`.
- `plan(entries, opts)` → one row `{ key, cp, state }` per entry
  `{ key, cp }`. `opts` = `{ hasGlyph(cp), hasOutline(cp), replace, free }`.
  States: `add` (new glyph; uses one free slot), `fill` (the glyph is in the
  font, empty), `replace` (it has outlines and `replace` is on), `skip` (it
  has outlines and `replace` is off), `dup` (same character as an earlier
  entry), `nopick` (no valid code point), `full` (no free slot left).
- `summary(rows)` → `{ total, add, fill, replace, skip, dup, nopick, full,
  writes }` with `writes = add + fill + replace`; `writable(state)` → true
  for `add`, `fill`, `replace`.
- `sheet(rows, cols, start)` → `{ rows, cols, cells }`, `cells` =
  `[{ row, col, cp }]`, row by row from the top left, cell *i* gets the
  *i*-th code point from `start` over the surrogate gap (`null` past
  U+10FFFF); rows and columns are kept in 1…64.

## `js/view.js`

The canvas view math used by the studio: the glyph box is laid out on the
cartesian canvas, zoom 1 is "fit" (the whole box in the frame), pan is in font
units (0, 0 = centred).

- Constants: `MIN_ZOOM` = 0.25, `MAX_ZOOM` = 8, `ZOOM_STEP` = 0.25 (one button
  or key step), `WHEEL_STEP` = 1.25 (one wheel notch).
- `clampZoom(value)` → zoom in range, rounded to 3 decimals (`1` for a
  non-number).
- `zoomStep(zoom, direction)` → one 25% step in (`direction >= 0`) or out.
- `zoomWheel(zoom, zoomIn)` → one wheel step ×1.25 or ÷1.25.
- `percent(zoom)` → `'125%'` text for the bottom bar.
- `gridStep(unitsPerEm)` → `{ step, major }` (Build 23): the grid reference of
  the canvas, a step that gives 16 to 32 rows in the em (50 for 1000 upm,
  128 for 2048, 64 for 1024, 256 for 4096; about em / 16 for an unusual em or
  a bad value) and `major` = 4 steps.
- `layout(box, cssW, cssH, zoom, pan, pad)` → `{ scale, originX,
  baselineY, left, top, width, height }`: the draw scale, the screen position
  of font unit (0, 0), and the paper rectangle in CSS pixels.
- `panForZoom(pan, px, py, cssW, cssH, scale, nextScale)` → pan that keeps
  the font unit under the pointer `(px, py)` in place (Ctrl+wheel).
- `panBy(pan, dxPx, dyPx, scale)` → pan for a drag or wheel move in screen
  pixels (drag right moves the paper right; wheel down moves the paper up).

## `js/woff.js`

Web font containers around the TrueType bytes from `js/ttf.js` (Build 6).

- `buildWOFF(font, options)` → `Promise<Uint8Array>`: WOFF 1.0. 44-byte
  header, 20-byte table directory in tag order, each table compressed with
  zlib via `CompressionStream('deflate')` (a table that does not get smaller
  is stored as it is), blocks padded to 4 bytes. `totalSfntSize` = the TTF
  size.
- `buildWOFF2(font, options)` → `Promise<Uint8Array>`: WOFF2. 48-byte header,
  table directory with the 63 known tags (`KNOWN_TAGS`, index 63 = custom tag
  follows), UIntBase128 `origLength`, null transforms (`glyf`/`loca` version
  3, others version 0), one Brotli stream holding every table in directory
  order with no padding; the file is padded to 4 bytes after the stream
  (OTS checks `Round4(offset + length)`).
- `readSfnt(bytes)` → `{ flavor, tables: [{ tag, data, checksum }] }`.
- `toSfnt(bytes, options)` → `Promise<{ sfnt: Uint8Array, format: 'woff' | 'woff2' }>`
  (Build 8): unpacks a web font to plain sfnt bytes for `js/sfnt.js` —
  tables in tag order, 4-byte aligned, checksums and `head.checkSumAdjustment`
  recomputed (a FontCraft WOFF or WOFF2 unpacks to its exact TTF bytes).
  Throws for short files, other data, WOFF tables outside the file or with
  the wrong inflated size, and WOFF2 files with a transformed table (the
  message names the table).
- `unpackWOFF(bytes, options)` → `Promise<Uint8Array>`: WOFF 1.0 → sfnt.
  Each block with `compLength < origLength` is inflated (`DecompressionStream('deflate')`
  in the page; `zlib.inflateSync` first in Node); stored blocks are copied.
- `unpackWOFF2(bytes, options)` → `Promise<Uint8Array>`: WOFF2 → sfnt. Reads
  the table directory (flags, tag, UIntBase128 lengths) and decodes the one
  Brotli stream with `window.FontCraftBrotliDecode` (or `options.brotliDecompress`),
  then cuts it into tables in directory order. Null transforms only: for
  `glyf`/`loca` version 3, for every other table version 0; any other
  transform version throws `This WOFF2 file uses the transformed <tag>
  table...`.
- `options` for `toSfnt`: `{ inflate?, brotliDecompress? }` — `inflate` is
  `async (bytes) => Uint8Array`, `brotliDecompress` is `(bytes) => Uint8Array`
  (default `window.FontCraftBrotliDecode`; Node tests pass zlib or load the
  vendor script with `vm`).
- `options` for the writers: `{ source?, now?, sfnt?, deflate?, brotli? }`. `sfnt` lets the
  app build the TTF once and pass the same bytes to both writers. `deflate`
  is `async (bytes) => Uint8Array`; `brotli` is `(bytes, { quality }) =>
  Uint8Array` (default `window.FontCraftBrotli`; Node tests pass zlib).
  Without a Brotli encoder `buildWOFF2` throws `WOFF2 needs the Brotli
  encoder (js/vendor/brotli-encode.js).`

## `js/spacing.js`

Spacing and kerning math over the font object (Build 6; auto-spacing in
Build 8).

- `kernFor(font, leftName, rightName)` → the pair value, or `0`.
- `setKern(font, leftName, rightName, value)` → the stored value or `null`.
  Adds or changes the pair `{ left, right, value }`; `0` removes it. Values
  round and clamp to ±2000 (`MAX_VALUE`); at most 2048 pairs (`MAX_PAIRS`).
  `null` when a glyph is missing or the list is full.
- `layout(font, cps)` → `{ items, width }`: one item `{ cp, name, x, advance,
  kern }` per codepoint the font has (`x` = pen position in font units,
  `kern` = kerning between this glyph and the next), `width` = pen position
  after the last advance.
- `textCps(text)` → codepoints of a sample string.
- `sideBearings(glyph)` → `{ lsb, rsb, width }` from the outline bounds and
  the advance, or `null` when the glyph has no outline.
- `bearingPresets(unitsPerEm)` → `[{ id: 'tight' | 'normal' | 'loose', label,
  value }]` with 3%, 6% and 10% of the em (30 / 60 / 100 at 1000 upm; bad em
  → 1000).
- `applyBearings(font, left, right)` → `{ glyphs, left, right }`. For every
  glyph with an outline (not space, `.notdef` or any plain glyph): move the
  nodes so the left side bearing is `left`, set the advance to
  `left + width + right` (0..16384; negatives clamp to 0). Changes `font` in
  place; idempotent.
- `equalSpacing(font)` → `{ glyphs, value }`: one equal-spacing pass —
  `value` = rounded average of all lsb/rsb values of the outlined glyphs,
  then both side bearings of each outlined glyph are set to `value`.
- `copySourceAdvances(font, source)` → `{ glyphs, changed }`: sets each
  project glyph's advance to `source.advance(source.gidForCp(cp))` when the
  source has that codepoint (`source`: a parsed SfntFont or an object with
  `hasCp`, `gidForCp`, `advance`). `changed` counts glyphs whose advance
  differed.

## `js/zip.js`

A small ZIP writer for the Craft Fonts package (Build 7).

- `crc32(bytes)` → unsigned 32-bit CRC-32 (IEEE, polynomial `0xEDB88320`).
- `buildZip(files, options)` → `Uint8Array`. `files` is `[{ name, data }]`:
  `name` is a relative path with `/` separators, `data` a string (UTF-8) or
  bytes. `options.now` (Date or epoch ms) sets the DOS time stamp (default:
  now). Entries are stored (method 0, no compression), names are UTF-8 (flag
  bit 11), sizes and CRCs sit in the local headers (no data descriptor), and
  the file ends with the central directory and the 22-byte end record. No
  Zip64, no extra fields, no archive comment.
- `readZip(bytes)` → `{ names, files }` (Build 22): reads a zip through its
  central directory. Stored (method 0) and deflate (method 8) entries are
  read; folder entries are skipped; the CRC-32 of every entry is checked.
  Throws an Error for a file that is not a zip, a Zip64 or encrypted
  archive, another compression method, an entry over 64 MB, a bad size or a
  bad CRC (the message names the entry).
- `inflateRaw(bytes, limit)` → `Uint8Array` (Build 22): raw DEFLATE
  decompression (RFC 1951: stored, fixed and dynamic Huffman blocks), after
  the method of zlib's puff.c; throws when the stream is bad or the output
  is more than `limit` bytes.

## `js/starter.js`

Starter sets for the start screen (Build 7). Needs `js/model.js`.

- `SETS`: `[{ id, name, note, cps }]` — `caps` (A–Z, space; 27), `lowercase`
  (a–z, space; 27), `numbers` (0–9, `+ - = . , : /`, space; 18). `cps` is
  the Unicode code point list in display order.
- `find(id)` → the set or `null`.
- `glyphCount(set)` → number of code points in the set (0 for a missing set).
- `fontFor(id, options)` → a new font from `Model.createFont` that holds only
  the set's glyphs plus `.notdef` (empty outlines, default advances);
  `options.family` sets the family name (default `Untitled font`); an unknown
  id gives the plain blank font.

## `js/send.js`

Text for the **Send to Craft Fonts** dialog (Build 7): the store paths and
`README.txt` are plain text, `packageBase` repeats the export file name rule
(`cleanName` in `js/app.js`) so the package files have the same names as the
exports.

- `STORES` = `{ mac: '~/Library/Application Support/Craft Fonts', win:
  '%LOCALAPPDATA%\\Craft Fonts', linux: '$XDG_DATA_HOME/craft-fonts' }`.
- `platformFrom(text)` → `'mac'`, `'win'` or `'linux'` from a platform or
  user agent string (anything else is `linux`).
- `storePath(platform)`, `storeNote(platform)` → the folder text and a short
  line about it.
- `packageBase(font)` → family and style in lower case with hyphens
  (`Untitled font` Regular → `untitled-font`; `Bold` adds `-bold`).
- `cssFor(font, options)` → `fonts.css` text: comment line + one `@font-face`
  rule (`font-family`, `font-style`, `font-weight` 400 or 700 for Bold, `src`
  with the TTF and WOFF2 `url(…) format(…)` entries, TTF first). `options`:
  `{ ttf?, woff2? }` booleans (both true by default). Quotes and backslashes
  in the family are escaped.
- `readmeFor(font, info)` → `README.txt` text: file list with sizes, font
  facts (`glyphs`, `pairs`, `check`), the three store paths and the
  `xoxide101/craft-fonts` steps. `info`: `{ version?, build?, date?, ttf?,
  woff2?, glyphs?, pairs?, check? }`; `woff2: null` leaves the WOFF2 out.
- `filesFor(font, bytes, info)` → `[{ name, data }]` for `FontCraftZip.buildZip`:
  a folder `packageBase(font)/` with `<base>.ttf`, `<base>.woff2` (when
  `bytes.woff2` is given), `fonts.css` and `README.txt`. `bytes`: `{ ttf,
  woff2 }`.

## `js/vendor/brotli-encode.js`

Brotli encoder and decoder for WOFF2, browser only (Build 6; decoder
exported in Build 8). Bundle of npm `brotli` 1.3.3 (`compress.js`,
`build/encode.js`, `build/mem.js`, `dec/*`, `base64-js`; (c) 2015 Devon
Govett; MIT), built with bun into one classic script (about 707 KB). Sets
`window.FontCraftBrotli(bytes, { quality })` → `Uint8Array` (encoder) and
`window.FontCraftBrotliDecode(bytes)` → `Uint8Array` (decoder;
`BrotliDecompressBuffer` from the `dec/*` code the bundle already held).
Three patches in the bundle: `build/encode.js` ends with `module.exports=b;`
(its browser branch does not export the module object), `shim.mjs` defines
`globalThis.Browser.T(url, onload)` which unpacks `build/mem.js` (a
Brotli-compressed memory image) with the package's own decoder, and the last
line adds `globalThis.FontCraftBrotliDecode=fe.default;` (the decoder module
is already loaded there as `fe`). Do not edit it by hand otherwise; rebuild
from the package if it ever moves. Node tests load it with
`vm.runInThisContext` to test encoder and decoder together.

## `js/fontlib.js`

The FontLib library of the FontCraft app for Android (RipperHybrid/FontCraft;
Build 9): one JSON file lists fonts and emoji packs, each with a preview
image and files (URL, size, SHA-256). Browser global
`window.FontCraftLibrary`; Node `require('./js/fontlib.js')`.

- `DEFAULT_URL` (`https://raw.githubusercontent.com/RipperHybrid/FontLib/Master/fonts.json`),
  `DEFAULT_REPO` (`RipperHybrid/FontLib`), `MIRRORS_URL`
  (`https://fontcraft.pages.dev/mirrors.json`), `CATEGORIES` (`['Fonts', 'Emoji']`),
  `STALL_MS` 25000, `CONNECT_MS` 15000, `JSON_MS` 15000, `MIRRORS_MS` 8000.
- `parse(data)` → `{ Fonts: [item], Emoji: [item] }`; `item = { id, name,
  category, preview, files: [{ filename, url, bytes, sha256 }] }`. A file
  needs an http(s) URL; a preview must be http(s); items are sorted by name;
  a SHA-256 that is not 64 hex digits becomes `''`; `bytes` is 0 when
  unknown. `totalBytes(item)`.
- `mirrorList(data)` → `[{ url, repo, priority }]`, lowest priority first,
  bad entries skipped.
- `prefsFrom(raw)`, `prefsTo(prefs)` → `{ source: 'auto' | 'custom', url }`;
  `customUrl(text)` (a full http(s) URL or `''`); `hostOf(url)`;
  `sizeText(bytes)` (`642 KB`, `9.3 MB`).
- `sha256Hex(bytes, subtle?)` → lowercase hex, or `null` when Web Crypto is
  not there (the SHA-256 check is then skipped, not failed).
- `fetchJson(url, { fetchImpl?, timeoutMs? })` → the parsed JSON; errors carry
  `.code` `'url' | 'network' | 'timeout' | 'http' | 'json'`.
- `loadLibrary(prefs, { fetchImpl?, timeoutMs?, mirrorsMs? })` → `{ data, url,
  repo, tried }`. Auto: `DEFAULT_URL`, then the mirrors in priority order;
  a custom URL is used alone. Errors have `.code = 'library'` and a sentence
  in `.message`.
- `download(url, { expectedBytes?, sha256?, onProgress(got, total, pct),
  signal?, fetchImpl?, stallMs?, connectMs?, subtle? })` → `Uint8Array`.
  Reads the body stream (`getReader`) with progress (`pct` null when the size
  is unknown); stops with `.code` `'cancelled'` (signal), `'stalled'` (no
  data for 25 s), `'timeout'` (no answer in 15 s), `'http'`, `'size'`,
  `'sha'`, `'url'` or `'network'`.
- `errorText(err)` → short reason for the dialog.

## `js/clean.js`

The outline checks and fixes of the FontForge Element menu (Build 10):
Correct Direction, Add Extrema, Cleanup Glyph, Transform and Validate, on
FontCraft's TrueType contours (quadratic off-curve nodes, whole font units).
Browser global `window.FontCraftClean`; Node `require('./js/clean.js')`.

- Constants: `COORD_LIMIT` (16384), `PROBLEM_ORDER` (`['direction',
  'extremes', 'intersect', 'zero']`), `PROBLEM_LABEL` (text per code),
  `FIXABLE` (`['zero', 'direction', 'extremes']`).
- `signedArea(points)` (shoelace; negative = clockwise with y up) and
  `directionOf(contour)` → `'cw' | 'ccw' | 'none'`.
- `correctDirection(contours)` → `{ contours, changed }`. Nesting depth by
  point-in-outline tests; outermost outlines clockwise, the next
  counter-clockwise, the next clockwise again. Reverses the node order of a
  contour that is wrong; the input is not changed.
- `addExtrema(contour)` → `{ nodes, added }`; `addExtremaTo(contours)` →
  `{ contours, added }`. Splits a quadratic at an interior turn of x or y
  (t in (0.01, 0.99), at least 0.5 units past both ends) with de Casteljau;
  points are rounded. A contour with nothing to add comes back unchanged
  (so implied on-curve points stay implied).
- `cleanup(contours)` → `{ contours, removed }`. Joins on-curve points on
  the same spot, turns a quadratic whose control point lies on the chord
  (within 0.5 units) into a line, drops outlines with no area.
- `matrix(opts)` → `{ a, b, c, d, e, f }` for `x' = a*x + c*y + e`,
  `y' = b*x + d*y + f`. `opts`: `scaleX`, `scaleY`, `rotate` (degrees,
  positive = counter-clockwise), `skewX` (degrees), `moveX`, `moveY`,
  `originX`, `originY`. Order: scale, skew, rotate, move; the origin stays
  put.
- `applyMatrix(contours, m, limit?)` → `{ contours, overflow, mirrored }`.
  Rounds to whole units; a mirror (determinant below 0) reverses each
  outline so outer outlines stay clockwise; `overflow` is true when a point
  lands outside `limit` (default `COORD_LIMIT`).
- `validateGlyph(glyph)` → problem codes in `PROBLEM_ORDER` for a glyph with
  an outline (empty glyphs have none): `direction`, `extremes`,
  `intersect` (outline crosses itself or another outline), `zero`.
- `validateFont(font)` → `{ total, problems: [{ name, cp, problems }] }`,
  code point order, notdef first; reads `font.glyphs` only.
- `fixGlyph(glyph, problems?)` → `{ contours, fixed, removed, changed,
  added }`. Fixes the fixable codes in the order zero-length pieces,
  direction, extrema (with a last cleanup); `intersect` is left for a hand
  fix.

## `js/snap.js`

Snap rules for point drags and Pen / Curve placement (Build 11, from Shift's
Snap to metrics and points). Browser global `window.FontCraftSnap`; Node
`require('./js/snap.js')`.

- `SNAP_PX` = 6: snap radius on screen, CSS pixels.
- `metricLines(font)` → `[{ name, value }]` for Ascender, Cap height,
  x-height, Baseline (0) and Descender (defaults 800 / 700 / 500 / 0 / −200).
- `pxToUnits(px, scale)` → font units for screen pixels at a canvas scale
  (a scale of 0 or less falls back to 1).
- `metricAt(y, metrics)` → the name of the metric line at y, or null (the
  soft halo on the canvas).
- `snapPoint(x, y, { metrics, points, threshold })` → `{ x, y, guideX, guideY }`.
  y snaps to a metric line or to the y of another on-curve point; x snaps to
  the x of another on-curve point; a metric wins a tie with a point. A guide
  is null or `{ value, name }` (name null for a point).

## `js/langs.js`

Language coverage (Build 11, from Shift's Languages section). Browser global
`window.FontCraftLangs`; Node `require('./js/langs.js')`.

- `LANGUAGES` — 22 entries `{ code, name, chars }`: English, Spanish, French,
  German, Portuguese, Italian, Dutch, Polish, Czech, Slovak, Turkish, Swedish,
  Norwegian, Danish, Finnish, Icelandic, Romanian, Hungarian, Croatian,
  Russian, Ukrainian, Greek. Latin languages hold A–Z, a–z plus their extra
  letters; Russian holds 66 characters and Ukrainian 74 (the Cyrillic
  alphabet with Ё ё and Її Іі Єє Ґґ); Greek holds 67 (Α–Ω, α–ω with final
  sigma, and the tonos vowels).
- `language(code)` → entry or null.
- `chars(lang)` → sorted unique code points (takes a code or an entry).
- `coverage(present, lang)` → `{ total, have, missing, list }`: `present` is
  an array or Set of code points; `have` and `missing` are sorted code point
  lists; `list` is `[{ cp, have }]` in code point order.

## `js/classify.js`

Font categories and names (Build 13, from Font Manager's Categories and
Properties). Browser global `window.FontCraftClassify`; Node
`require('./js/classify.js')`.

- `CONDENSED` 0.48, `EXPANDED` 0.78: ratio limits for Width (mean advance ÷
  units per em).
- `WEIGHT_NAMES`: the weight name for each value `100`…`900` (`Thin` … `Black`).
- `weightOf(style)` → `{ name, value }`. Words in the style name come first
  (`thin`/`hairline` 100, `extralight` 200, `light` 300, `regular` 400,
  `medium` 500, `semibold`/`demibold` 600, `bold` 700, `extrabold` 800,
  `black`/`heavy` 900; longer words win, so `extralight` is not `light`),
  then a number 100–900 (for example `700` or `w600`); otherwise Regular 400.
- `slantOf(style)` → `'Italic'`, `'Oblique'` or `'Upright'`.
- `advanceStats(font)` → `{ count, avgAdvance, minAdvance, maxAdvance, ratio }`
  over the glyphs with an integer code point ≥ 33 (not `.notdef`, controls
  or space), at least one non-empty contour and an advance > 0. `ratio` is
  `avgAdvance / font.unitsPerEm`.
- `spacingOf(font, stats?)` → `'Monospace'` when at least 2 outlined
  characters have a range (`max − min`) of at most 1 unit, `'Proportional'`
  otherwise, `'Unknown'` with fewer than 2 outlined characters.
- `widthOf(font, stats?)` → `'Condensed'` when `ratio < CONDENSED`,
  `'Expanded'` when `ratio > EXPANDED`, `'Normal'` otherwise; `'Unknown'`
  with fewer than 2 outlined characters.
- `classify(font)` → `{ weight, weightValue, width, slant, spacing, stats }`.
- `names(font)` → `{ fullName, postScriptName }`. `fullName` is the family
  plus the style unless the style is Regular (or has no letters);
  `postScriptName` is `Family-Style` with letters, digits and dashes only
  (the rest dropped, 63 characters at most); `Untitledfont-Regular` when
  both parts are empty.

## `js/scripts.js`

Script coverage and preview presets (Build 14, from Typestash's Scripts menu
and preview presets). Browser global `window.FontCraftScripts`; Node
`require('./js/scripts.js')`.

- `SCRIPTS` — twelve writing systems in the Scripts order, each
  `{ id, name, sample, chars }`: `latin` (52: A–Z, a–z), `cyrillic` (66:
  А–Я, а–я, Ё, ё), `greek` (49: Α–Ω without the unassigned U+03A2, α–ω,
  final sigma ς), `arabic` (28 letters), `hebrew` (27: U+05D0–U+05EA with
  the final forms), `devanagari` (53: U+0905–U+0939), `bengali` (53:
  U+0985–U+09B9), `tamil` (53: U+0B85–U+0BB9), `thai` (46: U+0E01–U+0E2E),
  `cjk` (8), `hangul` (11) and `kana` (12). For `cjk`, `hangul` and `kana`
  `chars` is the different non-space characters of the sample text; every
  script also has a `sample` sentence in its script.
- `PRESETS` — `[{ id, label, text }]`: `pangram`, `alphabet`, `numbers`,
  `punctuation`.
- `textChars(text)` → the different non-space code points of a text, in
  first-seen order.
- `coverage(present, script)` → `{ id, name, total, have, missing, state }`:
  `present` is an array or Set of code points; `script` is a script object
  or an id; `have` and `missing` are code point arrays in script order;
  `state` is `'None'` (nothing), `'Complete'` (all) or `'Partial'`; null
  for an unknown script.
- `list(present)` → one coverage row for each script, in `SCRIPTS` order.
- `sample(id)` → the sample text of a script; `''` for an unknown id.
- `textStats(present, text)` → `{ total, have, missing }` numbers: the
  different non-space characters of `text` and how many are in `present`.
- `preset(id)` → the preset object or null.
- `match(text)` → `{ kind: 'preset' | 'script', id, label }` when `text` is
  exactly a preset text or a script sample; null otherwise.

## `js/backup.js`

Project backups (Build 15, from FontWizard's backup and restore). Browser
global `window.FontCraftBackup`; Node `require('./js/backup.js')`.

- `KEY` `'fontcraft.backups.v1'`, `MAX` 3 (the newest backups kept).
- `create(text, info, at, id)` → entry `{ id, at, family, style, glyphs,
  chars, size, text }`: `size` is the length of `text` in characters, `at`
  an ISO date-time; `info` = `{ family, style, glyphs, chars }`; null when
  `text`, `at` or `id` is empty. `id` defaults to a short made-up id.
- `clean(raw)` → a clean list from a JSON text, array or null: valid entries
  only, newest first by `at`, at most `MAX`.
- `add(list, entry)` → new list with `entry` first, capped at `MAX` (a
  fourth backup drops the oldest); the input list is not changed. A null
  `entry` returns a clean copy.
- `remove(list, id)` → new list without that backup.
- `label(entry)` → `Family · Style` (fallbacks `Untitled font` and
  `Regular`).

## `js/preflight.js`

Preflight checks (Build 15, from FontWizard's `checks.py`). Browser global
`window.FontCraftPreflight`; Node `require('./js/preflight.js')`.

- `GLYPH_LIMIT` 1024 (the most glyphs one project holds, as
  `Model.LIMITS.glyphs`).
- `run(font, ctx)` → `{ rows, counts, summary }`. `ctx` = `{ chars,
  outlined, projectGlyphs, limit, source }`: `chars` the characters of the
  project and its source font, `outlined` how many of them have outlines,
  `projectGlyphs` the project glyphs (default: the glyphs of `font`),
  `limit` the glyph limit (default 1024), `source` null, `{ state:
  'connected', file, glyphs }` or `{ state: 'off', file, glyphs }`. `rows`
  are six `{ id, label, state, text }` in this order: `names` (Names; warn
  when the family is empty or `Untitled font`), `credit` (Designer and
  licence; ok with both, else note), `outlines` (Outlines; warn when
  `outlined` is 0, else ok `N of M characters have outlines.`), `kerning`
  (Kerning; ok with pairs, else note `No kerning pairs yet.`), `source`
  (Source font; ok without a source, ok `Connected: <file>, N glyphs. Its
  characters count and merge on export.` when connected, warn when a link
  exists but the bytes are not connected or `state` is `off`), `size`
  (Project size; ok `N glyphs in the project (limit 1024).`, note from 80%
  of the limit). `state` is `'ok'`, `'note'` or `'warn'`; `counts` = `{ ok,
  note, warn }`; `summary` = `Preflight: 6 ok. All checks pass. Ready to
  export.`, `Preflight: 5 ok, 1 note. Ready to export; the note is
  optional.` or `Preflight: 2 ok, 2 notes, 2 warnings. Fix the warnings
  before export.`

## `js/sourcecopy.js`

Copying characters from the source font (Build 15, from FontWizard's glyph
transplant). Browser global `window.FontCraftSourceCopy`; Node
`require('./js/sourcecopy.js')`.

- `LATIN_START` 0x20, `LATIN_END` 0x2E80 (FontWizard's Latin set: U+0020 up
  to U+2E7F; Cyrillic and Greek below U+2E80 count as inside).
- `inLatin(cp)` → true for a code point in that range.
- `plan(cps, existing, opts)` → `{ cps, copy, skipped, outside, invalid,
  full, extra }`. `cps` are the source code points, `existing` the code
  points already in the project (array or Set); `opts` = `{ mode: 'all' |
  'latin', replace, limit }`. `cps` is every usable candidate in code point
  order; `copy` is what fits under `limit` (existing characters when
  `replace` is true, else only the new ones); `skipped` are the characters
  already in the project (not replaced), `outside` those outside the Latin
  set in `latin` mode, `invalid` controls and surrogates; `full` is true
  when `limit` cut the list and `extra` is the rest.
- `describe(plan)` → one sentence, e.g. `161 characters will be copied.`,
  `159 characters will be copied (2 outside the Latin set).`, `Nothing to
  copy (161 already in this project).` or `3 characters will be copied (1
  already in this project; 2 left in the source font because the project is
  full).`

## `js/fontinfo.js`

Font info facts (Build 16, from Font Manager's License and Properties tabs).
Browser global `window.FontCraftFontInfo`; Node
`require('./js/fontinfo.js')`.

- `LICENCES` — 13 known licences in match order: `{ id, name, url, words }`:
  `ofl` (SIL Open Font License 1.1), `gpl-font` (GPL with font exception),
  `lgpl` (GNU Lesser General Public License), `gpl` (GNU General Public
  License), `apache` (Apache License 2.0), `mit` (MIT License), `cc-by-sa`
  (Creative Commons Attribution ShareAlike), `cc-by` (Creative Commons
  Attribution), `cc0` (Creative Commons Zero (CC0)), `ufl` (Ubuntu Font
  License 1.0), `bitstream` (Bitstream Vera License), `public-domain` (Public
  Domain), `freeware` (Freeware). `words` are matched as whole words, in any
  case.
- `UNKNOWN` — `{ id: 'unknown', name: 'Unknown License', url: '' }`.
- `FAMILY_KINDS` — `['Any', 'No Fit', 'Text and Display', 'Script',
  'Decorative', 'Pictorial']`.
- `firstUrl(text)` → the first `http(s)://` URL of a text, without trailing
  punctuation, or `''`.
- `licenceType(licence, copyright, url)` → `null` when all three are empty;
  otherwise the first licence whose word matches any of the three, with its
  `url`; or `UNKNOWN` with the URL found in the text when none matches.
- `embedding(fsType)` → `''` for null or empty; else `Installable embedding`
  (bit 0, or no restriction bit), `Editable embedding` (8), `Preview & print
  embedding` (4) or `Restricted license embedding` (2) — the least
  restrictive bit wins — plus `; no subsetting` (bit 0x100, preview and
  editable levels only) and `; bitmap embedding only` (bit 0x200).
- `familyKind(panose)` → the name of `panose[0]` or `''`.
- Build 18 (from tuna-fonts' feature list): `FEATURES` — the 12 OpenType
  features in order: `{ id, name, tags }` (`smcp`, `c2sc`, `onum`, `lnum`,
  `tnum`, `pnum`, `liga`, `dlig`, `swsh`, `salt`, `frac`, `zero`);
  `featureSummary(tags)` → one line with the known features in that order as
  `Name (tag)`, `ss01`–`ss20` as `Stylistic set (ss01)` or `Stylistic sets
  (ss01, ss02)` (sorted), then any other tag as it is; `''` for no tag.

## `js/cmfind.js`

Character map search (Build 16, from Font Manager's character map search bar).
Browser global `window.FontCraftCharmapFind`; Node
`require('./js/cmfind.js')`.

- `parse(raw)` → `{ text, kind, cp, name }`; `kind` is `'empty'` (nothing
  typed), `'code'` (`#65`, `&#65` decimal; `U+0041`, `0x41`, `&#x41` hex; a
  bare hex code point of 3–6 digits such as `0410`), `'character'` (one
  character, its code point in `cp`), `'name'` (a glyph-name substring in
  `name`, in lower case) or `'none'` (a code point prefix with no number).
- `matches(cp, parsed, nameOf)` → true when `cp` matches the parsed search;
  `nameOf(cp)` gives the glyph name of a character (the app passes
  `Model.glyphName`).
- `filter(cps, raw, nameOf)` → `{ parsed, cps }`; the code points that match,
  in their order; an empty search returns a copy of the list, `'none'` an
  empty list.
- `status(raw, count, where)` → `''` for an empty search, otherwise
  `Search "uni04": 32 characters.`, `Search "U+0041": 1 character.`,
  `Search "uni04" in Russian: 32 characters.` or
  `No character matches "zzz".` (`where` is the language name).

## `js/organize.js`

Family organizer (Build 17, from ZFontManager's tags, favorites, notes and
library data export). Browser global `window.FontCraftOrganize`; Node
`require('./js/organize.js')`.

- `KEY` `'fontcraft.organize.v1'`, `MAX_TAGS` 12, `TAG_LEN` 24, `NOTE_LEN`
  1000, `FAMILY_LEN` 80.
- `cleanTag(v)` → one tag: spaces squeezed, trimmed, at most `TAG_LEN`.
- `tagsFrom(input)` → tag list from an array or text split on commas: cleaned,
  no doubles in any case, at most `MAX_TAGS`.
- `entry(raw)`, `blank()` → `{ favorite, tags, note, at }` (`at` in
  milliseconds, 0 when not known); `empty(raw)` → true when it carries no
  favorite, no tags and an empty note.
- `clean(raw)` → map of family → entry from an object or its JSON text; bad
  values dropped, empty families left out.
- `get(map, family)` → the entry of one family or a blank one; `set(map,
  family, raw, at)` → new map (entry removed when empty); `favorite(map,
  family, on, at)`, `addTag(map, family, tag, at)`, `removeTag(map, family,
  tag, at)`, `setNote(map, family, note, at)` → new maps.
- `merge(map, imported)` → new map: the favorite of either wins, tags unite,
  an imported note replaces the note when it is not empty, the later `at` is
  kept.
- `list(map)` → `[{ family, favorite, tags, note, at }]` sorted by family;
  `allTags(map)` → every tag once, sorted.
- `filter(map, opts)` → the rows that pass `opts = { query, tag, favorites }`
  (query: part of the family name, a tag or the note; `tag`: a tag on the
  family; `favorites`: starred families only).
- `toJSON(map)` → text of an organizer file `{ app: 'fontcraft', kind:
  'organize', version: 1, families: [...] }`; `fromJSON(raw)` → map, throws
  `Not a FontCraft organizer file.` or `This organizer file version is not
  supported.`

## `js/compare.js`

Compare fonts side by side (Build 17, from ZFontManager's compare view).
Browser global `window.FontCraftCompare`; Node `require('./js/compare.js')`.

- `MIN` 2, `MAX` 4, `MIN_SIZE` 12, `MAX_SIZE` 96, `DEFAULT_SIZE` 40.
- `clampSize(value)` → whole px from 12 to 96; `DEFAULT_SIZE` for a value
  that is not a number (and for null, undefined, `''`, booleans).
- `pick(lanes, ids)` → the lanes whose `id` is in `ids` (array or Set), in
  lane order, at most `MAX`.
- `enough(ids)` → true for 2 to 4 ids.
- `defaultPick(lanes)` → the ids of the first `MIN` lanes (this project, then
  the source font or the newest backup).
- `coverageNote(have, total)` → `''` when the sample has no characters,
  `All 6 characters of the sample are in this font.`, `This font has 3 of 35
  characters of the sample (32 missing).` or `None of the 5 characters of
  the sample are in this font.` (singular for one character).
- Build 19 (from Typestash's compare views and `metrics_of`): `VIEWS` (`'cols'`,
  `'rows'`, `'overlay'`), `cleanView(view)` → a view id, `'cols'` for anything
  else; `word(text)` → the first word of the sample, up to 16 characters,
  `'Handgloves'` when there is none; `METRICS` (list of `{ id, name }`:
  `xHeight`, `capHeight`, `ascender`, `descender`, `width`);
  `metricsOf({ unitsPerEm, xHeight, capHeight, ascender, descender, meanWidth })`
  → fractions of the em rounded to 3 decimals, descender positive (a unitsPerEm
  that is not positive counts as 1000); `metricMax(items)` → the largest value
  of each metric across `{ metrics }` items; `metricPct(value, max)` → bar
  width 0–100 (at least 4 for a value above 0); `metricText(value)` → 3
  decimals or `—`.

## `js/pairing.js`

Pair a heading font with a body font (Build 19, from Typestash's Pairing
section). Browser global `window.FontCraftPairing`; Node
`require('./js/pairing.js')`.

- `MIN` 2; `MIN_TITLE_SIZE` 20, `MAX_TITLE_SIZE` 96, `TITLE_SIZE` 40;
  `MIN_BODY_SIZE` 12, `MAX_BODY_SIZE` 32, `BODY_SIZE` 18; `TITLE`, `TEXT`
  (the starting heading and two-paragraph body text).
- `CONTRAST` — body categories that go with a heading category: `serif` →
  `['sans']`; `sans` → `['serif', 'sans']`; `display`, `script`, `other` →
  `['sans', 'serif']`; `mono` → `['sans']`.
- `cleanCat(cat)` → a `CONTRAST` key in lower case, else `''`.
- `others(lanes, headingId)` → the lanes except the heading lane, in order.
- `pick(lanes, headingId, bodyId)` → `{ heading, body }` lanes; `null` when
  one is missing or when both are the same lane.
- `suggest(lanes, headingId, rand)` → id of a body lane: the other lanes whose
  category is in `CONTRAST[heading.cat]` (or `['sans']` when the heading has no
  known category); when that pool is empty, every other lane. `rand` is a
  number source (Math.random by default). `''` when there is no other lane.
- `swap(headingId, bodyId)` → `{ heading: bodyId, body: headingId }`.
- `ensure(lanes, headingId, bodyId, rand)` → a usable `{ heading, body }`: a
  heading that is not a lane falls back to the first lane; a body that is
  missing, the heading or not a lane is suggested. `''` for both when there
  are no lanes.
- `clampTitleSize(value)` → 20–96 px, 40 for a non-number; `clampBodySize(value)`
  → 12–32 px, 18 for a non-number.

## `js/ufo.js`

UFO (Unified Font Object) packages (Build 22, from FontForge; the format is
the UFO 3 specification at unifiedfontobject.org, GLIF format 2). Browser
global `window.FontCraftUFO`; Node `require('./js/ufo.js')` (it takes
`js/zip.js` and `js/model.js`).

- `FORMAT_VERSION` 3, `CREATOR` `'org.xoxide101.fontcraft'`, `COORD` 16384.
- `xmlEscape(text)`; `plist(value)` → XML plist text (dict keys sorted);
  `parsePlist(text)` → the value (dict, array, string, integer, real,
  true, false); throws for a bad plist.
- `contourPoints(contour)` → GLIF points `{ x, y, type }` of a closed
  contour: `line`, `qcurve` or `offcurve`, starting at an on-curve point (or
  all `offcurve` when there is none); never `move`. `contourNodes(points)` →
  model nodes from GLIF points (the reverse, with cubic `curve` converted).
  `cubicNodes(p0, c1, c2, p3)` → two quadratic segments `[off, on, off, on]`
  (split at the middle, control = (3 (c1 + c2) − p0 − p3) / 4).
- `glif(glyph)` → GLIF format 2 text (advance, unicode hex, outline
  contours). `parseGlif(text)` → `{ name, advance, unicodes, contours,
  components }`; throws for text without a `<glyph>` element.
- `fileName(name, used)` → safe `.glif` file name (`_2`, `_3` on a clash;
  `used` holds lower-case names already taken and is updated).
- `toFiles(font, { folder })` → `{ path: text }`: `metainfo.plist`,
  `fontinfo.plist`, `layercontents.plist` (`public.default` → `glyphs`),
  `lib.plist` (`public.glyphOrder`), `glyphs/contents.plist`,
  `glyphs/<name>.glif`, and `kerning.plist` when the font has kerning pairs;
  every path starts with `folder/` when `folder` is given.
- `zipOf(font, options)` → `Uint8Array`, a stored zip of `toFiles`.
- `fromFiles(files)` → `{ font, stats, formatVersion, creator }` from a UFO
  file set (paths with or without a `.ufo/` folder; text or bytes). `font` is
  a clean model font: glyph names by `Model.glyphName(cp)` from the first
  Unicode value, advance from the GLIF, contours, and kerning pairs by glyph
  name; `notdef` is always kept. `stats`: `files`, `glyphs`, `noUnicode`,
  `components`, `unreadable`, `skipped`. Throws an Error with a reason when
  there is no `metainfo.plist`, the format version is above 3, a plist is
  bad, or no glyph has a Unicode value.
- `fromZip(bytes)` → `fromFiles` of `FontCraftZip.readZip(bytes)`.
- `looksLikeUFO(names)` → true when a zip file list has a `metainfo.plist`.

## `js/quicklook.js`

QuickLook, a large preview of one font at a time (Build 21, from yunatype;
closed source, the README and i18n texts are read). Browser global
`window.FontCraftQuickLook`; Node `require('./js/quicklook.js')`.

- `MIN_SIZE` 16, `MAX_SIZE` 96, `SIZE` 44 (px); `MAX_SAMPLE` 120,
  `MAX_CHARS` 240 (characters); `SAMPLE` `'Handgloves'`.
- `PRESETS` — `{ id, name, text }`: `handgloves`, `pangram`, `numbers`,
  `capitals`, `kana`.
- `KINDS` — the source names of a lane kind: `{ project: 'This project',
  source: 'Source font', backup: 'Backup', builtin: 'Default font (built in)',
  myfont: 'My font (this browser)' }` (Build 37 adds `myfont`)
  (`builtin` is the Build 23 kind of the built-in default font lanes).
- `clampSize(value)` → whole px from 16 to 96, 44 for a bad value.
- `cleanSample(text)` → one trimmed line of at most 120 characters;
  `SAMPLE` when empty.
- `matchPreset(text)` → the id of the preset with this text, or `''`.
- `ensure(lanes, id)` → `id` when it is a lane, else the first lane id, else
  `''`.
- `step(lanes, id, dir)` → the next lane id up (`dir` < 0) or down, with a
  wrap; the first lane for an unknown id; `''` without lanes.
- `weights(lanes, id)` → the lanes with the same family name (trimmed, lower
  case), in list order; the lane itself when it has no family name; `[]` for
  an unknown id.
- `stepWeight(lanes, id, dir)` → the next weight left or right within
  `weights`, with a wrap; `''` for an unknown id.
- `chars(cps, max)` → the printable codepoints from a Set or an array, in
  order without repeats, at most `max` (240): `{ list, total, shown }`.
- `charsNote(set)` → `'No characters.'`, `'63 characters.'` or
  `'Showing 240 of 13,320 characters.'`.
- `details(lane, info)` → ten `{ label, value }` rows: Family, Style, From,
  Glyphs, Units per em, Ascender, Cap height, x-height, Descender (with a
  minus sign) and Average width, from `info = { upm, glyphs, metrics }` with
  the metrics of `Compare.metricsOf`.
- `status(lane, size, glyphs, pos)` → `'QuickLook: B21 Sans Regular ·
  44 px · 63 glyphs · font 1 of 3.'` (`pos = { index, count }`).
- `fmt(n)` → a whole number with thousands commas.

## `js/appfont.js`

App font, weights and text styles (Build 20, from mtpFontManager's
`FontManager`, `AppFont` and Dynamic Types). Browser global
`window.FontCraftAppFont`; Node `require('./js/appfont.js')`.

- `KEY` `fontcraft.appfont.v1`, `DEFAULT_APP` `'project'`, `DEFAULT_CATEGORY`
  `'l'`.
- `WEIGHTS` — the nine weights `{ id, name }`: `ultraLight` Ultra Light,
  `thin` Thin, `light` Light, `regular` Regular, `medium` Medium, `semibold`
  Semibold, `bold` Bold, `heavy` Heavy, `black` Black.
- `STYLES` — the eleven text styles `{ id, name, size, weight, sample }`
  (Large sizes 34, 28, 22, 20, 17, 17, 16, 15, 13, 12, 11; default weight
  `semibold` for `headline`, `regular` for the rest).
- `CATEGORIES` — the twelve content sizes `{ id, name, scale }`: `xs`, `s`,
  `m`, `l` (scale 1), `xl`, `xxl`, `xxxl`, `ax-m`, `ax-l`, `ax-xl`, `ax-xxl`,
  `ax-xxxl` (factors 0.82 to 2).
- `weightById(id)`, `styleById(id)`, `categoryById(id)` → the entry or `null`;
  `weightName(id)` → the title or `''`.
- `cleanWeight(id, fallback)` → a weight id, else `fallback` when it is a
  weight, else `'regular'`; `cleanCategory(id)` → a category id, else `'l'`;
  `defaultRole(styleId)` → the default weight of the style.
- `cleanWeights(raw)` → all nine weights → a trimmed font id or `''`;
  `cleanRoles(raw)` → all eleven styles → a weight id (the default weight for
  a bad value).
- `defaults()` → `{ app: 'project', category: 'l', weights, roles }`;
  `clean(raw)` → a usable mapping from an object or JSON text (`app` is a
  non-empty string or `'project'`).
- `roleOf(styleId, roles)` → the weight id of the style; `resolve(styleId,
  mapping)` → the font id: the font of the style's weight, else `mapping.app`,
  else `''`; `used(mapping)` → the font ids the styles draw with, once each,
  in style order.
- `scaledSize(styleId, categoryId)` → `round(size × scale)`, at least 1 px;
  `0` for an unknown style; an unknown category counts as Large.

## `js/category.js`

Category of a font file (Build 18, from tuna-fonts' `categoria.rs`). Browser
global `window.FontCraftCategory`; Node `require('./js/category.js')`.

- `CATEGORIES` — `{ sans: 'Sans serif', serif: 'Serif', script: 'Script',
  display: 'Display', mono: 'Monospace', other: 'Other scripts' }`.
- `SUBS` — `{ serif: { oldstyle: 'Old style', transitional: 'Transitional',
  modern: 'Modern (Didone)', slab: 'Slab serif' }, sans: { grotesque:
  'Grotesque', humanist: 'Humanist', geometric: 'Geometric', rounded:
  'Rounded' } }`.
- `classify({ family, panose, familyClass, codepages, unicode })` →
  `{ id, name, sub, subName }`. Other scripts first (a name of another
  script or a word `jp`, `kr`, `hk`, `cn`, `cjk`, `yu`, or no Latin code page
  and Unicode Latin clear); then monospace (PANOSE kind 2 with proportion 9,
  or a name with `mono`, `code`, `courier`, `typewriter`, `terminal`,
  `fixedsys`, `consol`); display (PANOSE kind 5, class 12, dingbat names);
  script (PANOSE kind 3, class 10, script names); display (PANOSE kind 4,
  class 9); serif or sans by PANOSE serif style 2–10 / 11–15, then
  sFamilyClass 1–5 and 7 / 8, then the name; else display. The subcategory
  only for serif and sans: the name first, then the sFamilyClass subclass
  (sans only when the class is 8), then PANOSE (square serifs, high
  contrast, 14 humanist, 15 rounded); `sub` and `subName` are `''` otherwise.
  Missing or odd facts fall back to `display`.

## `js/collection.js`

Font collections, `.ttc` and `.otc` (Build 18, from tuna-fonts' collection
reader). Browser global `window.FontCraftCollection`; Node
`require('./js/collection.js')`.

- `MAX_FACES` 256.
- `isCollection(bytes)` → true when the bytes start with `ttcf`.
- `read(bytes)` → `{ version, faces }`: one face per entry of the collection
  header with `index`, `offset`, `sfnt`, `outline` (`'truetype'` or `'cff'`),
  `family`, `style`, `fullName`, `postScriptName`, `glyphCount` and `tables`
  (sorted tags); a face that cannot be read has `error` instead. Throws for a
  file that is not a collection, an unknown version, no fonts, more than
  `MAX_FACES`, or a list that runs outside the file.
- `extract(bytes, index)` → `Uint8Array` of that face as a plain font: new
  sorted table directory, tables in a row and 4-byte aligned, table checksums
  and `head.checkSumAdjustment` set again. Throws for a missing index or a
  face with an error.
- `label(face)` → `Family · Style` or `Face N`.

## `js/palette.js`

Command palette rules (Build 12, from ZFontManager's command palette). Browser
global `window.FontCraftPalette`; Node `require('./js/palette.js')`.

- `build(menus, themes)` → `[{ cmd, label, menu, keys, hint, need }]`: one
  entry for each menu item with a `cmd` (separators skipped) and one per theme
  as `theme:<id>`, labelled `Theme: <name>` in menu `Appearance`.
- `filter(items, query)` → new array. An empty query returns a copy of the
  list. Every word of the query must match, case-insensitive, against the
  label, menu, hint or shortcut. Score per word: 5 exact label, 4 label start,
  3 start of a word in the label, 2 inside the label, 1 in the menu, hint or
  shortcut. Higher totals come first; equal scores keep the list order.
- `step(list, active, delta)` → next index moving by +1 or -1 with wrap,
  skipping entries with `disabled: true`; `active` may be -1 (nothing picked
  yet); -1 when no entry can be picked.

## `js/specimen.js`

Specimen sheet layout (Build 12, from ZFontManager's Export specimen).
Browser global `window.FontCraftSpecimen`; Node
`require('./js/specimen.js')`. No DOM and no canvas: the app draws the rows on
a canvas and saves the PNG.

- `WIDTH` 1200, `MARGIN` 72, `SIZES` `[14, 20, 28, 38, 52, 72, 100]`,
  `DEFAULT_SAMPLE` `'Handgloves'`, `MAX_SAMPLE` 60.
- `cleanSample(text, caps)` → single spaces, fallback `Handgloves`, capitals
  when `caps`, at most 60 characters.
- `fileName(family, style)` → `<family>-<style>-specimen.png` in lower case
  with dashes; `Regular` is left out; `font-specimen.png` when empty.
- `alphaGroups(cps)` → `{ upper, lower, digits, punct, extra }`: A–Z, a–z,
  0–9, the punctuation and symbols of PUNCT that the font has (in PUNCT
  order), then the other printable characters (>= U+00A0) in code point order
  (up to 120). `cps` is an array or a Set.
- `wrap(text, px, face, weight, maxW, measure)` → lines; breaks at spaces and
  between characters when a word is wider than a line.
- `sheet(info)` → `{ width, height, name, rows, rules, sample, sizes }`.
  `info` = `{ family, style, designer, licence, unitsPerEm, glyphCount, cps,
  sample, caps, measure }`; `measure(text, px, face, weight)` gives widths in
  pixels (`'font'` = the font shown, `'ui'` = labels); without it widths are
  estimated. A row is `{ kind, text, x, y, px, face, weight, color }`
  (baseline `y` from the top; `color` is `'fg'` or `'muted'`); kinds: `title`,
  `meta`, `credit`, `alphabet`, `size`, `sample`, `footer`. A rule is
  `{ x, y, w }`.

## `js/style.js`

Appearance helpers (Build 12, from ZFontManager's theme editor). Browser
global `window.FontCraftStyle`; Node `require('./js/style.js')`.

- `ACCENTS` — six accent presets: `#c2185b`, `#2563eb`, `#15803d`, `#b45309`,
  `#7c3aed`, `#0f766e`.
- `UI_FONTS` — `[{ id, name, stack }]`: `default` (empty stack, the stylesheet
  default), `serif` (Georgia, Times New Roman, serif), `mono` (ui-monospace,
  SFMono-Regular, Menlo, Consolas, monospace).
- `cleanHex(value)` → `'#rrggbb'` lower case from `#abc`, `abc`, `#AABBCC`;
  null for anything else.
- `luminance(hex)` → relative luminance 0..1 (0 for a bad value).
- `contrastInk(hex)` → `'#161412'` on an accent with luminance above 0.45,
  else `'#ffffff'`.
- `soft(hex, dark)` → the accent with alpha `26` (dark theme) or `1f` (light
  theme); null for a bad value.
- `appearanceFrom(raw)` → `{ accent: null | '#rrggbb', font: 'default' |
  'serif' | 'mono' }`; bad values fall back to null and `'default'`.
- `fontStack(id)` → the CSS font stack of an interface font; `''` for default
  or an unknown id.

## `js/app.js` and browser storage

The studio keeps its state inside its own closure (no public bridge yet).
Keys and stores:

| Where | What |
| --- | --- |
| localStorage `fontcraft.project.v1` | The open project (`serializeFont` text; overlay only for imported fonts) |
| localStorage `fontcraft.ui.v1` | `{ picked, tool, shape, tab, zoom, gridCols, grid, ref, stroke, line, ribbon, trace }` (`trace` = `{ preset, threshold, paths, corners, noise, snap, preview }`; `grid`, `ref` Build 23; `stroke`, `ribbon` Build 27) |
| localStorage `fontcraft.library.v1` | Library source: `{ source: 'auto' | 'custom', url }` (Build 9) |
| localStorage `fontcraft.theme.v1` | Colour theme id: `system` (default) or `light`, `dark`, `solarized`, `dracula`, `nord`, `gruvbox`, `one-dark` (Build 11) |
| localStorage `fontcraft.appearance.v1` | Accent colour and interface font: `{ accent: null | '#rrggbb', font: 'default' | 'serif' | 'mono' }` (Build 12) |
| IndexedDB `fontcraft` → object store `sources` | `key → Uint8Array` of each imported source font |

Every storage call is wrapped in try/catch. On start the app loads the saved
project and reconnects `font.source` from IndexedDB by key; if the bytes are
missing (another browser, cleared data) the overlay still opens and the
Source font block explains how to reconnect. Picture guides (`state.guides`,
keyed by codepoint) and the trace preview are kept for the session only and
are not saved.

`fontcraft.ui.v1` is unchanged by Builds 6–14: the spacing sample, mode and
open state, and the Send package stay in memory (`spacing`, `sendBuild` in
`js/app.js`); the kerning pairs live in the project (`font.kerning`).
Auto-spacing changes only the project (node positions and advances, one undo
step each). Imported `.woff`/`.woff2` sources are stored unpacked as sfnt
bytes under the sfnt key. The loaded library list, the open category and the
running download stay in memory (`library` in `js/app.js`); a font imported
from the library is stored as its sfnt bytes like a local file. Build 10
adds no key: the Transform fields and the Validate list live in their
dialogs and follow the project (each command and each Fix is one `mutate`
step). Build 11 adds `fontcraft.theme.v1` (the Appearance theme; System is
saved as `system` and follows `prefers-color-scheme`). The Copy outline
clipboard (`state.clipboard`), the picked language (`langPicked`), the snap
guides and the open theme or language dialog stay in memory. Build 12 adds
`fontcraft.appearance.v1` (the accent colour override, `null` for the theme
accent, and the interface font id). The accent overrides are inline CSS
variables on `<html>` set by `applyAppearance` from `applyTheme`; the canvas
reads `--accent` through `theme()`. The palette rows (`palette`), the specimen
sheet (`specimen`: sheet name, ready mark and note) and the character map
(`charmap`: shown count and size) stay in memory. The specimen and character
map build a `FontFace` from the project with `TTF.buildTTF` (families
`FontCraftSpecimen<N>` and `FontCraftCharMap<N>`, the shared counter
`projectFace`), added to `document.fonts` and deleted when the dialog closes.
The start screen opens when `fontcraft.project.v1` is missing on load and
adds no key of its own. Build 13 adds no key: `updateCategories` recomputes
the categories on each change, `openProperties` fills the three tables of
`#properties-dialog` when it opens, and the character map state (`charmap`)
gains `lang`, the picked language of `#cm-lang` (`''` = all characters).
`renderCharmap` lists `Langs.chars(lang)` and counts with `Langs.coverage`
(`have.length` of `total`, `missing.length` missing). Build 14 adds no key:
`renderPreviewPreset` fills `#pv-preset-note` from `Scripts.match` and
`Scripts.textStats` when the sample text is a preset or a script sample;
`renderScripts` fills `#lang-scripts` from `Scripts.list`; `charmap.picked`
(the clicked character, shown with `sel` and `aria-pressed`) and `#cm-info`
(`charmapInfoText`: code point, glyph name, advance, shapes and points)
stay in memory. Build 15 adds `fontcraft.backups.v1` (`FontCraftBackup.KEY`):
an array of `{ id, at, family, style, glyphs, chars, size, text }`, newest
first, at most 3; `loadBackups` reads it at start and every change writes it
back. The preflight report is computed in `openProperties` and the source
copy plan in `renderSourceCopy`; neither adds a key. Build 16 adds no key:
`charmap.query` (the Find text of the character map), `charmap.found` (the
matching code points) and `charmap.parsed` stay in memory; the licence type,
embedding and family kind are computed from the project and the source font
when Font properties opens. Build 17 adds `fontcraft.organize.v1`
(`FontCraftOrganize.KEY`): a map of family → `{ favorite, tags, note, at }`;
`loadOrganize` reads it at start and every change in the Organize dialog
writes it back. The organizer filters (`org`), the compare lanes
(`compare.lanes`, `compare.picked`, `compare.items`, `compare.key`) and the
compare fonts (`FontCraftCompare<N>` `FontFace`s, deleted when the dialog
closes or the lanes change) stay in memory. Build 18 adds no key: the
collection bytes, face list and pick (`collection`) and the drop depth stay in
memory; an imported face is stored as a source font under its own key in
IndexedDB, like any imported font. Build 19 adds no key: the pair state and
its `FontCraftPair<N>` `FontFace`s, and the compare view and hidden overlay
layers (`compare.view`, `compare.hidden`), stay in memory. Build 20 adds
`fontcraft.appfont.v1` (`FontCraftAppFont.KEY`) for the app font mapping;
the `FontCraftApp<N>` `FontFace`s stay in memory. Build 21 adds no key:
the QuickLook font, sample text and size, and the `FontCraftLook<N>`
`FontFace`s, stay in memory.

Build 23 adds no key: `grid` (the grid reference on/off) and `ref` (the
reference font id) ride in `fontcraft.ui.v1`. Build 24 adds no key either:
the Add characters dialog state (`chars`), the Image to font lists, sheet
picture, plan and busy flag (`imgfont`) stay in memory; added characters and
converted glyphs are ordinary project glyphs (up to `Model.LIMITS.glyphs`
4,096).
Build 25 adds no module and no key: `#imgfont-btn` (Characters ribbon group)
and `#start-imgfont` (start screen) call the same `openImgFont` (the start
screen closes first).
Build 26 changes no key either: `loadBuild` writes ` · Build <build>` into
`#build-rev` (the static fallback in `index.html` is ` · Build 26`), matching
`#status-build`; the `.pill` element reads `Works offline`; `.glyph-group h3`
loses its uppercase transform.
Build 27 adds `stroke` (center stroke line on/off, default on) and
`ribbon` (ribbon shown, default on) to `fontcraft.ui.v1` and no other key:
the window state (open, minimized, closed), the fullscreen state and the
stroke cache stay in memory. `js/stroke.js` (`?v=28`) loads after
`js/curve.js` and before `js/app.js` (`?v=30`).
Build 28 adds no key: the pen strokes are computed from the outlines, and
`js/stroke.js` (`?v=29`) loads before `js/app.js` (`?v=31`). Build 29 adds no
key: the trimmed lines come from the outlines; `js/stroke.js` is `?v=30`
(`js/app.js` stays `?v=31`). Build 30 adds `line` (`'shape'` or `'follow'`,
default `'shape'`) to `fontcraft.ui.v1` and no other key; the follow line
comes from the outlines, `js/stroke.js` is `?v=31` and `js/app.js` is `?v=32`.
Build 31 adds no ui key (`showOutlines` is a session view setting); it adds
`glyph.art` to the project (the art layer) and `js/model.js` moves to `?v=5`
(`js/app.js` `?v=34`, CSS `?v=27`). Build 32 adds `brush` (`{ nib, width,
thin }`, thin in percent) to `fontcraft.ui.v1`; the ribbons live in
`glyph.art` too; `js/model.js` is `?v=6`, `js/brush.js` is `?v=1` (loaded
after `js/stroke.js` and before `js/app.js`), `js/app.js` is `?v=35` and the
CSS is `?v=28`. Build 33 adds `flare` and `curl` to `brush` in
`fontcraft.ui.v1` and in `glyph.art`; `js/brush.js` is `?v=2`, `js/model.js`
is `?v=7`, `js/app.js` is `?v=36`; the CSS stays `?v=28`. Build 34 adds
`card` (`{ pad, radius, border, pattern }`, defaults 80 / 60 / 24 /
`'stripes'`) to `fontcraft.ui.v1` and `style: 'card'` with `card` to
`glyph.art`; `js/card.js` is `?v=1` (loaded after `js/brush.js` and before
`js/app.js`), `js/model.js` is `?v=8`, `js/app.js` is `?v=37` and the CSS is
`?v=29`. Build 35 adds no storage key and no change to the project format:
the button icons come from `js/icons.js` (`?v=1`, `data-ico` in
`index.html`), the point menu rows from `js/pointmenu.js` (`?v=1`); both
load after `js/card.js` and before `js/app.js` (`?v=38`), and the CSS is
`?v=30`. `js/app.js`: `hoverHit`, `hoverOptions`, `hitAnchor`, `hitCurve`
(adds `dist`), `hitAt` (point or handle first; the outline line wins when
`curve.dist × view.scale + 2 <` the distance to the point; then anchor,
line, inside of a shape), `sameHit`, `openPointMenu`, `closePointMenu`,
`onCanvasMenu` (`contextmenu` on the canvas), `pointMenuInfo`,
`runPointCommand`, `deleteNodeAt` (finds the node by place in
`Curve.normalize` before `Curve.deletePoint`; the Delete point tool calls
it too), `convertNodeAt`, `addPointAt`, `deleteShapeAt`, `nodeIsSmooth`.
The hover ring is drawn in `drawGlyphCanvas` after the points.

Build 36 adds no storage key and no change to the project format: the effects
change only the outlines (one Undo step per apply); `js/effects.js` is `?v=2`
(47th script, loaded after `js/card.js` and before `js/icons.js`),
`js/icons.js` is `?v=2` (undo, redo and effect icons), `js/app.js` is `?v=39`
and the CSS is `?v=31`. `js/app.js`: `Effects`, `fxUi`, the Effects dialog
(`fxByName`, `fxFillKinds`, `renderEffectFields`, `fxStatusText`,
`openEffects`, `fxReadOptions`, `fxSummary`, `fxOverflows`, `applyEffects`),
the Element menu items `effects`, `fx-pucker`, `fx-roughen`, `fx-tweak`,
`fx-twist`, `fx-zigzag`, `fx-warp`, `initRibbonTips()` (the hover and focus
tip `#ribbon-tip`; moves the button `title` to `data-tip-title` while the
tip shows and sets `aria-describedby`), the wheel scroll of `.ribbon`, and
`paletteDisabled` reads `currentGlyph()` so `need: 'outline'` commands are
enabled for source glyphs.

Build 38 adds no storage key and no change to the project format:
`js/pdf.js` (`?v=1`), `js/sheets.js` (`?v=1`) and `js/glyphsvg.js` (`?v=1`)
are the 49th, 50th and 51st scripts, loaded after `js/myfonts.js` and before
`js/app.js` (`?v=41`, 51 classic scripts); `js/model.js` is `?v=9`
(`cleanArt` keeps optional `color`), `js/trace.js` is `?v=6` (`PRESETS` gains
`ornate-initials`: Ornate Initials, 7 presets), the CSS is `?v=33`.
`index.html` adds `#previews-dialog` (font picker `#pf-font`, sample
`#pf-sample`, sizes `#pf-sizes`, DPI `#pf-dpi` and `#pf-dpi-custom`,
resolution `#pf-res`, page checks `#pf-page-sizes` and `#pf-page-map`,
proof `#pf-proof`, view scale `#pf-scale`, status `#pf-status`, archive
checks `#pf-inc-ttf/woff/woff2/png/pdf/docs`, buttons `#pf-png`, `#pf-pdf`,
`#pf-zip`, `#pf-close`), the Layers panel art colour row (`#layer-color-row`,
`#layer-color`, `#layer-color-theme`) and Image to font fields `#imgfont-res`
(1–255 %, default 100), `#imgfont-svg`, `#imgfont-color`. `js/app.js`:
`Sheets`, `PDF`, `GlyphSVG`; previews and archive (`pf`, `pfFillFonts`,
`pfLoadLane`, `pfUpdateSummary`, `pfDrawProof`, `pfControlsChanged`,
`pfSizesCommitted`, `pfDpiCommitted`, `pfPlan`, `pfDpi`, `pfRes`, `pfSlug`,
`pfCacheKey`, `pfPages`, `pfExportPng`, `pfExportPdf`, `pfExportZip`,
`pfLicenceText`, `pfReadmeText`, `pfFontsCss`, `pfButtons`, `openPreviews`),
File menu items `previews` and `export-svg` (`exportGlyphSVG`),
`artTintChanged`, `artTintTheme`, `drawArtFills(ctx, map, paths, col, colour)`
and the art stroke tint in `drawGlyphCanvas`, `pictureCanvas(file, max,
scalePct)` via `Sheets.workSize`, and `convertImages` resolution/SVG options
(`<slug>-letters-svg.zip`). Tests: `pdf` 5, `sheets` 9, `glyphsvg` 6,
`model` 28, `trace` 7.

Build 39 adds no storage key and no change to the project format:
`js/phrase.js` (`?v=1`) is the 52nd script, loaded after `js/glyphsvg.js`
and before `js/app.js` (`?v=42`, 52 classic scripts); the CSS is `?v=34`;
`js/model.js` and `js/trace.js` are unchanged. `index.html` adds
`#phrase-dialog` (font picker `#ph-font`, phrase `#ph-text`, sizes
`#ph-sizes`, kerning `#ph-kern`, letter spacing `#ph-track`, word spacing
`#ph-word`, line spacing `#ph-leading`, align `#ph-align`, wrap `#ph-wrap`,
status `#ph-status`, paper `#ph-paper`, buttons `#ph-reset`, `#ph-close`).
`js/app.js`: `Phrase`; File menu item `phrase` (`Phrase preview…`), command
`phrase` → `openPhrase`; `ph`, `phStatus`, `phFillFonts`, `phLoadLane`
(`laneBytes` → new `FontFace` `FontCraftPhrase<N>`), `phOptions`, `phRender`
(one `.ph-row` with `.ph-size` and `.ph-line` for each size; inline
`fontFamily`, `fontSize`, `lineHeight`, `letterSpacing`, `wordSpacing`,
`fontKerning`, `textAlign`, `whiteSpace`, `overflowWrap`), `phCommit`,
`phReset`. Tests: `phrase` 6.

Build 40 adds no storage key and no change to the project format:
`js/phrase.js` (`?v=3`) adds `charsOf`, `coverage`, `runs`, `usable`,
`sampleFor` and `outlined`; `js/app.js` (`?v=44`, 52 classic scripts); the
CSS is `?v=35` (`.ph-miss`, `.pf-sample-line`). `laneBytes` returns `ink`
(the characters the built bytes can draw): `projectInk()` for the project —
`Phrase.outlined(state.font.glyphs)`, or with a source font every source
character unless an outline-less project glyph takes its place — and
`Phrase.outlined(parsed.glyphs)` for a backup; the other lanes use `cps`.
Phrase preview: `ph.info.ink` for `Phrase.usable`, `runs`, `coverage` and
`sampleFor`; `.ph-miss` boxes; `#ph-fill` and `phFill`; `phAutoFill`; the
status count; `ph.info.cps.size` stays the glyph count. Previews & archive:
`pf.info.ink` for `pfSampleNote`, `pfAutoFill`, `pfSampleFill`,
`pfDrawProof` and `pfPages` (size rows); `#pf-sample-line`,
`#pf-sample-note`, `#pf-sample-fill`; `pfButtons` disables the fill when
nothing can be drawn. `index.html`: `#ph-fill`, `.pf-sample-line` with
`#pf-sample-note` and `#pf-sample-fill`, hints. Tests: `phrase` 10.

Build 41 adds no storage key and no change to the project format:
`js/fillmiss.js` (`?v=1`, 53rd script, loaded after `js/glyphsvg.js` and
before `js/phrase.js`) adds `SETS`, `MARKS`, `BELOW`, `SIMILAR`,
`MAX_DRAFTS`, `SOURCE_CPS`, `nameFor`, `coverage`, `missing`, `draft`,
`plan`; `js/app.js` (`?v=45`, 53 classic scripts); the CSS is `?v=36`
(`.fm-*`). `index.html`: Edit menu `Generate missing…` (command `fillmiss`),
`#fillmiss-dialog` (`#fm-sets`, `#fm-make`, `#fm-status`, `#fm-list`,
`#fm-reject-all`, `#fm-accept-all`, `#fm-close`). In `js/app.js`: `FillMiss`,
`fillmiss` `{ drafts, added }`, `fmEsc`, `fmThumb`, `fmRender`, `fmStatus`,
`fmFull`, `fmSourceFont` (project glyphs for `FillMiss.SOURCE_CPS` plus
untouched source glyphs read with `sourceHas`, `gidForCp`, `hasOutline`,
`contours`, `advance`), `fmFillSets`, `fmMake`, `fmAddDraft`, `fmAccept`,
`fmReject`, `fmAcceptAll`, `fmRejectAll`, `openFillmiss`; the dialog `change`
on `#fm-sets` drops the drafts, the `click` on `#fm-list` routes
`[data-fm-acc]` and `[data-fm-rej]` by row number, the `close` event flashes
the added count. Tests: `fillmiss` 13 (459 total).
