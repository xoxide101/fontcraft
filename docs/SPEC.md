# FontCraft — product spec and short plan

Status: concept v1.0, Build 17 (ZFontManager organize and compare tools), Build 16 (Font Manager metadata, licence and character map search tools), Build 15 (font set tools from FontWizard: project backups, preflight checks, copying characters from the source font), Build 14 (Typestash library tools: preview presets with script samples, Scripts coverage, glyph details in the character map), Build 13 (font manager utility tools from Font Manager) and Build 12 (font manager studio tools from ZFontManager), December 24, 2026.

This is the short plan for an offline browser font studio. FontCraft is a font
tool and a creation tool: you draw a typeface or open an existing `.ttf`/`.otf`
to edit in vector mode, set metrics and spacing, preview it in real words, and
export a font you can install or use in the Craft apps. The `.ttf` export and
import notes are in [TTF-PLAN.md](TTF-PLAN.md).

## 1. What it is

- **A creation tool.** Draw every glyph on a canvas, set its width, then
  export a real font file (`.ttf`, `.woff2`).
- **Offline.** No server, no account, no upload. The project stays in this
  browser. Files leave only when you export or save them.
- **For the Craft apps.** Fonts made here can go to `xoxide101/craft-fonts`,
  so PressCraft, Syncraft and the other apps can use them.
- **First goal:** one small, clean text and display face that installs and
  renders in a browser, then in PressCraft.

## 2. The base

FontCraft does **not** grow from the Syncraft board. It is closer to
**PressCraft** and **ABDCraft** (`storytold/fontcraft`): a studio with a canvas
and creation tools, plus a font tool.

From the **PressCraft** base (`xoxide101/presscraft`):

- Plain files, no build step. **Open `index.html` by double-click.** Works
  offline from the folder, needs no server.
- Studio layout: top bar, ribbon with tool groups, left library panel, centre
  desk with a canvas, right inspector, status bar.
- Light and dark themes from one set of colour tokens (`css/`), a `.json`
  project file per project, autosave in the browser, `launcher.json` for the
  Craft Hub, screenshots in `docs/`.
- Classic scripts and one test file run with Node.

From **ABDCraft** — **confirmed Dec 23, 2026:** its public repo is
**`storytold/fontcraft`** (ArtCraft's FontCraft, a cross-platform font manager
for the Craft Apps: Rust + egui, MIT OR Apache-2.0, app id
`ai.storyteller.fontcraft`). It is a desktop font manager, not a drawing
studio, and it is external to `xoxide101`. FontCraft takes these shared parts:

- **Craft Fonts store** as the export target: macOS
  `~/Library/Application Support/Craft Fonts`, Windows
  `%LOCALAPPDATA%\Craft Fonts`, Linux and the BSDs `$XDG_DATA_HOME/craft-fonts`.
- **The same outline tables it reads:** `head hhea maxp OS/2 hmtx cmap name
  post glyf loca`. Build 3 writes exactly this set, so a FontCraft `.ttf` is
  readable by the browser and by the ArtCraft app. (It also reads CFF, CFF2,
  GSUB, `kern`; colour tables COLR, sbix, CBDT; and ignores `SVG ` glyphs. It
does not list a bitmap-only font with no outlines.)
- **Font facts it shows in Info:** designer, licence, scripts and languages —
  the same facts our `name` records carry: designer (ID 9) and licence
  (ID 13) are in the model and written since Build 3.
- **Words for the same views:** Glyphs grid (search by character, code point
  or glyph name; copy character, code point, HTML entity, glyph name), Info,
  Waterfall, Tester, Compare (2–6 families, rows or columns) with **Guides**
  (baseline, x-height, cap-height), and sample text and size in the toolbar.
- **Web use:** CSS `@font-face` copy and a web font kit with CSS and files
  (`.woff2` export in Build 6).

Its code is Rust desktop code, so no code is copied. Its name FontCraft is
shared with the ArtCraft app; our repo is `xoxide101/fontcraft`.

From **VectorCraft** — **chosen by the user Dec 23, 2026** as the GeoCraft
source for image and curve tools: **`storytold/vectorcraft`** (a Rust vector
graphics app, pinned at commit `3410d10`). Build 5 takes the jobs it does for
image tracing and curve editing, as fresh JavaScript (`js/curve.js`,
`js/trace.js`, booleans in `js/vector.js`; no code copied):

- **Image Trace**, Black and White half: the six presets with the same values
  (Default, Black and White Logo, Sketched Art, Silhouettes, Line Art,
  Technical Drawing), Threshold, Paths, Corners, Noise (pixel area), Snap
  curves to lines; a picture placed as a guide and the trace written as
  vector outlines. Left out because a glyph is one colour: colour and
  grayscale tracing.
- **Curve tools:** Curve (smooth point) tool, Add anchor point, Convert
  anchor point (corner ⇄ smooth), Delete anchor point, handle lines,
  Simplify, Pathfinder booleans (Unite = Remove overlap, Subtract, Intersect,
  Exclude), Flip horizontal/vertical, Rotate 90°. Left out (no place in a
  one-colour font glyph): gradients, strokes, live shapes, OpenType features,
  variable axes.

From **FontForge** — the user gave `github.com/fontforge/fontforge` on
Dec 23, 2026 to integrate its features. FontForge is a free desktop font
editor (GPL-3.0) for Windows, macOS and Linux: it draws and edits outlines,
runs its Element menu tools (Transform, Add Extrema, Cleanup Glyph, Correct
Direction, Validate) and writes many font formats. Build 10 takes the
Element tools that fit a browser editor, as fresh JavaScript (`js/clean.js`;
no code copied) on FontCraft's own model, history and dialogs:

- **Transform** — scale, rotate, skew and move outlines (picked glyph or
  all), around the origin or the glyph centre, with an option to scale the
  advance width.
- **Add extrema** — a point where a curve reaches its top, bottom, left or
  right.
- **Cleanup glyph** — join points on one spot, straight curves become lines,
  outlines with no area go.
- **Correct direction** — outer outlines clockwise, the next outlines
  counter-clockwise, and so on.
- **Validate** — a dialog that checks the glyphs of the project against the
  TrueType rules (direction, extrema, crossing outlines, zero-length pieces)
  and fixes each glyph, or all of them, in one press.

Left out: hinting, OpenType layout tables (GSUB, small caps, superscripts),
stroke/outline/inline/shadow styles, merging and interpolating fonts, bitmap
strikes and FontForge's Python scripting. FontCraft stores whole font units,
so FontForge's “Round to Int” is always done.

From **RipperHybrid FontCraft** — the user asked on Dec 23, 2026 to integrate
its features: **`RipperHybrid/FontCraft`** (AshBorn; GPL-3.0), a font and
emoji module for rooted Android phones (Magisk, KernelSU, APatch) with a
local WebUI. That app browses the FontLib library
(`RipperHybrid/FontLib/fonts.json`: 45 fonts and 12 emoji packs, each with a
preview image and files with a URL, size and SHA-256), downloads a font and
an emoji pack, and flashes them into the system. Build 9 takes its **web
side** as fresh JavaScript (`js/fontlib.js`; no code copied):

- **Font and emoji library:** tabs **Fonts** and **Emojis** with preview
  cards (image, file, size); **Import** opens a font in the studio; an emoji
  pack is a colour font for Android and can only be downloaded.
- **Custom mirrors and repositories:** Auto (FontLib, then the mirrors of
  `fontcraft.pages.dev/mirrors.json` in priority order) or a custom JSON URL,
  saved in `fontcraft.library.v1`.
- **Download management:** progress on the card and in the dialog, **Cancel**,
  closing the dialog stops the download, a 25-second stall timer, a 15-second
  connect limit, a size check and a SHA-256 check.
- **A local file instead of the library:** **Pick a file on this computer…**
  opens the local picker (the browser's answer to the app's storage browser).

Left out because a web page cannot do it: writing fonts into the Android
system (that needs root and the module's scripts), the hybrid Font + Emoji
build queue, the GMS font cleaner, the root manager and binary settings, the
live terminal, the reboot button, the in-app update check and the debug
console. The library needs a network link; every other FontCraft tool still
works offline.

From **Syncraft**: only the repo and docs pattern. Repo root = app folder =
live site; `build.json`, `VERSION`, `?v=` marks; `docs/` with SPEC, HANDOFF
and API-MAP; tests with `npm test` (`node --test`).

From **Shift** — the user gave `github.com/shift-editor/shift` on Dec 23, 2026
to integrate its features. Shift is a cross-platform desktop font editor
(Rust, TypeScript, React, Canvas 2D, Electron; Apache-2.0/MIT after its
relicense; alpha releases 0.1.1 and 0.2.0; site `shift.graphics`). Build 11
takes the studio tools that fit FontCraft's TrueType model and a browser
page, as fresh JavaScript (`js/snap.js`, `js/langs.js`, `js/curve.js`,
`js/app.js`; no code copied):

- **Snap to metrics and points** — Select drags and Pen / Curve placement
  snap to the five metric lines and line up with other on-curve points, with
  guides, a halo on metric lines, Alt to turn it off and Ctrl / Cmd to
  suspend it.
- **Handle block** — pick a control point and set its exact angle and length.
- **Outlines block** — each outline's point count and direction, with a
  Reverse button; the first point is marked on the canvas.
- **Copy / Paste outline** — copy the outlines of one glyph and paste them
  into another; the advance width of the target stays.
- **Languages** — 22 languages with their required characters, the missing
  ones marked, and Generate for empty glyphs.
- **Appearance** — System, Light, Dark, Solarized Light, Dracula, Nord,
  Gruvbox and One Dark; the canvas follows.

Not taken from Shift in Build 11: components, variable fonts and axes, pages
and proof text, kerning in proof text, Hyperglot data (FontCraft keeps a
small built-in language list), SVG paste, bend curves, moving segments, the
recent-font launcher, and its desktop-only features (the UFO, Designspace
and Glyphs formats; text shaping; MCP and AI agents).

From **ZFontManager** — the user gave `github.com/TheHolyOneZ/ZFontManager` on
Dec 23, 2026. ZFontManager is a desktop font manager (Tauri 2, Rust, React 19;
GPL-3.0; site `zsync.eu/zfontmanager`): a font library with live previews, OS
font activation, watched folders, an online Google Fonts and Nerd Fonts
browser, tags and collections, compare and waterfall views, a deep inspector,
specimen sheet export, a command palette (`Ctrl+K`), eight themes with a custom
accent colour and interface font, and ten interface languages. Build 12 takes
the four tools that fit an offline browser editor, as fresh JavaScript
(`js/palette.js`, `js/specimen.js`, `js/style.js`, `js/app.js`; no code
copied):

- **Command palette** — `Ctrl+K` opens a search box over every menu command
  and the colour themes; commands that cannot run now are dimmed and skipped.
- **Specimen sheet** — a 1200 px PNG with the alphabet, the sample text at
  seven sizes and the font facts.
- **Character map** — every printable character of the project and its source
  font, drawn in the font, 16–96 px, click to copy.
- **Theme extras** — an accent colour (six presets, a custom colour or the
  theme default) and an interface font (default, serif, monospace) on top of
  the chosen colour theme.

Not taken from ZFontManager in Build 12: installing or activating fonts on the
computer, watched folders, the online Google Fonts / Nerd Fonts browser,
variable font axes, OpenType feature switches, tags, collections, favourites,
notes and multi-font compare (a browser page cannot install fonts or read
folders), interface languages, sounds, motion and scale settings, and the
trash and backup.

From **Font Manager** — the user gave `github.com/FontManager/font-manager`
on Dec 23, 2026. Font Manager is a GTK desktop font manager (C and Vala;
GPL-3.0; site `fontmanager.github.io`; about version 0.9.6): a font preview
and compare window (gnome-specimen style), activation of font families, a
Google Fonts catalog, font directories and substitutions, user collections,
an integrated character map with a Language Support list (the orthographies
of the font filter the map), automatic **Categories** of each font from its
properties (family kind, width, weight, slant, spacing, licence, vendor,
file type) and a Properties tab with the embedded metadata. Build 13 takes
the three parts that fit an offline browser editor, as fresh JavaScript
(`js/classify.js`, `js/app.js`; no code copied):

- **Categories** — Weight and Slant from the style name; Width (Condensed,
  Normal, Expanded) and Spacing (Monospace, Proportional) from the advances
  of the outlined characters; shown in the inspector with a note that says
  where the values come from.
- **Font properties** — a read-only dialog with three tables: this project,
  the categories and the source font (the metadata of an imported font).
- **Character map language filter** — a Language list (All characters and
  the 22 languages of FontCraft) that shows only the characters of that
  language, with how many the font has and which are missing.

Not taken from Font Manager in Build 13: installing, activating or removing
fonts on the computer, watched folders, the Google Fonts catalog, font
directories and substitutions, desktop settings, user collections, sounds,
and its preview and compare windows (FontCraft has its own Preview dialog).

From **Typestash** — the user gave `github.com/jatinkrmalik/typestash` on
Dec 23, 2026. Typestash is a self-hosted font library (Python standard
library server and a plain JavaScript page; MIT; site
`typestash.j47.in`; about version 0.3): a gallery set in each font, real
metadata from inside the files, smart filters with categories, a glyph map,
a type tester for variable fonts, preview presets and a Scripts menu
(Cyrillic, Greek, Arabic, Devanagari and more), waterfall, pairing and
compare views, favourites, collections and notes, uploads, downloads and
specimens, a duplicates and issues page, twelve themes and a command bar.
Build 14 takes the three parts that fit an offline browser editor, as fresh
JavaScript (`js/scripts.js`, `js/app.js`; no code copied):

- **Preview presets** — one-click sample texts (Pangram, Alphabet, Numbers,
  Punctuation) and a Script list with twelve writing systems; a note says
  how many characters of the sample the font has.
- **Scripts coverage** — the twelve writing systems with the base letters
  each needs, a have / total count, a bar and Complete / Partial / None, in
  the Languages dialog.
- **Glyph details** — a click in the character map copies the character and
  shows its glyph details (code point, glyph name, advance, shapes, points).

Not taken from Typestash in Build 14: the server and the font library index,
drag-and-drop fonts and `.zip` archives, uploads, favourites, collections and
notes, categories and smart filters, variable-font axes and OpenType feature
switches, pairings, a compare of up to eight fonts with metric bars,
downloads and family zips, the duplicates and issues page, its twelve
themes, the welcome tour, the surprise button, phone layouts and its
settings page.

From **FontWizard** — the user gave `github.com/karnyadavdev/FontWizard` on
Dec 24, 2026. FontWizard is a Windows desktop app (Python and Qt; MIT; about
version 6.0.0) that changes the system fonts of Windows 10 and 11 (registry
entries and WinSxS) to show a new font in the Start menu, title bars and
other apps, with a backup of the original files and a preflight check before
it changes anything. Build 15 takes the three parts that fit an offline
browser editor, as fresh JavaScript (`js/backup.js`, `js/preflight.js`,
`js/sourcecopy.js`, `js/app.js`; no code copied):

- **Backups** — File › Backups… keeps up to three copies of the project in
  this browser; Restore puts one back as one undo step, Delete removes one.
- **Preflight checks** — the Checks section of Font properties: Names,
  Designer and licence, Outlines, Kerning, Source font and Project size,
  each ok, note or warning, with a summary line. Nothing blocks a save.
- **Copy characters from the source** — the Source font block copies the
  glyphs of the source font into the project: all characters or the Latin
  range U+0020–U+2E7F of FontWizard, with an option to replace characters
  already in the project, one undo step.

Not taken from FontWizard in Build 15: changes to the system fonts of
Windows (registry, WinSxS, admin rights, restart), the style-slot weight
cards and identity transplant, the Local Fonts folder, the Fetch Fonts cloud
catalog, and the Apply Changes / Restore Original Fonts of the system fonts.

From **Font Manager** again — the user gave `github.com/FontManager/font-manager`
again on Dec 24, 2026. Build 16 takes three more parts as fresh JavaScript
(`js/fontinfo.js`, `js/cmfind.js`, `js/sfnt.js`, `js/app.js`; no code copied):

- **Licence type** — `licenceType(licence, copyright, url)` matches keywords
  in the licence text, the copyright notice and the licence URL against 13
  licences in match order (first match wins; otherwise `Unknown License`),
  as the License tab of Font Manager does. Font properties gains a Licence
  type row for the project and for the source font.
- **Extra source font facts** — `js/sfnt.js` reads name records 0 (copyright),
  8 (vendor), 10 (description), 11 (vendor URL), 12 (designer URL) and 14
  (licence URL), the OS/2 `fsType` embedding bits and the PANOSE family kind;
  the Source font table lists them (Designer URL, Vendor, Licence type,
  Licence URL, Copyright, Description, Embedding, Family kind).
- **Character map search** — the **Find** field of the character map: decimal
  (`#65`, `&#65`), hex (`U+0041`, `0x41`, `&#x41`, a bare hex code point of
  3–6 digits), a single character, or a glyph-name substring; Enter copies
  and picks the first match; the search works on top of the language filter
  and a status line says how many characters match.

Not taken from Font Manager in Build 16: installing, activating or removing
fonts on the computer, watched folders, font directories, the Google Fonts
catalog, collections, font sources, substitutions, desktop settings, the 128
orthography data files (FontCraft keeps its 22 languages), and the Unicode
character name table (search uses glyph names).

From **ZFontManager** again — the user gave `github.com/TheHolyOneZ/ZFontManager`
again on Dec 24, 2026. Build 17 takes its organizer, its compare view and its
copy-a-name action as fresh JavaScript (`js/organize.js`, `js/compare.js`,
`js/app.js`; no code copied):

- **Organize** — tags, a favorite star and a note on each font family in this
  browser (`fontcraft.organize.v1`), a list with text, tag and favorites
  filters, and Export / Import data (`fontcraft-organize.json`).
- **Compare fonts** — two to four fonts side by side with one sample text and
  size: this project, its source font and the backups, each drawn with its own
  `FontFace` and a note of how many characters of the sample it has.
- **Copy names** — the Family and PostScript name rows of Font properties copy
  the name.

Not taken from ZFontManager in Build 17: installing, activating or removing
fonts on the computer, watched folders, the online Google Fonts / Nerd Fonts
browser, variable font axes, OpenType feature switches, collections,
interface languages, sounds, motion and interface scale settings, the
first-launch tour, the trash, bulk multi-select actions and the tray.

## 3. What a font project holds

One project is one font. The model lives in `js/model.js`.

| Field | Meaning | Default |
| --- | --- | --- |
| `family`, `style` | Name shown in font menus | `Untitled font`, `Regular` |
| `designer`, `licence` | Credits and licence text (`name` IDs 9 and 13) | empty |
| `unitsPerEm` | Design units in one em (16–16384; an imported font keeps its own) | `1000` |
| `ascender`, `capHeight`, `xHeight`, `descender` | The metric lines | `800`, `700`, `500`, `−200` |
| `glyphs` | One entry per glyph, keyed by glyph name | `notdef` + A–Z, a–z, 0–9, punctuation |
| `kerning` | Pairs `{ left, right, value }` between glyph names | none |
| `source` | Link to an imported source font `{ key, file, format, glyphs }`, or `null` | `null` |

A picture placed as a trace guide is not part of the project file: it stays
in the session (`state.guides`, by codepoint) and is never part of the font.

A glyph is `{ name, cp, advance, contours }`:

- `name`: glyph name (`A`, `zero`, `period`, `space`, `uni20AC`).
- `cp`: Unicode codepoint, or `null` for `.notdef`.
- `advance`: the glyph's width in font units (space 300, others 600 at start).
- `contours`: closed outlines. Each contour is a list of nodes
  `{ x, y, on }`; `on` is an on-curve point or a quadratic off-curve control
  point (the TrueType shape). All contours are closed.

The project file is `.fontcraft.json` (readable JSON). A project saved here
opens in a later build without loss.

**Source-backed projects (Build 3).** When you import a `.ttf` or `.otf`, the
font bytes stay in this browser (IndexedDB `fontcraft` → `sources`) and the
project holds only the glyphs you edit or add, plus the `source` link. The
Edit overlay is a small file even for a 65,535-glyph font. On TTF export the
overlay merges back into the source font (raw copy of unchanged glyphs; CFF
glyphs converted to quadratic TrueType contours; edited glyphs replaced; new
glyphs appended).

## 4. The studio

- **Top bar (title bar, Build 27):** the FontCraft mark, `FontCraft — <project>` (the browser tab title is `<project> — FontCraft`), a search-style **Search commands** button (`#palette-btn`, opens the command palette, Ctrl+K), the **Works offline** pill (muted, Build 26), the build badge (`FontCraft v1 · Build N`, the same build number as the bottom bar) and the window controls − □ × in Windows 11 style: **Minimize** (`#win-min`) shows the desktop shell (`#desktop`: wallpaper, a taskbar with the FontCraft button and a clock, a hint); **Maximize** (`#win-max`) and a double-click on the title bar switch the browser to full screen and back (Fullscreen API, the button reads `Restore down` while full screen); **Close** (`#win-close`) shows the desktop with the FontCraft icon (`#desk-icon`). One click on the taskbar button or the icon opens the window again; the project is saved when the window goes away. Narrow screens keep the title bar on one line (search label, pill and badge step aside). Light and dark themes use Windows 11 colours and the Segoe UI font first (Build 27).
- **Menu bar:** File (Start screen…, New font, Open…, Save, Import font…,
  Craft Fonts, Font library…, Import picture…, Export TTF, Export WOFF, Export
  WOFF2, Send to Craft Fonts…), Edit (Undo, Redo,
  Add character…, Copy outline, Paste outline, Delete picked point, Reverse
  outline, Remove overlap,
  Subtract, Intersect, Exclude, Simplify outline, Flip horizontal, Flip
  vertical, Rotate 90° clockwise, Spacing and kerning…), Element (Transform…,
  Add extrema, Cleanup glyph, Correct direction, Validate font…), View
  (Zoom in, Zoom out, Fit glyph, Ribbon (Build 27, Ctrl+F1), Center stroke
  line (Build 27, S, ✓ when on), Grid reference (Build 23, G), Characters tab,
  Craft Fonts tab, Find a character, Preview…, Languages…, Appearance…), Tools
  (Select, Pen, Curve,
  Add point, Convert point, Delete point, Rectangle, Ellipse, Erase), Help
  (Keyboard shortcuts, About FontCraft). Hover switches an open menu; Esc or
  a click outside closes it. Items that need history or a picked point are
  off until they can run.
- **Ribbon:** History (undo and redo arrow buttons), Characters (add,
  import picture, Languages…), Font (import font, Craft Fonts, Library…, Preview…,
  Spacing…), Draw
  (select, pen, curve, add point, convert, delete point, shape with kind,
  eraser, Center stroke (Build 27, toggles the center stroke line)), Element
  (Transform…, Add extrema, Cleanup, Direction, Validate…), Export (TTF,
  WOFF, WOFF2, Send to Craft Fonts…). A chevron at the right end
  (`#ribbon-collapse`, Build 27) collapses the ribbon to a thin strip and
  brings it back, as does `Ctrl+F1` or View › Ribbon; the state is saved as
  `ribbon`. The ribbon wraps onto more rows on narrow screens, and
  a group wraps its own buttons when it alone is wider than the screen.
- **Status line (under the ribbon):** the tool hint and short messages:
  imports, export result, errors.
- **Left panel — Characters tab:** rows for A–Z, a–z, 0–9 and punctuation,
  then **More in this font** (with Show more) for large fonts. A search box
  finds a character, a code point or a glyph name. A glyph without a real
  outline can show a mark. Click to pick a character. A **cell size** slider
  sets 4–10 columns. Right-click a cell for the copy menu (Character, Code
  Point, HTML Entity, Glyph Name); double-click, or Enter on a focused cell,
  copies the character.
- **Left panel — Craft Fonts tab:** the 7 files (6 families) used by the other
  Craft apps, from `xoxide101/craft-fonts` at a pinned commit, each with an
  **Import** button and a **Pick a font file…** fallback.
- **Desk — glyph canvas:** paper cell with guides for ascender, cap height,
  x-height, baseline and descender; the start line at 0; the advance width
  line; a faint cue of the picked character. The box follows the font's units
  per em and metrics. Zoom (25%–800%, 25% steps) and pan (Space+drag, middle
  drag, wheel, Shift+wheel, Ctrl+wheel at the pointer) keep every node vector
  and hit-testable; Fit (F, Ctrl+0) returns to 100% with the box centred.
  A picture guide shows dimmed behind the picked character; the trace preview
  draws as dashed lines; handle lines join each control point to its on-curve
  neighbours. **Center stroke line (Build 27, on by default):** a smooth
  accent line, with a paper halo and the label `Center stroke` at the top
  left, runs through the middle of every stroke of the picked character
  (`js/stroke.js`; see item 42). It hides while a drag changes the outlines.
  The bottom bar has a zoom slider (25%–800%) next to the scale controls.
- **Right panel — Inspector:** the picked glyph (character, codepoint, name,
  advance, outline count, side bearings), **Reverse outline**, **Remove
  overlap**, **Subtract**, **Intersect**, **Exclude**, **Simplify**, **Flip
  H**, **Flip V** and **Rotate 90°**; the font (family, style, designer,
  licence, units per em, ascender, cap height, x-height, descender); a
  **Source font** block; a **Picture and Image Trace** block (import/remove
  picture, preset, Threshold, Paths, Corners, Noise, Snap curves to lines,
  live counts, Trace).
- **Bottom bar:** the picked glyph readout (character, code point, name,
  advance, shapes, points), the font summary (family, style, units per em),
  the scale controls (zoom slider 25%–800%, −, percent readout, +, Fit) and the
  build label.
- **Dialogs:** Keyboard shortcuts (?), About FontCraft (version and build),
  **Preview…** (Build 5): **Tester** (sample text, 8–120 pt, left/center/right,
  Guides for cap height, x-height and baseline), **Waterfall** (the sample at
  sizes 8, 9, 10, 11, 12, 14, 16, 18, 21, 24, 28, 32, 36, 48, 60, 72, 96,
  120 pt) and **Compare** (this font against its source font, side by side,
  with guides). The preview font is written from the project with
  `js/ttf.js` and loaded with `FontFace`. **Spacing…** (Build 6): a strip of
  a sample text drawn with a font written from the project; **Spacing** mode
  drags the gap after a glyph to set its advance width, **Kerning** mode
  drags the gap between two glyphs to set the pair value (0 removes it); the
  pair list has value fields and ×, and Left / Right / Value / Add pair adds
  a pair. Arrow keys move a focused handle by 10 units (Shift: 1). One drag =
  one undo step; `Ctrl+Z` / `Ctrl+Shift+Z` work inside the dialog.
  **Auto-spacing** (Build 8): **Tight** / **Normal** / **Loose** set the
  left and right side bearing of every outlined glyph to 3%, 6% or 10% of the
  em (30 / 60 / 100 at 1000 upm; the buttons show the value); **Equal sides**
  sets both side bearings of every outlined glyph to the average of all
  current side bearings; **Copy advance from the source** (shown with a source
  font) sets each project glyph's advance back to the source font advance.
  Each press is one undo step and reports in the readout and status line.
  **Send to Craft Fonts…** (Build 7): route 1 shows the Craft Fonts store
  folder for this system with **Copy store path**, **Download TTF** and
  **Download WOFF2**; route 2 downloads a ZIP package (TTF, WOFF2, `fonts.css`,
  `README.txt`) for `xoxide101/craft-fonts`. The dialog shows the package size
  and the `FontFace` check. **Font library…** (Build 9): the FontLib library
  of the FontCraft app for Android — tabs **Fonts** and **Emojis** with
  preview cards; **Import** downloads a font and opens it in the studio;
  **Download** saves an emoji pack; progress bar, percent and **Cancel** on
  the card; a source row (Auto with mirrors, or a custom JSON URL), Reload,
  **Pick a file on this computer…**, and a footer that stays in view while
  the card grid scrolls. **Transform…** (Build 10, FontForge Element ›
  Transform): six fields (Scale X %, Scale Y %, Rotate °, Skew X °, Move X,
  Move Y), **Apply to** (picked glyph or every glyph with an outline in this
  project), **Around** (baseline origin or the centre of the glyph) and
  **Scale the advance width with the glyph**; Apply or Enter in a field
  applies, the dialog stays open and reports what it did (or why not:
  nothing to apply, a number is missing, skew past ±79°, points past ±16384
  units). **Validate font…** (Build 10, FontForge Element › Validate): a
  summary (`n of N glyphs have problems.` or `No problems found in N
  glyphs.`), one row per glyph with a problem (glyph name and code point,
  the problems, **Fix**), **Fix all** and **Close**. Fix repairs direction,
  curve extremes and zero-length pieces; crossing outlines are left for
  Edit › Remove overlap or Simplify outline. Each fix is one undo step.
- **Shift-style studio tools (Build 11):** the inspector adds a **Handle**
  block (Angle ° and Length of the picked control point, with Apply) and an
  **Outlines** block (one row per outline: point count, direction, Reverse).
  Edit › Copy outline / Paste outline moves outlines between glyphs. The
  **Languages…** dialog (`#langs-dialog`, also View › Languages…) lists 22
  languages with have / total, shows the picked language's characters as
  filled or missing chips, and Generate adds the missing ones as empty
  glyphs (one undo step; stops at 1024 glyphs). View › **Appearance…**
  (`#theme-dialog`) sets the theme: System, Light, Dark, Solarized Light,
  Dracula, Nord, Gruvbox or One Dark, saved in `fontcraft.theme.v1`. Select
  drags and Pen / Curve points snap to the metric lines and other on-curve
  points with dashed guides; Alt turns snapping off, Ctrl or Cmd suspends
  it for one move.
- **Font manager studio tools (Build 12, from ZFontManager):** **View ›
Command palette…** (`#palette-dialog`, `Ctrl+K`, or the top bar **Commands**
button) lists every command and the eight themes with a ranked search;
disabled commands are dimmed and skipped; Enter runs the picked row (a
theme row calls `setTheme`). **File › Export specimen…** (`#specimen-dialog`)
draws a 1200 px specimen sheet on a canvas in a `FontFace` built from the
project: family, facts, designer and licence, the alphabet, the sample text
at 14–100 px, footer; **Sample** and **Capitals** redraw it and **Save PNG**
downloads `<family>-<style>-specimen.png`. **View › Character map…**
(`#charmap-dialog`) shows the printable characters of the project and its
source font in the project font, 16–96 px (slider), 240 at a time with
**Show more**; a click copies the character. **Appearance…** adds an
**Accent colour** (six presets, a custom colour, **Theme default**) and an
**Interface font** (Default, Serif, Monospace), saved in
`fontcraft.appearance.v1`; the overrides are inline CSS variables on
`<html>` (`--accent`, `--accent-ink`, `--accent-soft`, `--font-ui`) and the
canvas follows the accent (`theme()`).
- **Font manager utility tools (Build 13, from Font Manager):**
  `#categories-block` in the inspector (after the Font block, before the
  Source font block) shows **Weight**, **Width**, **Slant** and **Spacing**
  with a note; `js/classify.js` (`FontCraftClassify`) computes them —
  `weightOf` and `slantOf` from the style name, `advanceStats`, `widthOf`
  and `spacingOf` from the outlined characters (mean advance ÷ units per em:
  below 0.48 Condensed, above 0.78 Expanded, else Normal; advance range of
  at most 1 unit Monospace; Unknown with fewer than 2 outlined characters).
  **View › Font properties…** (`#properties-dialog`, command `properties`)
  opens a read-only dialog: **This project** (names from `Classify.names`,
  designer, licence, metrics, glyphs and characters, outlined characters /
  outlines / points, kerning pairs, project size), **Categories** (the four
  categories, mean advance, advance range, outlined characters) and
  **Source font** (`None: drawn in FontCraft`, not connected, or the
  imported font: family, style, full name, PostScript name, version,
  designer, licence, outlines, glyphs and characters, units per em, file
  size, tables). The character map gains **Language** (`#cm-lang`):
  `All characters` and the 22 languages of `Langs.LANGUAGES`; a language
  lists only `Langs.chars(lang)` in code point order, with a count such as
  `English: 52 of 52 characters in this font. Complete. Click one to copy
  it.`, `Spanish: 66 of 68 characters in this font. 2 missing. Click one to
  copy it.` or `Russian: 0 of 66 characters in this font. No characters of
  Russian are in this font yet.`, and the status line `Filtered to
  English (52 characters), like the Language Support list of Font Manager.`;
  a change of language starts **Show more** again at 240 cells.
- **Typestash library tools (Build 14, from Typestash):**
  `js/scripts.js` (`FontCraftScripts`): `SCRIPTS` (12 writing systems with
  `id`, `name`, `sample` and `chars`), `PRESETS`, `textChars`, `coverage`,
  `list`, `sample`, `textStats`, `preset`, `match`. The Preview dialog
  (`#preview-dialog`) has a presets row `#pv-presets` (`#pv-preset-btns`
  with one button per preset, `#pv-script` with the twelve scripts) and a
  note `#pv-preset-note`: when the sample text is a preset or a script
  sample, the note says `Preset: Pangram. This font has 28 of 28 characters
  of the sample. Complete.`, `Script: Cyrillic. This font has 3 of 35
  characters of the sample (32 missing).` or `Script: Kana. This font has 0
  of 12 characters of the sample; no character of it is in this font yet.`
  (counted with `Scripts.textStats` over the project and its source font);
  a typed sample hides the note and clears `#pv-script`. The Languages
  dialog has a **Scripts** block (`#lang-scripts`, filled by
  `renderScripts`): Latin, Cyrillic, Greek, Arabic, Hebrew, Devanagari,
  Bengali, Tamil, Thai, CJK, Hangul and Kana with a have / total count, a
  bar and Complete / Partial / None (`Scripts.list`); CJK, Hangul and Kana
  count the different characters of their sample text. The character map
  picks the clicked character (`charmap.picked`, accent outline,
  `aria-pressed`) and shows its details in `#cm-info`: `A · U+0041 · glyph
  A · advance 600 · 1 shape, 4 points`, `… · advance 600 · no outlines
  yet`, or `… · in the source font only (not in this project yet)`; a
  language filter keeps a pick that is still listed and clears it when it
  is not.
- **Font set tools (Build 15, from FontWizard):** `js/backup.js`
  (`FontCraftBackup`): `KEY` `fontcraft.backups.v1`, `MAX` 3, `create`,
  `clean`, `add`, `remove`, `label`. File › Backups… opens
  `#backups-dialog`: **Back up now** (`#backup-now`) saves the project text
  as a backup (`{ id, at, family, style, glyphs, chars, size, text }`, at
  most 3, newest first, a fourth drops the oldest), a row per backup in
  `#backup-list` (`.bk-row` with `Family · Style`, date and time, glyph and
  character counts and JSON size, **Restore** and **Delete**), and a note
  `#backup-note`. **Restore** replaces `state.font` inside `mutate` (one
  undo step; `Ctrl+Z` brings the current project back) and reconnects the
  source font from IndexedDB when its link changed. `js/preflight.js`
  (`FontCraftPreflight`): `GLYPH_LIMIT` 1024 and `run(font, ctx)` →
  `{ rows, counts, summary }`; the **Checks** section of `#properties-dialog`
  (`#prop-checks`, `#prop-checks-summary`) shows six rows — Names, Designer
  and licence, Outlines, Kerning, Source font, Project size — with state
  ok (`✓`), note (`·`) or warn (`!`) and a summary line such as
  `Preflight: 6 ok. All checks pass. Ready to export.` or `Preflight: 2 ok,
  2 notes, 2 warnings. Fix the warnings before export.` Nothing blocks a
  save. `js/sourcecopy.js` (`FontCraftSourceCopy`): `LATIN_START` 0x20,
  `LATIN_END` 0x2E80, `inLatin`, `plan`, `describe`. The Source font block
  shows `#copy-source-btn` (**Copy characters from the source…**) only
  when a source font is connected and linked; `#sourcecopy-dialog` offers
  **All characters** (`#sc-mode-all`) and **Latin range only**
  (`#sc-mode-latin`, U+0020–U+2E7F, the Latin set of FontWizard, Cyrillic
  and Greek below U+2E80 inside), **Replace characters that are already in
  this project** (`#sc-replace`, off by default), the plan line `#sc-plan`
  (`161 characters will be copied. Free glyph slots in this project: 1023
  of 1024.`, `159 characters will be copied (2 outside the Latin set).`,
  `Nothing to copy (161 already in this project).`) and `#sc-copy`, which
  copies the planned characters as project glyphs (advance and contours
  from the source) in one undo step. Free slots are `Model.LIMITS.glyphs`
  minus the project glyphs; Replace adds back the characters already in the
  project. Not from FontWizard: changes to the system fonts of Windows
  (registry, WinSxS, admin rights, restart), the style-slot weight cards,
  the Local Fonts folder, the Fetch Fonts cloud catalog and identity
  transplant.
- **yunatype QuickLook, a large preview of one font at a time (Build 21, from yunatype):**
  `js/quicklook.js` (`FontCraftQuickLook`; View › `QuickLook…`,
  `#quicklook-dialog`): `MIN_SIZE` 16, `MAX_SIZE` 96, `SIZE` 44,
  `MAX_SAMPLE` 120, `MAX_CHARS` 240, `SAMPLE` `Handgloves`, `PRESETS` (the
  sample presets: `handgloves`, `pangram`, `numbers`, `capitals`, `kana`),
  `KINDS` (the source names Project, Source font, Backup), `clampSize`,
  `cleanSample(text)` (one trimmed line, `SAMPLE` when empty, at most 120
  characters), `matchPreset(text)` (the preset with this text or `''`),
  `ensure(lanes, id)` (a lane in the list, else the first, else `''`),
  `step(lanes, id, dir)` (up or down the list with a wrap), `weights(lanes,
  id)` (the lanes of the same family name in lower case, in list order; the
  lane itself, or itself alone without a family), `stepWeight(lanes, id,
  dir)` (left or right through those weights with a wrap), `chars(cps, max)`
  (the printable codepoints in order without repeats, up to `max`; returns
  `{ list, total, shown }`), `charsNote(set)`, `details(lane, info)` (ten
  rows: Family, Style, From, Glyphs, Units per em, Ascender, Cap height,
  x-height, Descender, Average width; the vertical metrics in font units),
  `status(lane, size, glyphs, pos)` and `fmt(n)` (thousands with commas).
  The dialog: `#ql-sample` (sample text), `#ql-preset` (Sample text ▾),
  `#ql-size` with `#ql-size-out`; `#ql-list` with a `.ql-row` per lane (short
  name, kind); `#ql-weights` with a `.ql-w` button per weight (or a note
  when the family has one weight); `#ql-big` (the large preview, in the face
  at the size); `#ql-chars` with a `.ql-char` per character (`title` `U+…`)
  and `#ql-chars-note`; `#ql-details` (a `dl` of the rows); `#ql-status`;
  `#ql-close`. Arrow up and down in the dialog move through the fonts,
  arrow left and right through the weights; in the sample field the arrow
  keys edit the text. `renderQuickLook` makes one `FontFace`
  (`FontCraftLook<N>`) per visited lane on first use through `laneBytes`
  (the same bytes as Compare, Pair and App font; `laneBytes` also returns
  `upm`) and keeps it in a cache until the dialog closes; the dialog close
  deletes the faces. `fontLanes` also gives each lane its `family` and
  `style` for the weights. The state is in memory only. Not from yunatype:
  system font activation, folders on disk, the Inbox, drag and drop onto
  design apps, Google Fonts, automatic updates and the desktop app.
- **mtpFontManager app font, weights and text styles (Build 20, from mtpFontManager):**
  `js/appfont.js` (`FontCraftAppFont`; View › `App font…`, `#appfont-dialog`):
  `KEY` `fontcraft.appfont.v1`, `WEIGHTS` (the nine `UIFont.Weight` weights
  with the titles of mtpFontManager: `ultraLight` Ultra Light, `thin` Thin,
  `light` Light, `regular` Regular, `medium` Medium, `semibold` Semibold,
  `bold` Bold, `heavy` Heavy, `black` Black), `STYLES` (the eleven
  `UIFont.TextStyle` text styles with their point size at the Large content
  size: `largeTitle` 34, `title1` 28, `title2` 22, `title3` 20, `headline`
  17, `body` 17, `callout` 16, `subheadline` 15, `footnote` 13, `caption1`
  12, `caption2` 11; default weight `semibold` for `headline` and `regular`
  for the rest, as in mtpFontManager `applyFontToDynamicTypes`), `CATEGORIES`
  (the twelve content size categories: `xs`, `s`, `m`, `l` Large = 1, `xl`,
  `xxl`, `xxxl`, `ax-m`, `ax-l`, `ax-xl`, `ax-xxl`, `ax-xxxl`; factors 0.82
  to 2), `weightById`, `styleById`, `categoryById`, `weightName`,
  `cleanWeight(id, fallback)`, `cleanCategory`, `defaultRole`, `cleanWeights`
  (the nine weights → a font id or `''` = the app font), `cleanRoles`
  (style → weight, the default weight for a bad value), `defaults()`,
  `clean(raw)` (a saved mapping or its JSON text → `{ app, category,
  weights, roles }`), `roleOf`, `resolve(styleId, mapping)` (the font of the
  style's weight, else the app font), `used` (the font ids the styles draw
  with, once each) and `scaledSize(styleId, categoryId)` (Large size ×
  factor, whole px, at least 1). FontCraft uses one factor per content size
  for every style (UIKit has its own sizes, which mtpFontManager takes from
  it). The dialog: `#af-app` (the app font: project, source font or backup),
  `#af-category` (content size), `#af-reset` (the defaults), `#af-weights`
  with a `.af-wrow` per weight (`.af-wname`, a `.af-wsel` with `App font` and
  the lanes), `#af-styles` with a `.af-srow` per style (`.af-sname`,
  `.af-smeta` `17 px · Regular`, a `.af-sweight` select and `.af-sample`
  drawn at the scaled size in the face of the resolved font), `#af-status`
  (`App font: … · Content size: … .`), `#af-close`. `renderAppFont`
  loads one `FontFace` (`FontCraftApp<N>`) per lane in use through
  `laneBytes`, keeps the faces of lanes still in use and deletes the others;
  the faces are deleted when the dialog closes. The mapping is saved in
  `fontcraft.appfont.v1` and read at start by `loadAppFont`; a lane that is
  no longer here falls back to the project or to the app font. Not from
  mtpFontManager: iOS system font swizzling, a navigation bar and bar button
  fonts, UIKit views (labels, buttons, text fields, text views), custom text
  styles from `DynamicFontRegistry`, plist files for the font declaration,
  and the iOS app or CocoaPods package.
- **Typestash pairing, compare views and four more themes (Build 19, from Typestash):**
  `js/pairing.js` (`FontCraftPairing`; View › `Pair fonts…`, `#pair-dialog`):
  `MIN` 2, `TITLE_SIZE` 40 (20–96), `BODY_SIZE` 18 (12–32), `TITLE` and `TEXT`
  (the starting heading and two-paragraph body text), `CONTRAST` (the body
  categories that go with a heading category: serif → sans; sans → serif or
  sans; display or script → sans or serif; mono → sans; other → sans or
  serif), `cleanCat`, `others` (the lanes that can be the other part), `pick`
  (the heading and body lanes; null when missing or the same), `suggest` (a
  body lane from the contrast pool when it is not empty, else any other lane;
  `rand` picks in the pool), `swap`, `ensure` (a usable pair from saved ids),
  `clampTitleSize`, `clampBodySize`. The dialog lanes are the compare lanes:
  this project, its source font (category from `Category.classify`) and up to
  three backups. The heading lane's category is known for the source font and
  for a project or backup of the same family as the source; without one, a
  sans body lane is preferred. `renderPair` loads two `FontFace`s
  (`FontCraftPair<N>`) from the shared `laneBytes` (bytes, codepoints and
  metrics of one lane, also used by Compare) and fills `#pair-preview`:
  `#pair-kicker`, `#pair-heading-sample` (heading face, heading size) and
  `#pair-para-sample` (body face, body size, paragraphs kept); the faces are
  deleted when the dialog closes. `js/compare.js` (`FontCraftCompare`): `VIEWS`
  (`cols`, `rows`, `overlay`), `cleanView`, `word` (first word of the sample,
  16 characters, `Handgloves` when empty), `METRICS` (`xHeight`, `capHeight`,
  `ascender`, `descender`, `width`), `metricsOf({ unitsPerEm, xHeight,
  capHeight, ascender, descender, meanWidth })` (fractions of the em, 3
  decimals, positive descender), `metricMax(items)`, `metricPct(value, max)`
  (whole percent, 4 % at least for a value above 0), `metricText`. The compare
  dialog has the view buttons `#cmp-view` (`.cmp-view-btn`) and the grid
  classes `cmp-view-cols` / `cmp-view-rows` / `cmp-view-overlay`. In `cols`
  each lane has a `.cmp-metrics` list of five `.cmp-metric` rows (name, bar
  `.cmp-bar i`, value `code`). In `overlay` the `renderCompareOverlay` legend
  `.cmp-legend` has a `.cmp-chip` per lane (colours `.cmp-k0` to `.cmp-k3`,
  `aria-pressed`, a click hides or shows the layer in `compare.hidden`) and the
  `.cmp-stage` stack holds the `.cmp-layer` spans on one baseline
  (`.cmp-baseline`). The average width of a project or backup is the mean
  advance of a to z, taking the source advance for a letter the project has
  not drawn yet. Appearance adds four themes with their CSS tokens and
  swatches: `github` GitHub Light, `tokyo` Tokyo Night, `catppuccin` Catppuccin
  Mocha, `rose-pine` Rosé Pine Dawn (12 themes with the eight of Build 11);
  `DARK_THEMES` in `js/app.js` sets the soft accent of the theme editor (`1f`
  on light themes, `26` on dark). Not from Typestash: `.zip` archive drops,
  housekeeping, saved pairings, type tester leading, tracking, colour swatches
  and OpenType feature switches, more than four overlay lanes, a multi-family
  library, and its server, search and accounts.
- **tuna-fonts collection, category and feature tools (Build 18, from tuna-fonts):**
  `js/collection.js` (`FontCraftCollection`): `MAX_FACES` 256,
  `isCollection`, `label`, `read` (all faces of a `ttcf` file: index, offset,
  outline kind, family, style, fullName, postScriptName, glyphCount, table
  tags; a broken face has `error`), `extract` (one face as a plain font: new
  sorted table directory, 4-byte aligned tables, table checksums and
  `head.checkSumAdjustment`). Import font…, Open… and a dropped file that
  starts with `ttcf` open `#ttc-dialog`: `#ttc-file`, `#ttc-list` with a
  `.ttc-row` per face (`.ttc-row-name`, `.ttc-row-meta`, `aria-pressed`,
  disabled when the face has an error), `#ttc-status` (`This collection holds
  N faces. Pick one to import.`), **Import face** `#ttc-import` and
  **Cancel** `#ttc-close`; the first readable face is picked; a click picks,
  a double-click or Import face cuts the face out and imports it with the
  file name `<file> · face N`. `js/category.js` (`FontCraftCategory`):
  `CATEGORIES` (`sans` Sans serif, `serif`, `script`, `display`, `mono`
  Monospace, `other` Other scripts), `SUBS` (serif: `oldstyle`,
  `transitional`, `modern`, `slab`; sans: `grotesque`, `humanist`,
  `geometric`, `rounded`), `classify({ family, panose, familyClass,
  codepages, unicode })` → `{ id, name, sub, subName }` with the rules of
  tuna-fonts' `categoria.rs` (other scripts by name or code pages; mono by
  PANOSE proportion 9 or name; display and script by PANOSE kind, class or
  name; serif or sans by PANOSE serif style, sFamilyClass, then name; else
  display; subcategory by name, sFamilyClass subclass, then PANOSE). Font
  properties adds two rows to the Source font table: **Category** (for
  example `Serif · Old style`) and **OpenType features** (the known GSUB
  feature tags in `FontInfo.FEATURES` order with their tag, `ss01`–`ss20`
  as `Stylistic sets (…)`, other tags as they are; the row is left out when
  there are none). `js/sfnt.js` reads sFamilyClass, the four ulUnicodeRange
  words and ulCodePageRange1 (OS/2) and the GSUB FeatureList tags
  (`opentypeFeatures`). Dropping a font or a project on the window shows
  `#drop-overlay` (`.drop-box`, `Drop a font or a FontCraft project to open
  it`) and opens the first dropped file through `openAnyFile`. Not from
  tuna-fonts: installing or removing fonts, the registry and recycle bin,
  watched folders, the tray, the Google Fonts catalog, `.zip`/`.7z`/`.rar`
  archives, OpenType feature switches and examples, a manual category, the
  sidebar categories, multi-select, `.ttc` writing, interface languages,
  sounds, motion and scale settings, the tour, updates and support.
- **ZFontManager organize and compare tools (Build 17, from ZFontManager):**
  `js/organize.js` (`FontCraftOrganize`): `KEY` `fontcraft.organize.v1`,
  `MAX_TAGS` 12, `TAG_LEN` 24, `NOTE_LEN` 1000, `FAMILY_LEN` 80, `cleanTag`,
  `tagsFrom`, `entry`, `blank`, `empty`, `clean`, `get`, `set`, `favorite`,
  `addTag`, `removeTag`, `setNote`, `merge`, `list`, `allTags`, `filter`,
  `toJSON`, `fromJSON`. View › Organize… opens `#organize-dialog`: the
  editor of this project's family (`#org-family`, **☆/★ Favorite**
  `#org-fav`, tag chips `#org-tags` with `.org-tag-x`, `#org-tag-input` +
  `#org-tag-add`, note `#org-note` saved on input, status `#org-status`),
  the list `#org-list` (`.org-row` with star, name, chips and note),
  `#org-search`, `#org-tag-filter`, `#org-fav-only`, **Export data**
  `#org-export` (`fontcraft-organize.json`) and **Import data…**
  `#org-import` (`#org-file`, merge: favorite of either, tags united, an
  imported note replaces the note when it is not empty, new families
  added). `js/compare.js` (`FontCraftCompare`): `MIN` 2, `MAX` 4,
  `MIN_SIZE` 12, `MAX_SIZE` 96, `DEFAULT_SIZE` 40, `clampSize`, `pick`,
  `enough`, `defaultPick`, `coverageNote`. View › Compare fonts… opens
  `#compare-dialog`: the lane checkboxes `#cmp-picks` (this project, the
  source font when connected, up to 3 backups), `#cmp-sample`, `#cmp-size`
  with `#cmp-size-out`, the lanes `#cmp-grid .cmp-lane` (name, sample in a
  `FontFace`, coverage note) and `#cmp-status`; fewer than 2 picks shows
  `Pick at least 2 fonts to compare (up to 4).`. Font properties adds a
  **Copy** button (`.prop-copy`) to the Family and PostScript name rows and
  the note `#prop-copy-note` (`Copied family: …`, `Copied postscript name:
  …`). Not from ZFontManager: installing or activating fonts, watched
  folders, the online catalog, variable axes, OpenType feature switches,
  collections, interface languages, sounds, motion and scale settings, the
  tour, the trash, bulk actions and the tray.
- **Font Manager metadata, licence and character map search tools (Build
  16, from Font Manager):** `js/fontinfo.js` (`FontCraftFontInfo`):
  `LICENCES` (13 ordered entries `{ id, name, url, words }`),
  `UNKNOWN` (`Unknown License`), `FAMILY_KINDS` (`Any`, `No Fit`, `Text and
  Display`, `Script`, `Decorative`, `Pictorial`), `firstUrl(text)`,
  `licenceType(licence, copyright, url)` → null (all three empty) or
  `{ id, name, url }`, `embedding(fsType)` → `Installable embedding`,
  `Restricted license embedding`, `Preview & print embedding` or `Editable
  embedding`, with `; no subsetting` (preview and editable levels) and
  `; bitmap embedding only` when those bits are set (the least restrictive
  bit wins), and `familyKind(panose)` → the name of the first PANOSE byte.
  `js/sfnt.js` reads name IDs 0, 8, 10, 11, 12 and 14, and the OS/2 table:
  `fsType` (offset 8), `panose` (10 bytes at offset 32) and `vendorId`
  (`achVendID`, 4 characters at offset 58); `SfntFont` gains `copyright`,
  `description`, `vendor`, `vendorUrl`, `designerUrl`, `licenceUrl`, `fsType`,
  `panose` and `vendorId`. The Project table of `#properties-dialog` adds a
  **Licence type** row (after Licence); the Source font table lists Designer
  URL, Vendor, Licence type, Licence URL, Copyright and Description when
  present, Outlines, Embedding and `Family kind` (`Text and Display (PANOSE
  2 0 0 0 0 0 0 0 0 0)`, always when the font has PANOSE data), Glyphs, Units
  per em, File size and Tables. `js/cmfind.js` (`FontCraftCharmapFind`):
  `parse(raw)` → `{ text, kind: 'empty' | 'code' | 'character' | 'name' |
  'none', cp, name }`, `matches(cp, parsed, nameOf)`, `filter(cps, raw,
  nameOf)` → `{ parsed, cps }`, `status(raw, count, where)` →
  `Search "0410": 1 character.`, `Search "uni04" in Russian: 32 characters.`
  or `No character matches "zzz".`. The Character map has the **Find** field
  `#cm-search` in `.cm-controls` and the status line `#cm-status` under the
  grid; Enter copies and picks the first match; search applies on top of the
  language list and `#cm-count` keeps the language counts (the grid uses the
  found list; the count keeps the language pool). Not from Font Manager:
  installing, activating or removing fonts, watched folders, the Google Fonts
  catalog, collections, sources, substitutions, desktop settings, the
  orthography data files and the Unicode name table.
- **Start screen (Build 7):** opens on the first visit (no saved project in
  this browser) and from File › Start screen…. Cards for a **blank font** and
  the starter sets **Caps first** (A–Z + space), **Lowercase** (a–z + space)
  and **Numbers** (0–9, + - = . , : / + space), plus **Open a project or
  font file…**, **Import from Craft Fonts…**, **Browse the font library…**
  and a short first-steps list. A
  starter set makes a project with only those glyphs (plus `.notdef`);
  `+ Character` adds more. Replacing a changed project asks first.

## 5. Tools

Built in Builds 2–10 (marked ✓); the rest come in later builds.

1. ✓ **Select / move:** click a point and drag it; Delete removes it.
2. ✓ **Pen:** click adds an on-curve point; drag pulls an off-curve handle
   after that point; click the first point (or Enter) closes the contour;
   Esc drops the shape being drawn.
3. ✓ **Shape:** rectangle and ellipse, dragged on the canvas.
4. ✓ **Eraser:** click a point to remove it, or click inside a shape to
   remove the whole contour.
5. ✓ **Import fonts (Build 3; `.woff`/`.woff2` in Build 8):** `.ttf` and
   `.otf` (TrueType `glyf` and CFF), plus `.woff` and `.woff2` web fonts
   (unpacked to plain tables first: zlib for WOFF, the vendored Brotli
   decoder for WOFF2; a WOFF2 that uses the WOFF2 transforms for `glyf`,
   `loca`, `hmtx` or another table is refused with a clear note).
   Everything opens in vector mode: TrueType nodes stay exact; CFF cubics
   become quadratic vector nodes within 0.25 font unit. Imported glyphs use
   the same tools as drawn glyphs, layer by layer on the source font.
6. ✓ **Reverse outline (Build 3):** reverse the picked contour, or the only
   contour; TTF export also fixes a lone counter-clockwise outline.
7. ✓ **Remove overlap (Build 3):** the plugin polygon clipper (PluginsCraft
   `include/craft-polyclip.js`, polygon-clipping 0.15.7, MIT, vendored in
   `js/vendor/`) unions overlapping shapes and cuts holes; curves flatten only
   for the clip at 0.15 unit and the result is vector nodes again.
8. ✓ **Import a picture and Image Trace (Build 5, from VectorCraft):** load
   a PNG/JPG/WebP/GIF/SVG/BMP drawing as a dimmed guide behind the picked
   character (fitted from the baseline to the cap height across the advance
   width; a guide only, session only). Image Trace turns the black and white
   shape into vector outlines: six presets with VectorCraft's values
   (Default, Black and White Logo, Sketched Art, Silhouettes, Line Art,
   Technical Drawing), Threshold 0–255, Paths 0–100, Corners 0–100, Noise
   1–100 px, Snap curves to lines, live preview and counts. Trace replaces the
   character's outlines as one undo step; outer shapes clockwise, holes
   counter-clockwise. White is left out: a glyph is one colour, so colour and
   grayscale trace are not offered.
9. ✓ **Curve and point tools (Build 5, from VectorCraft):** Curve (`C`) places
   smooth points through clicks; Add point (`+`) splits a line or curve
   without a shape change; Delete point (`−`) removes a point (a corner takes
   its handles); Convert (`Shift+C`) switches an on-curve point between corner
   and smooth (mirrored handles); handle lines are drawn. **Simplify** removes
   extra points without adding nodes; **Flip H / Flip V** and **Rotate 90°**
   move the outline; outer contours stay clockwise.
10. ✓ **Pathfinder booleans (Build 5):** Subtract, Intersect, Exclude and
    Remove overlap (Unite) with the plugin polygon clipper; curves flatten
    only for the clip at 0.15 unit. Subtract cuts the picked contour, or the
    last one, out of the others.
11. ✓ **Glyph copy (Build 5, from ABDCraft):** Character, Code Point, HTML
    Entity (ABDCraft's named references, else `&#x…;`), Glyph Name. ABDCraft's
    named HTML entities are taken as a list.
12. **Metrics:** advance width, family, designer and licence edit now; sliders
    that move the metric lines for the whole font come later.
13. ✓ **Spacing and kerning (Build 6):** a strip of glyphs to set advances
    by eye and pairs by dragging the gap between two glyphs; a pair list
    with value fields, remove and add. Pairs are saved in the project
    (`kerning`) and written to the font as a `kern` table.
14. ✓ **Undo / redo:** one step per action (120 steps). Export never touches
    the project.
15. ✓ **Zoom and pan (Build 4):** 25%–800% in 25% steps from the bottom bar,
    the View menu or `Ctrl+=` / `Ctrl+−`; `F` / `Ctrl+0`, the percent readout
    or Fit returns to 100%; `Ctrl+wheel` zooms at the pointer; wheel and
    `Shift+wheel` pan; `Space`+drag or middle drag pans. Zoom is saved with
    the UI marks; pan resets on a new character.
16. ✓ **Keyboard shortcuts (Build 4):** Help › Keyboard shortcuts (`?`) lists
    every key.
17. ✓ **Start screen and starter sets (Build 7):** blank font, or a starter
    set of characters (Caps first, Lowercase, Numbers) to begin with.
18. ✓ **Send to Craft Fonts (Build 7):** the Craft Fonts store path for this
    system with a copy button, the font files as downloads, and a ZIP package
    (TTF, WOFF2, `fonts.css`, `README.txt`) for `xoxide101/craft-fonts`.
19. ✓ **OpenType `GPOS` kerning (Build 8):** an OpenType `kern` feature
    (PairPos, XAdvance; pair classes via format 2 when smaller, else format
    1) next to the legacy `kern` table.
20. ✓ **Auto-spacing help (Build 8):** side-bearing presets (tight, normal,
    loose), an equal-spacing pass, and "copy advance from the source font".
21. ✓ **Import `.woff` and `.woff2` (Build 8):** WOFF 1.0 and plain-table
    WOFF2 open like `.ttf`; transformed WOFF2 files are refused with a
    message that names the table.
22. ✓ **Font and emoji library (Build 9, from RipperHybrid FontCraft):**
    tabs Fonts and Emojis with preview cards from FontLib; Import opens a
    font in vector mode; an emoji pack downloads as a file. Pick a file on
    the computer as the offline way in.
23. ✓ **Library sources and downloads (Build 9):** Auto source (FontLib,
    then mirrors in priority order) or a custom JSON URL, saved in this
    browser; streamed progress on the card, Cancel, closing the dialog to
    stop, a 25 s stall timer, a 15 s connect limit, size and SHA-256 checks.
24. ✓ **Transform (Build 10, from FontForge):** scale, rotate, skew and move
    the outlines of the picked glyph or of all outlined glyphs in the
    project, around the baseline origin or the glyph centre; whole units;
    a mirror keeps the winding; the advance width scales with the X scale
    when asked; a result past ±16384 units is refused.
25. ✓ **Outline checks and fixes (Build 10, from FontForge):** Add extrema,
    Cleanup glyph, Correct direction, and Validate font with a problem list,
    per-glyph Fix and Fix all (direction, curve extremes, zero-length
    pieces; crossing outlines are named for a hand fix).
26. ✓ **Snap, Handle and Outlines (Build 11, from Shift):** snapping to the
    metric lines and other on-curve points with guides and a halo; the Handle
    block for the angle and length of a picked control point; the Outlines
    block with direction and per-outline Reverse; Copy / Paste outline
    between glyphs.
27. ✓ **Languages and Appearance (Build 11, from Shift):** 22 languages with
    required characters, missing chips and Generate (empty glyphs, one undo
    step); eight colour themes (System, Light, Dark, Solarized Light,
    Dracula, Nord, Gruvbox, One Dark) for the app and the canvas.
28. ✓ **Command palette, specimen sheet, character map and theme extras
    (Build 12, from ZFontManager):** `Ctrl+K` palette over every command and
    theme with disabled commands skipped; a specimen sheet PNG (`Export
    specimen…`); a character map drawn in the font with click-to-copy and a
    size slider; an accent colour and interface font on top of the theme.
29. ✓ **Font categories, Font properties dialog and character map language
    filter (Build 13, from Font Manager):** the inspector shows Weight,
    Width, Slant and Spacing with a note; View › Font properties… shows the
    project, the categories and the source font metadata; the character map
    filters by the 22 languages of FontCraft and counts the characters the
    font has and misses.
30. ✓ **Preview presets, Scripts coverage and glyph details (Build 14, from
    Typestash):** preset buttons and a Script list in Preview with a note of
    how much of the sample the font has; twelve scripts with counts, bars
    and Complete / Partial / None in the Languages dialog; a click in the
    character map copies the character and shows its glyph details.
31. ✓ **Project backups, preflight checks and copying characters from the
    source (Build 15, from FontWizard):** File › Backups… keeps up to three
    copies of the project in this browser, restores one as a single undo
    step and deletes one; the Checks section of Font properties lists six
    checks with ok / note / warn states and a summary; the Source font
    block copies the source glyphs into the project (all or the Latin range
    U+0020–U+2E7F, with a replace option) in one undo step.
32. ✓ **Licence type, extra source font facts and character map search
    (Build 16, from Font Manager):** Font properties names the licence type
    of the project and the source font; the Source font table lists Designer
    URL, Vendor, Licence URL, Copyright, Description, Embedding (OS/2
    `fsType`) and Family kind (PANOSE) from the font file; the Character map
    has a Find field for a character, a code point in decimal or hex, or a
    glyph name, with a status line and Enter to copy and pick the first
    match.
33. ✓ **Organize, compare fonts and copy names (Build 17, from ZFontManager):**
    tags, a favorite star and notes on each family in this browser, with
    search, tag and favorites filters and Export / Import data; a compare
    view of two to four fonts (this project, its source font, backups) with
    one sample text, a size slider and a coverage note per lane; Copy
    buttons for the Family and PostScript names in Font properties.
34. ✓ **Font collections, category and GSUB features (Build 18, from tuna-fonts):**
    `.ttc` / `.otc` collections open a face list to import one face (Import
    face, double-click, Cancel; broken faces disabled, clear messages for bad
    files); Font properties names the source font's category (`Serif · Old
    style`) and its OpenType features from GSUB (`Small caps (smcp), …`);
    dropping a font or a project on the window opens it.
35. ✓ **Pairing, compare views, metrics and four more themes (Build 19, from Typestash):**
    View › Pair fonts… sets a heading font with a body font from the compare
    lanes, with heading and body text, sizes, Suggest for a contrasting
    category and Swap roles; the compare dialog has Side by side, Rows and
    Overlay views and metric bars (x-height, cap height, ascender, descender,
    average width as fractions of the em); Appearance lists 12 themes with
    GitHub Light, Tokyo Night, Catppuccin Mocha and Rosé Pine Dawn.
36. ✓ **App font, weights and text styles (Build 20, from mtpFontManager):**
    View › App font… sets the font for the whole app, a font for each of the
    nine weights (Ultra Light to Black; no font falls back to the app font),
    a weight for each of the eleven text styles (Headline Semibold and the
    rest Regular at start), and shows every style at its size for the twelve
    Dynamic Type content sizes (Extra Small to Accessibility Extra Extra
    Extra Large).
37. ✓ **yunatype QuickLook (Build 21, from yunatype):** View › QuickLook…
    shows one font large, with sample text and presets, a size slider, the
    weights of its family, the character set with codes and its details;
    ↑↓ moves through the fonts (this project, its source font and
    backups) and ←→ through the weights.

38. ✓ **UFO packages (Build 22, from FontForge):** ribbon **UFO** and
    File › Export UFO (.zip) write a UFO 3 package (`<family>.ufo.zip`):
    `metainfo.plist`, `fontinfo.plist`, `layercontents.plist`, `lib.plist`,
    `glyphs/contents.plist`, one `glyphs/<name>.glif` per glyph and
    `kerning.plist`, all under `<family>.ufo/` in a stored zip; for a
    source-backed project the package gets the source font's glyphs too (the
    project glyphs and the source glyphs the project does not change, up to
    4,096). File ›
    Open… reads a UFO zip (stored or deflate, UFO 1 to 3, root or `.ufo/`
    folder) as the project: code points, outlines (cubic `curve` segments
    become two quadratic segments) and kerning; glyphs without a Unicode
    value and components are skipped and counted.

39. ✓ **Direct editing, grid, hi-res canvas and built-in fonts (Build 23):** in
    Select, a click picks a point or a shape (its inside or the diamond anchor
    at the centre of its bounding box); a picked shape shows an accent wash,
    a dashed outline and a `picked` Outlines row, and dragging its anchor or
    inside moves every point of it in one undo step. A smooth on-curve point
    takes both handles with it when dragged; a handle of a smooth point turns
    its opposite handle around the anchor and keeps that handle's length;
    corners move alone. View › Grid reference (`G`) shows a faint font-unit
    grid behind the outlines: `View.gridStep` gives 16 to 32 rows in the em
    (50 units for 1000 upm, 128 for 2048) and a strong line every 4 steps;
    the setting is saved (`grid`). The canvas backing store is CSS size ×
    devicePixelRatio (up to 3×), 1 px lines snap to whole device pixels and
    the canvas redraws on a pixel density or frame size change. File ›
    Default fonts… lists the built-in Hack styles (Regular, Bold, Italic,
    Bold Italic; TrueType, 2048 upm; MIT; `source-foundry/Hack` at `a737c12`;
    bytes in `js/builtin/`, loaded on demand, no network link): **Load**
    imports one as an editable project, **Reference** draws a faint ghost of
    the picked character behind the canvas (saved as `ref`), and **Try**
    opens QuickLook on the font; QuickLook lists the built-in fonts too.

40. ✓ **The whole Unicode range and Image to font (Build 24):** fonts are
    Unicode: any code point from U+0000 to U+10FFFF works, in every plane.
    `js/unicode.js` reads a character, `U+2701`, `0x2701`, `2701`, `uni2701`,
    `u1F600`, `#9985`, `&#x2701;`, and lists and ranges (`U+2701–U+2703`,
    `U+2700-U+27BF`, `U+2700..U+27BF`, a range up to 20,000 code points);
    `BLOCKS` lists 19 symbol blocks (Arrows to Legacy computing, Dingbats,
    Emoticons, Private use and more) as chips. Edit › Add characters… (and
    **+ Character**) adds the new code points as empty glyphs in one undo
    step, up to 4,096 glyphs (`Model.LIMITS.glyphs`), and reports what it
    could not read, what is already in the font and the free slots. Glyph
    names are `uniXXXX` in the BMP and `uXXXXX` above it (`u1F600`); an old
    `uni1F600` project loads as `u1F600`. TrueType writes a format 12 `cmap`
    when a code point is above U+FFFF; UFO writes `<unicode hex="1F600"/>`
    and `u1F600.glif`. File › Image to font… (`js/imgfont.js`,
    `#imgfont-dialog`) turns pictures into glyph outlines through
    `Trace.trace` with the Image Trace placement and preset: one picture for
    each character (the character from the file name — a single character,
    `2701.png`, `U+2701.png`, `0x2701.png`, `uni2701.png`, `u1F600.png` — or
    typed in the row) or one sheet cut into rows × columns cells (1 to 64
    each) from a first character, row by row, over the surrogate gap. The
    plan states each picture (new, empty glyph filled, replaced when Replace
    is on, kept, same character twice, no character, font full); Convert
    traces every writable picture, writes the glyphs in one undo step, picks
    the first and flashes what was made and left out.
    Build 25: the same dialog opens from an **Image to font…** button in the
    Characters ribbon group (next to Import picture…), from the start screen's
    button row, and from File › Image to font…; the Picture and Image Trace
    panel names it.

41. ✓ **Clearer chrome (Build 26):** the character list headings show the labels as written — `A–Z`, `a–z`, `0–9`, `Punctuation`, `More in this font (N)` — with no uppercase transform, so the lowercase group no longer reads `A–Z`. The top-right badge shows the build number (`FontCraft v1 · Build 26`) like the bottom bar and the About dialog, not the revision. The top-right pill reads **Works offline** (it means the app needs no internet link) and uses muted text on the panel color with a thin border, not the accent pink.

42. ✓ **Windows 11 look, window controls and center stroke line (Build 27):** the top bar is a title bar (mark, `FontCraft — <project>`, **Search commands** button, pill, `FontCraft v1 · Build 27`, − □ ×) and the light and dark themes use Windows 11 colours, the Segoe UI font stack first, 4–8 px corners and soft accent toggles. Minimize shows a desktop with a taskbar (FontCraft button, clock); Close shows the desktop icon; Maximize or a title-bar double-click goes full screen and back (Fullscreen API). The ribbon collapses with `#ribbon-collapse` or `Ctrl+F1` (View › Ribbon, saved `ribbon`), and the bottom bar has a zoom slider from 25% to 800%. **Center stroke line** (`js/stroke.js`, `FontCraftStroke`): every glyph with outlines shows a smooth line through the middle of each stroke, in the accent colour with a paper halo and the `Center stroke` label; on by default (`stroke`), toggled by the ribbon **Center stroke** button, View › Center stroke line or `S`, with a flash giving the line count and total length in font units. The filled outlines are rasterized into a grid with the nonzero rule, thinned (Zhang-Suen), corner spurs shorter than 1.15 × the local half stroke width are pruned, chains are traced, open ends are extended to the fill edge, and each line is simplified, smoothed (Chaikin ×2) and rounded to whole font units, longest first; a dot is a one-point path drawn as a dot (a filled shape with no stroke to follow, such as a solid disc, gives one dot and the flash reads `1 dot at the center of the filled shape.`). A loop's length counts its closing edge once. A glyph with no outlines shows nothing. Lines are cached per glyph until the outlines change and hidden while a glyph-changing drag runs. No monoline (stroke-outline) conversion is added: the line is a view of the outlines.

43. ✓ **Center stroke follows the pen (Build 28):** the center stroke line of a character is drawn in the order and direction a person writes it (`js/stroke.js`, `FontCraftStroke`; the rest of the Build 27 view stays: accent line with a paper halo, label `Center stroke · writing order`, on by default as `stroke`, toggled by ribbon **Center stroke**, View › Center stroke line or `S`). The filled outlines are flattened, rasterized with the nonzero rule, thinned (Zhang-Suen) and pruned as in Build 27, and the skeleton is then read as a graph: (1) **junctions as one node** — two junction clusters joined by a chain shorter than 4.5 × the smaller local half stroke width are merged (the crossing of x and X, the waist of B, the crossing of & and $, the corner of k), so the pen goes straight through them; (2) **straight through at a junction** — the arms at a junction are joined greedily, most opposite first, when the angle between the arriving directions (read 10 cells along each chain, away from the junction blob) is at least 66°; unpaired arms end the stroke at the junction, and a ring's two arms that arrive in the same direction stay open at the stem (the bowl of b, d, p, q); (3) **corners** — a corner is a place where the direction turns by at least 74° between the straight parts before and after it and makes its turn inside a window of 0.9 half stroke widths, or a pointed turn of 126° or more; corners inside a part of the glyph with no junction all stay in one stroke (L, V, W, M, N, Z, 2, 5, 7, 1), square corners in a part with junctions end the stroke (E, F, P, B, R, D, 5) while a pointed corner stays in one stroke (the apex of A, the top of 4); a closed ring with exactly two square corners is cut there (the bowl and stem of D), any other ring stays one closed loop (O, o, 0, 8); (4) **direction** — an open stroke with a joined corner starts at its left end (the higher end on a tie), a smooth stroke starts at its top end (the left end on a level tie); characters 5, J and j start at their top end (passed as `{ char }`); closed loops run counter-clockwise from the top-most point; (5) **writing order** — strokes are sorted with dots last, then top to bottom (4 cells of tolerance), then left to right, stems (a stroke that begins straight down) before bars on a tie, then longer first; a stroke that would come back to the same junction through a joined corner is split at the sharpest joined corner (the stem and the diagonal plus bar of 4); (6) **shape** — raw pen ends are extended to the fill edge, each stroke is simplified (RDP), smoothed (Chaikin ×2), simplified and rounded to whole font units as in Build 27. A tiny chain of four cells or fewer (or shorter than 1.6 cells) is a dot: a one-point path drawn as a dot (the dot of i, j, ! and ?). The canvas draws a numbered disc (accent, paper ring, radius 5.6 px, 9 px bold number) at the start of every stroke with two or more points; dots get no number. The flash reads `N stroke(s)[ and D dot(s)] · L units through the middle, in writing order. Numbered dots mark where each stroke starts.` `Stroke.stats` reports `strokes` (paths with two or more points) and `dots`. On Hack Regular: A 2, B 3, D 2, E 4, F 3, H 3, K 2, O 1 closed, P 2, R 3, T 2, X 2, x 2, 4 2, 8 1 closed, 0 2 (loop and slash), i 2 (stem and dot), with the stem first in E, F, B, R and left-to-right bars. No monoline conversion; the line is still only a guide.
44. ✓ **Center stroke lines trimmed at the points where they meet (Build 29):** the center stroke line is made of lines and curves that stop where they meet another line (`js/stroke.js`, `FontCraftStroke`; the Build 28 view, numbered start discs, label `Center stroke · writing order` and flash text stay). (1) **Crossings merge only when lines cross** — junctions joined by a chain shorter than `BRIDGE` (4.5) × the smaller local half stroke width become one node only when every arm at the merged node pairs straight through at `CROSS_PAIR` (2.6 rad, about 149°): x, X, &, $ and the waist of 8. When a bridge is part of one line (the stem of a between its two junctions, the arm of K, the leg junction of k) an arm is left without a straight partner, the junctions stay apart, and the bridge is an ordinary chain. (2) **Trim** — at every junction the arms pair greedily, most opposite first, at `MIN_PAIR` (1.15 rad) with the arm direction read `ARM_CELLS` = 18 cells along the chain: a line runs straight through the junction and ends where it meets the next line (the crossbar of H ends on the two stems; the crossbar of A ends on the two diagonals; the stem of a runs through both junctions; the bowl of a starts and ends on the stem at the two points where the circle meets the line; the arm of K ends on the stem and the leg of K starts on the arm; in y the short left arm ends on the right arm, which runs on into the tail). (3) **Corners** — corners in a part with no junction join (L, V, W, M, N, Z, 2, 5, 7, 1); in a part with junctions a pointed corner joins only below `CROSS_TURN` (2.25 rad, about 129°; the flag of 1, the corner of the diagonal and bar in 4), and a sharper point where two lines meet trims both lines there (the apex of A: left diagonal from the left foot to the apex, right diagonal from the apex to the right foot, crossbar left to right = three strokes); square corners end a stroke (E, F, P, B, R); a ring with two square corners is cut (D). (4) **Direction** — a stroke with a joined corner, or a straight stroke trimmed at a corner node (the diagonals of A), starts at its left end (higher on a tie); a smooth stroke starts at its top end (left on a level tie); 5, J, j start high; closed loops run counter-clockwise from the top. (5) **Hack results** — A 3, a 2, K 3, k 3, y 2, 8 one closed stroke, X 2, x 2, 4 2, B 3, 1 2, 5 1, e 2; tests 365 (`stroke` 17).

45. ✓ **Two center lines: true shape and follow for calligraphy (Build 30):** the center line of a character comes in two kinds, picked in the Draw group of the ribbon (`#stroke-line` select: `True shape`, `Follow line`), in View › `Line: true shape` / `Line: follow (calligraphy)` (ticks), or in the command palette (`line-shape`, `line-follow`); `S` and the ribbon **Center stroke** button still show and hide the line, and picking a kind turns the line on. **True shape** is the Build 29 line unchanged (lines and curves stop where they meet, square corners end a stroke, numbered start discs, label `Center stroke · writing order`). **Follow line** is the pen path to follow with a brush or nib for calligraphy and other styles (`Stroke.skeleton(contours, { char, line: 'follow' })`, `js/stroke.js`): (1) **a corner turns and the pen stays down** — in a part with junctions a corner joins from `FOLLOW_TURN` (1.65 rad, about 95°) and below `CROSS_TURN`, and a stroke may close a loop back at the junction where it ends, so e is one stroke from the left end of the bar round the loop to the tail (the true shape line has two); (2) **a cusp is written out and back** — at a junction with three arms, a dead-end arm shorter than `CUSP_CELLS` (40) cells that leaves opposite (`CUSP_TURN` 2.09 rad) to both other arms, which leave together (`CUSP_OPEN` 1.75 rad), is a cusp (the middle of 3); the stroke is merged with the stroke at the junction, runs out along the cusp to its tip (carried out to the fill edge like a free end) and back on the same line, and the turn is put back at the edge after smoothing, so 3 is one stroke from the top left round the top arc, out to the middle tip and back, then round the bottom arc to the bottom left (the true shape line has two); (3) **a stroke that grows out of another stroke starts at the junction end** — a smooth open stroke with one end at a junction and one free end starts at the junction end unless its free end is the top end (in the upper half of the stroke above the junction end), so the shoulder of r starts at the stem and runs right (the true shape line starts it at its top end), while the stem of T, the arms of K and y, the arches of h, n, m, the top of 6 and the hooks of 9, Q and & keep their starts; (4) **everything else is the true shape line** — on Hack Regular the follow line differs on e (2 → 1 stroke), 3 (2 → 1 stroke) and r (arch direction) only, and the true shape line is identical to Build 29 on all 72 checked glyphs. The follow line has the same numbered start discs and writing order; the label reads `Follow line · writing order`, the flash names the line (`Follow line on: 1 stroke · 3,576 units in writing order: the pen path to follow with a brush or nib. Numbered dots mark where each stroke starts.`, `Follow line off.`), and a dot or an empty character gets the same text as the true shape line with `Follow line` in place of `Center stroke line`. The kind of line is saved as `line` (`'shape'` or `'follow'`, default `'shape'`) in `fontcraft.ui.v1` and the line cache is keyed by the kind too; `js/stroke.js` is `?v=31` and `js/app.js` is `?v=32`. A brush or nib that draws a stroke of its own (flare) is not part of this build.

46. ✓ **Art layer of a letter and the Layers panel (Build 31):** all the line work is something that can be turned on, used and applied to a layer of a letter, separate from the original character in every way. Each glyph may carry `art = { name, visible, line, strokes }` (`js/model.js`, `cleanArt`; strokes are `{ closed, points: [{ x, y }] }`, at most 128 strokes × 2048 points; absent when a letter has no art layer). The **Layers** panel is the first block of the Inspector: **Outlines** (the character, with an eye that hides outlines, points, handles, anchors, picked shape and reference ghost so the art layer shows alone) and **Art** (the art layer, with its own eye), plus **Apply line**, **Refresh** and **Remove**, a line that names the layer (`Art · Follow line · 2 strokes`, ` · hidden` when hidden) and a hint. **Apply line** (Layers or the ribbon button) copies the live center line (`state.strokeLine`) into the art layer as a fixed copy, one Undo step, and turns the line on; it never changes the outlines. Until then the center line is live from the outlines. Once a letter has an art layer, the layer is the line: it is drawn from its own copy when `state.showStroke` and `art.visible` (it stays still while a drag changes the outlines), the live line is not drawn over it, and the canvas label reads `Art layer · writing order`. **Refresh** copies the center line into the layer again (for example after the outlines change) and records the selected kind of line; **Remove** deletes the layer and the live line returns; the eyes toggle `art.visible` (saved with the project, undoable) and `state.showOutlines` (view only, session). `S` / Center stroke shows and hides the layer when the letter has one; picking a kind of line with the select only selects it (`… selected. Use Refresh in Layers to copy it into the art layer.`). View › **Apply line to art layer** (`art-apply`), **Refresh art layer from outlines** (`art-refresh`), **Remove art layer** (`art-remove`), **Show outlines** (`outlines`) and the command palette run the same commands. The art layer is saved with the project and ignored by every export (TTF, WOFF, WOFF2, UFO, Send read only `contours`), so styles (brush, flare and others) can draw into it later without touching the character.

47. ✓ **Brush ribbon for the art layer (Build 32):** the first art style draws the Follow line of the letter as a brush ribbon into the art layer (`js/brush.js`, `FontCraftBrush.ribbon(paths, { nib, width, thin })`). The ribbon is a broad nib with pressure: at each point the width is `width × (thin + (1 − thin) × edge)` with `edge = |cross(tangent, nib edge)| × (0.35 + 0.65 × down)`, so strokes are thick on downstrokes, thin on upstrokes and thinnest where the path runs along the nib edge (nib angle `0` to `180°`); open strokes taper at both ends; a closed stroke becomes a ring (outer edge and a hole with opposite winding); a dot (a filled shape with no stroke) becomes a round dab. The Layers panel has three **Brush** sliders (`Nib angle`, `Width`, `Thin`) and **Brush to art layer** (also the ribbon **Brush** button and View › `Brush to art layer` / `art-brush`): it takes the Follow line (`strokeFor(glyph, 'follow')`), writes filled ribbon paths (`closed: true`, `fill: true`) into `glyph.art` as `{ name: 'Art', visible: true, line: 'follow', style: 'brush', brush: { nib, width, thin }, strokes }` in one Undo step, and never changes the outlines. The canvas fills filled paths in the accent colour (nonzero, margin with a paper keyline) and labels a brush layer `Art layer · brush`; the panel reads `Art · Brush · N ribbons`. **Refresh** redraws the ribbon from the outlines with the stored brush; **Brush** redraws it with the slider values; **Remove** deletes it. The art layer with `fill`, `style` and `brush` is saved with the project (`Model.cleanArt` / `cleanBrush`) and ignored by every export. Slider values are saved as `brush: { nib, width, thin }` (thin in percent) in `fontcraft.ui.v1`.

48. ✓ **Flare and curl ends for the brush ribbon (Build 33):** the brush has two more
    settings: **Flare** (0 to 100 %, default 0) and **Curl** (0 to 100 %, default 0), the
    last two sliders in the Layers **Brush** block. They shape the open ends of a
    stroke only: at each end the ribbon runs on into a swash that turns toward the
    nib edge direction that agrees with the end of the stroke. Flare makes the tail
    swell and taper to a sharp point; Curl lengthens it and winds it round into a
    shrinking spiral (up to about 340° at 100 %), kept inside the turn by clamping
    the width to the turning radius. With a swash the stroke meets the tail at a
    join width that narrows as Curl grows (88 % of the stroke width with no curl,
    28 % at full curl). Closed strokes and dots have no ends, so Flare and Curl do
    not change them. Both values are whole percents; they are saved in
    `glyph.art.brush` (`{ nib, width, thin, flare, curl }`) with the project and as
    `brush` in `fontcraft.ui.v1`. **Brush to art layer** draws with the sliders;
    **Refresh** redraws with the brush saved in the art layer. The outlines are
    never changed and font export ignores the layer.

49. ✓ **Card behind the letter for the art layer (Build 34):** the second art style
    puts a card behind the letter, built from the bounds of the outlines
    (`js/card.js`, `FontCraftCard.card(box, { pad, radius, border, pattern })`).
    The inner rectangle is the bounds plus **Pad** (0 to 300 units, default
    80); a frame of **Border** width (0 to 80 units, default 24) sits outside
    it, and the corners are rounded by **Corner** (0 to 240 units, default
    60). Inside the frame is a **Pattern** — `Stripes` (horizontal bars cut to
    the rounded frame), `Dots` (a round dot grid), `Checks` (a gingham board)
    or `None` — with the cell size scaled to the card, so at most about 96
    pattern shapes. The frame is one ring path (outer loop and a hole of
    opposite winding); every shape is a closed filled path. The Layers panel
    has a **Card** block (Pad, Corner, Border sliders, a Pattern list and
    **Card to art layer**, also the ribbon **Card** button and View › `Card to
    art layer` / `art-card`): it writes `glyph.art` as `{ name: 'Art',
    visible: true, line: 'shape', style: 'card', card: { pad, radius, border,
    pattern }, strokes }` in one Undo step and never changes the outlines. The
    canvas draws the card behind the letter (the outlines are drawn on top)
    with the label `Art layer · card`; the panel reads `Art · Card · N
    shapes`. **Refresh** redraws the card around the outlines with the stored
    settings; **Remove** deletes it. With `border: 0` and `pattern: 'none'`
    the card has no shape (`The card made no shape: set a Border or a
    pattern.`). The card is saved with the project and ignored by every
    export; the settings are saved as `card` in `fontcraft.ui.v1`.

50. ✓ **Icons on the buttons and a right-click point menu on the canvas (Build 35):**
    every command button of the studio shows a small 16 × 16 line icon in
    front of its label (`js/icons.js`, `FontCraftIcons`). The buttons in
    `index.html` carry a `data-ico="name"` attribute (86 buttons: ribbon,
    Layers, Glyph, Handle, Picture, Source and the dialog actions); on start
    `Icons.apply(document)` puts the SVG of each name in front of the label
    and the icon draws in the button text colour. The icons are plain path
    markup with no script and no text. On the canvas, the Select, Add point,
    Delete point, Convert and Erase tools show a ring on what the pointer
    rests on (a point, a handle, a shape anchor or an outline line, dashed
    for a line) and a hand cursor. A right-click on the canvas selects what
    was hit and opens the **point menu** (`js/pointmenu.js`,
    `FontCraftPointMenu.title` and `items`), a short list of the commands
    that fit it:
    - **Point** (on-curve): Convert to smooth / Convert to corner, Delete
      point (`Del`), Select the whole shape, Copy outline, Delete shape.
    - **Handle** (off-curve control point): Set angle and length… (shows the
      Inspector Handle fields and focuses Angle), Delete handle (`Del`),
      Select the whole shape, Copy outline, Delete shape.
    - **Shape anchor** (the diamond in the middle): Select shape, Reverse
      outline, Simplify outline, Remove overlap (off when the glyph has one
      shape), Copy outline, Paste outline (off with no copied outline),
      Delete shape.
    - **Outline line** (the pointer nearer to the line than to a point, by
      2 px, or the Add point tool): Add point here (the curve keeps its
      shape), Select shape, Copy outline, Delete shape.
    - **Inside of a shape** (Select tool): Select shape, Copy outline, Paste
      outline, Delete shape.
    - **Empty canvas**: Fit the glyph (`F`), Zoom in, Zoom out, Paste
      outline, Copy outline (off when the glyph has no outline).
    Each command is one Undo step and changes only what it names. Delete
    finds the node by its place in the normalized contour, so a contour with
    implied on-curve points is safe. Esc, a click outside the menu, a wheel
    turn or a mouse press closes the menu, as does a change of tool or
    character. The art layer is never touched. No new storage key and no
    change to the project format.

51. ✓ **Condensed icon ribbon, hover details and distort effects (Build 36):**
    the ribbon is one 35 px row of 28 px icon-only buttons (the `.ribbon`
    row): 34 buttons in six groups (History, Characters, Font,
    Draw, Element and Export), each a 16 × 16 line icon from `js/icons.js`
    (50 names after undo, redo and effect) with its label hidden by CSS and
    copied into `aria-label`. The row does not wrap or show a scrollbar;
    when it is wider than the window the wheel scrolls it sideways. Hover
    or focus a button to open the tip (`#ribbon-tip`): the group name in
    small capitals, the button name, its shortcut key as a badge (`Ctrl+Z`,
    `V`, `F`…) and a line that says what it does. Esc, a click or leaving
    the button closes the tip; while it shows, the button `title` moves to
    `data-tip-title` and `aria-describedby` points at the tip. The **Effects**
    button (`#effects-btn`, `data-ico="effect"`) sits in the Element group.
    The **Effects** dialog (`#effects-dialog`: Effect, Apply to, the fields
    of the effect, a status line, **Apply** and **Close**) runs six effects
    of GeoCraft (VectorCraft), in `js/effects.js` (`FontCraftEffects`):
    - **Pucker & Bloat**: Amount −200..200 %, default 40. Anchors move
      toward the centre and handles away when the amount is positive
      (bloat); negative is the other way (pucker).
    - **Roughen**: Size 0..200 units (20), Detail 1..100 points per 1,000
      units (20), Points Corner / Smooth. A fixed jitter, so the same values
      always give the same outline.
    - **Tweak**: Move H and Move V −300..300 units (40). Points about 60
      units apart move by up to those values, the same way each time.
    - **Twist**: Angle −360..360° (45). Points turn around the centre: the
      full angle near the centre, none on the outer circle.
    - **Zig Zag**: Size 0..200 units (30), Ridges per segment 1..20 (4),
      Points Corner / Smooth. Ridges sit evenly along each segment and push
      out along the normal, in and out.
    - **Warp**: Style (Arc, Arc Lower, Arc Upper, Arch, Bulge, Shell Lower,
      Shell Upper, Flag, Wave, Fish, Rise, Fisheye, Inflate, Squeeze,
      Twist), Bend −100..100 % (50), Distort H and Distort V −100..100 %
      (0), Bend across Horizontal / Vertical. Warp uses the VectorCraft
      WarpNet Bézier patch from the bounds of the outlines.
    Curved effects flatten the old curves, apply the effect, simplify the
    outline and fit curves back; the result is whole font units. The target
    is the picked glyph or every glyph that has an outline. If any result
    goes past ±16384 units or has more than 2048 points in one outline,
    nothing changes and the dialog says so; values that leave the outlines
    as they are also change nothing. One apply is one Undo step and the
    flash names the effect, the counts and the settings (`Applied Warp to
    1 glyph (512 points): Warp Arc, bend 50%, distort 0% H and 0% V,
    horizontal. Whole font units. Undo puts it back.`). Element › **Effects…**
    and one item for each effect (Pucker & Bloat…, Roughen…, Tweak…,
    Twist…, Zig Zag…, Warp…) open the dialog on that effect; the command
    palette reaches the same items for a glyph with an outline. The art
    layer is never touched. No new storage key and no change to the project
    format.

52. ✓ **Vegan Style built-in font, My fonts shelf and glyph-fit view (Build 37):**
    - Default fonts: `js/builtin.js` lists a fifth font, `vegan-style`
      (Vegan Style Personal Use Regular, Billy Argel Fonts, 196,432 bytes,
      284 glyphs, 1000 upm, TrueType; sha256 `2085c78f…`). The intact file
      is base64 in `js/builtin/vegan-style.js`; its terms are verbatim in
      `js/builtin/licenses/vegan-style-terms.txt`. Licence: free for
      personal use only; commercial use needs a licence from Billy Argel
      (billyargel.com). `sourceOf(entry)`, `licenceOf(entry)` and
      `sourceText(entry)` give each font its own source and licence line;
      the Fonts dialog shows it under every row.
    - Vegan Style in the editor: letters, digits and punctuation map to
      TrueType vector nodes (A: 2 shapes, 120 points, advance 1301, swash
      to x 1745); Load and Import flash `TrueType vector nodes stay exact.`
      The font's own digits U+0030..U+0039 all map to the same ornament
      glyph (gid 274..283, 127 shapes, 2,975 points each); FontCraft draws
      and exports them as the font has them. Validate flags the font's
      curves as `Missing points at curve extremes`; Fix can repair a
      project copy.
    - My fonts: the Fonts dialog (File › My fonts…) has a My fonts section
      and `Add font file…` takes `.ttf`, `.otf`, `.woff` and `.woff2` (up to
      32 MB; WOFF and WOFF2 unpack to plain sfnt). Each record keeps the
      whole sfnt bytes in the IndexedDB database `fontcraft.myfonts` (store
      `fonts`) of this browser only, so the outlines stay vector nodes, not
      a picture. A row shows family and style, size, format, glyph count,
      the file name and a live sample; Load, Reference, Try and Remove work
      on it. QuickLook lane kind `myfont` (`My font (this browser)`),
      reference id `myfont:<key>`.
    - Fit: the canvas view box (`fitBox`) grows to hold the picked glyph's
      outlines and advance when they reach past the font box, so at 100% a
      swash glyph is shown whole (Vegan Style A, W, 0); glyphs inside the
      font box leave the view unchanged. No new localStorage key and no
      change to the project format.

53. ✓ **Font previews, clean archives, SVG letters and art-layer colour (Build 38):**
    - Previews for every font FontCraft lists: File › Previews & archive…
      (`#previews-dialog`, command `previews`) picks the project, source
      font, a backup, a default font or a My font with `fontLanes(true)`;
      `laneBytes(lane)` gives the bytes, code points, metrics and upm.
    - Settings: sample text (≤ 80 chars), sizes 4–255 pt (17 standard
      sizes by default; up to 40; out-of-range values clamp; empty or bad
      lists give the defaults), DPI 72/96/150/300/600 or custom 36–1200,
      size sheet pages and character map pages (64 per page, at most 8
      pages / 512 characters). The page is US Letter (612 × 792 pt);
      pixels = points × dpi / 72.
    - Resolution proof: the sample text drawn at 4–255 px/em as real
      pixels. Fit enlarges small proofs (up to 12×, pixels shown) and fits
      large ones; view scale Fit / 1× / 2× / 4× / 8×; a note gives the
      proof pixels and the scale.
    - Exports: PNG pages (ZIP of `<slug>-preview-NN.png`), a PDF preview
      (`<slug>-preview.pdf`: multi-page PDF 1.4, each page a JPEG at
      pixels × 72 / dpi, so 300 DPI is a 612 × 792 pt Letter page), and a
      clean archive ZIP `<slug>-archive.zip` with `<slug>/` and options:
      TTF/OTF, WOFF, WOFF2, PNG pages, PDF preview, README.txt + fonts.css
      + LICENCE.txt (the default font's own source and licence line, or
      the project/My font note). Left-out items are named in the status
      line. Nothing changes in the project or the font.
    - Image to font: Resolution (%) 1–255 (`#imgfont-res`; 100 = own
      pixels, small pictures enlarge up to 255 % before tracing, long side
      capped at 2048 px, values under 5 still work; `Sheets.workSize`);
      trace preset Ornate Initials (threshold 150, paths 88, corners 35,
      noise 2, no snap); Save an SVG file for each letter (`#imgfont-svg`)
      in a ZIP (`<slug>-letters-svg.zip`) with a chosen SVG letter colour.
    - SVG: File › Export letter as SVG… (command `export-svg`) saves the
      picked letter as `A.svg` / `U+XXXX.svg`: vector M/L/Q/Z outlines in
      `#111111`, optional paper rect, the art layer (fills and strokes) in
      its colour or `#2f6fed`, viewBox with 40 units padding. TrueType
      quadratic curves stay Q; y is flipped.
    - Art layer colour: `glyph.art.color` (`#rrggbb`, optional; `cleanArt`
      keeps it, bad values drop). The Layers panel shows Art colour and
      Theme colour when the letter has an art layer; the canvas draws the
      art layer in its colour, else the theme accent. One Undo step per
      change. The outlines and font export never read the colour.
    - The art layer is never exported into the font. No new storage key
      and no change to the project format: old projects load unchanged,
      and a project with art colours opens in older builds without the
      colour.

54. ✓ **Phrase preview dialog (Build 39):**
    - File › Phrase preview… (`#phrase-dialog`, command `phrase`) types a
      phrase or up to a few lines (≤ 200 characters; default `The quick brown
      fox jumps over the lazy dog.`; one space between words; each line
      trimmed; no empty lines at the ends; no two empty lines in a row) and
      shows it in one font at many sizes.
    - Font picker: every lane FontCraft lists (`fontLanes(true)`): this
      project, its source font, backups, the default fonts and My fonts, read
      with `laneBytes`. Each open loads the lane as a new `FontFace`; the old
      face is deleted. The project lane carries the project's own kerning
      pairs (the built TTF has the `kern` and `GPOS` tables).
    - Sizes: 4–255 pt, comma or space between, whole points, sorted, no
      repeats, at most 12 rows (`12, 18, 24, 36, 48, 72, 96, 120` at start);
      out-of-range values clamp; an empty or bad list gives the defaults.
      One point shows as one CSS pixel, as in the Tester and the Waterfall.
    - Kerning: on (default) or off. On sets `font-kerning: normal`; off sets
      `font-kerning: none`. The font's kerning pairs in the loaded font do the
      work: Kerning off removes the kerning from the width; a font with no
      pairs shows no change.
    - Spacing: Letter spacing −100 to 300 and Word spacing −50 to 200 (in
      1/1000 em, shown as CSS pixels = value × size / 1000); Line spacing
      0.8 to 2.5 in steps of 0.05 (default 1.25; line height = size × value);
      Align left, center or right; Wrap long lines to the width of the
      preview (off: `white-space: pre`, long lines scroll sideways). **Reset
      spacing** returns kerning on, letter spacing 0, word spacing 0, line
      spacing 1.25, Align left and Wrap on; the phrase and the sizes stay.
    - Values clamp on change and write back to the fields. The dialog keeps
      its values in the page until reload. No new storage key and no project
      format change: the preview never changes the font or the project.
    - Not in this build: guides, export of the phrase preview, saved presets
      and the art layer (the art layer is never part of the font).

55. ✓ **Previews for speciality fonts and fonts with few characters (Build 40):**
    - The Phrase preview and Previews & archive draw a text with the loaded
      font only; neither uses a fallback font.
    - Phrase preview: the characters the font can draw are text in the
      loaded face; each other visible character is a dashed box `.ph-miss`
      with the tooltip `Not in this font: x (U+XXXX)`. A glyph that the
      project lists but has no outline for in this browser shows the
      tooltip `No outline in this browser: x (U+XXXX). Import the source font
      again.` The status line adds `N of M characters in this font` and,
      when some are missing, `(K missing)`. **Use this font's characters**
      (`#ph-fill`) fills the phrase with up to 120 characters the font can
      draw (letters and numbers first, else its symbols). The phrase fills
      itself when it is the default phrase or came from the last fill and
      the font covers less than half of it, or none of it; a typed phrase
      stays. A font with nothing to draw shows `This font has no characters
      to show. Pick another font.` and the fill button is disabled.
    - Previews & archive: the resolution proof and the size sheet pages draw
      the characters the font has in the loaded face and every other visible
      character as a hollow box (0.56 em wide, 0.62 em tall; a space in that
      run 0.3 em). The note under the sample (`#pf-sample-note`) gives the
      count, names the missing characters (first 8) and says what the boxes
      mean; **Use this font's characters** (`#pf-sample-fill`) fills the
      sample with up to 64 characters the font can draw. The sample fills
      itself on the same rule as the phrase; a typed sample stays. The
      character map still lists every character of the font (`cps`).
    - Coverage, fills and boxes use the characters the built font can draw
      (`ink`): the lane's characters, except that a project or backup glyph
      without an outline (fewer than 2 nodes in any contour) is not drawable
      when the source font bytes are not in this browser. `Phrase.outlined`,
      `charsOf`, `coverage`, `runs`, `usable` and `sampleFor` hold the rules.
    - Not in this build: the Preview dialog (Tester, Waterfall, Compare),
      QuickLook, Pair and the Fonts dialog samples; the art layer is never
      part of a preview or an exported font.

56. ✓ **Generate missing characters (Build 41, Build 42, Build 43):**
    - Edit › Generate missing… (`#fillmiss-dialog`, command `fillmiss`) makes
      drafts of the missing characters of twelve sets: Latin-1 Supplement
      (U+00A0–U+00FF, 96 characters), Latin Extended-A (U+0100–U+017F, 128),
      Latin Extended-B (U+0180–U+024F, 208), Latin Extended Additional
      (U+1E00–U+1EFF, 256), Latin Extended-C (U+2C60–U+2C7F, 32), Latin
      Extended-D (U+A720–U+A7FF, 224), Latin Extended-E (U+AB30–U+AB6F, 64),
      Latin Extended-F (U+10780–U+107BF, 64), Greek and Coptic (U+0370–U+03FF,
      144), Greek Extended (U+1F00–U+1FFF, 256), Cyrillic (U+0400–U+04FF, 256)
      and Cyrillic Supplement (U+0500–U+052F, 48) — 1,776 characters (the
      sets from Latin Extended-B on are Build 42 and Build 43). Nothing
      changes in the project until a draft is accepted or edited.
    - Rules, in order: dotless i (U+0131) is the outlines of i without the
      outline that holds its dot (when i has two outlines or more); an
      accented letter is built from its base letter (NFD) and the matching
      marks — the font's own outline of a spacing mark when it has one
      (`´` U+00B4 or `΅` U+0384 for acute, ``` ` ``` U+0060 for grave, `^`, `~`,
      `¨` and so on, `¸` U+00B8 for cedilla, `᾿` U+1FBF for psili, `῾` U+1FFE
      for dasia, `῀` U+1FC0 for perispomeni), else a simple drawn mark sized
      from the base width and the stem width of l or I: 26 marks (grave,
      acute, circumflex, tilde, macron, breve, dot above, diaeresis, ring
      above, double acute, caron, cedilla, ogonek; Build 42 adds hook above,
      double grave, inverted breve, dot below, ring below, comma below,
      macron below, low line and horn; Build 43 adds psili, dasia,
      perispomeni and iota subscript). A letter whose NFD form has two or
      three marks (Build 42, Build 43) takes all of them: above marks stack
      in NFD order (each one over the one before), a mark below (dot below,
      ring below, comma below, cedilla, ogonek, macron below, low line, iota
      subscript) goes under the lowest point of the base, and the horn sits
      at the right side near the top (82 % of the base height), past the
      right edge. A single mark is centred over the base and set 0.03 em
      above its top (Mark gap sets the gap, 0–12 % of the em, 3 % at start);
      Mark size (50–200 %, 100 % at start) scales the drawn marks. The
      advance width is the base letter's. A few letters are copied from a
      similar letter: Ø and ø from O and o with a slash across
      the letter, Æ and æ from A and a, Ð and đ from D and d, Ħ and ħ from H
      and h, Ł and ł from L and l, Œ and œ from O and o, Ŧ and ŧ from T and t.
    - Drafts are drawn from the project glyphs and from the untouched glyphs
      of an imported source font (read, not copied). A character the font
      lists without an outline counts as present and is not drafted.
    - The dialog: the twelve sets in a grid of checkboxes with their missing
      counts (the boxes start checked when the set has missing characters; an
      empty set is off and disabled), **Mark gap** (0–12 %, step 0.5) and
      **Mark size** (50–200 %, step 5) sliders, **Make drafts**, a larger
      preview, and one row for each draft: a thumbnail button with an SVG
      preview of the outline (click it to show the draft at 124 px beside its
      base letter in the larger preview, with the note), the character,
      `U+XXXX · uniXXXX`, a note that says how it was made (`Built from e and
      a drawn acute mark. Check the mark position.`, `Built from e and the
      mark ´ (U+00B4) in this font. Check the mark position.`, `Made from i
      by removing its dot.`, `Copied from O, a similar letter. Check the
      shape.`, and for two or three marks `Built from A and a drawn dot below
      mark and a drawn breve mark. Check the mark positions.`, the marks in
      NFD order). Each row has **Accept**, **Edit** and **Reject** (**Edit**
      is Build 42). At most 1,800 drafts at a time (`MAX_DRAFTS`); the sets
      hold 1,776 characters in all, so no draft is held back. Drafts stop at
      the free glyph slots (`Model.LIMITS.glyphs` 4,096). Mark gap and Mark
      size are saved as `fmGap` and `fmScale` in `fontcraft.ui.v1`; a change
      makes the drafts again for the sets of the last Make drafts.
    - **Accept** adds that glyph (`Model.addGlyph`, the outline copy and the
      advance width) in one Undo step and removes its row; **Edit** (Build
      42) adds the draft in one Undo step, closes the dialog, picks the new
      glyph and pans to it in the editor, and flashes `Added Ấ (U+1EA4) to
      the font and opened it. Undo removes it. 476 drafts stay in the list.`;
      **Reject** removes the row; **Accept all** adds every draft that fits
      in one Undo step; **Reject all** drops the list; **Close** leaves the
      font as it is. Build 43 keeps the drafts that are left when the dialog
      closes (Edit and Close), and the next opening of the dialog shows them
      again with `Kept N drafts from the last run.` After accepts the status
      names the character or the count and says that Undo removes it; closing
      the dialog flashes `Added N generated characters to the font. Undo
      removes them.` A change of a set drops the old drafts. The status tells
      when nothing is missing, when no rule applies to the missing
      characters, or when the font is full.
    - A draft has whole font units inside ±16384, at most 128 outlines and
      2048 nodes in an outline; outer outlines go clockwise and holes go
      counter-clockwise, as FontCraft expects; the glyph name follows
      `Model.glyphName` (`uni00E2`). No new storage key and no project
      format change: accepted drafts are ordinary project glyphs.
    - Not in this build (Build 43): characters outside the twelve sets,
      letters with more than three marks, marks other than the 26 drawn marks
      and the font marks matched to them (accent marks of Latin letters still
      come from the font's spacing marks or drawn, by name only), editing a
      draft before it is added, and automatic fixing of a mark that sits too
      low or too high.

57. ✓ **Make or redo a character (Build 43):**
    - Edit › Make or redo a character… (`#fillone-dialog`, command `fillone`),
      or a right-click on a character cell in the grid › **Make or redo this
      character…** (`#cell-menu`), builds one character — missing, or one
      already in the font — from the letters of this font. The dialog has:
      **Character** (a character or a code such as `U+1EA4`, `0x1EA4`,
      `uni1EA4` or a 4–6 digit hex code; a right-click fills it with that
      cell's character), **Template** (Auto: the base letter of the character
      — the NFD base letter, i for dotless i, the similar letter — or any
      letter of the font that has an outline), **Mark template** (Auto: the
      font's own spacing mark when it has one, else a drawn mark; or a letter
      whose outline is stretched into the box of each drawn mark, so the
      marks follow its style), and **Direction** (As it is, Mirror
      left-right, Mirror top-bottom, Turn 180°) applied to the base outline;
      a mirror reverses each outline so outer shapes stay clockwise.
    - A character with no marks in its NFD form is a copy of the template
      letter, outline and advance width. A note names the source of each
      part: `Built from E (template) and the mark ^ (U+005E) in this font and
      a drawn acute mark. Check the mark positions.`, `Built from A and a
      drawn dot below mark and a drawn breve mark. Check the mark
      positions.`, `Built from A and a macron mark copied from - (template).
      Check the mark position.`, `Copied from L (template) mirrored
      left-right. Check the shape.`
    - The preview shows the draft and the template letter side by side (124
      px boxes) with the note. Nothing changes in the font until **Add** or
      **Replace**: Add adds the glyph when the font cannot draw the character,
      Replace (the same button, renamed) swaps the outline and advance width
      of a character the font can draw — an outline in the project or, for a
      project glyph with no outline, an outline in the imported source font;
      either way one Undo step (`Undo brings the old outline back.`). **Add
      and edit** does the same, closes the dialog and opens the glyph in the
      editor. The mark gap and mark size come from the Generate missing
      dialog settings. Without a base letter and without a template, the
      status asks for a Template character.
    - Not in this build: a preview of the draft inside the character grid,
      turning the template by 90°, choosing several template letters to
      blend, and a list of earlier versions of a glyph beyond Undo.

58. ✓ **Font previewer: browse all fonts (Build 44):**
    - View › Preview all fonts… (`#fontbrowse-dialog`, command `fontbrowse`)
      shows every font of the app as a card in a grid, like the font folder
      of Windows: this project, its source font, the backups, the default
      fonts (built in) and My fonts. Nothing changes in the project or in the
      fonts; a card only reads them.
    - The toolbar: **Sample text** (default `Handgloves`, at most 120
      characters) with the QuickLook presets (Handgloves, Pangram, Numbers,
      Capitals, Japanese kana), **Font test** (12–72 px, 28 px at start, shown
      in px), **View** (Tiles or Columns) and **Per row** (1 to 4, 2 at
      start). View, Per row and Font test are saved as `fbView`, `fbCols` and
      `fbSize` in `fontcraft.ui.v1`. Tiles are roomy cards; Columns packs the
      same cards tighter with the facts in two pairs per line. At 640 px wide
      or less the grid has one column.
    - Each card shows its family and style, where the font comes from, the
      font test in the real font at the Font test size, four size samples
      (half, three quarters, one and a half and twice the font test size: 14,
      21, 42 and 56 px at 28 px), and the facts: Family, Style, From, Glyphs,
      Format and File size (when known), Units per em, Ascender, Cap height,
      x-height, Descender and Average width. A default font adds its source
      and licence line, a My font its file note. The summary line reads like
      `Hack Regular · Default font (built in) · 1,548 glyphs · TrueType · 302
      KB`. Long sample lines are cut with an ellipsis.
    - **QuickLook** on a card closes the previewer and opens that font in
      QuickLook with the same sample text. The status line reads `Font
      previewer: 7 fonts · Tiles, 2 per row · 28 px.` A font that cannot be
      shown says so on its card. The Close button stays in view while the
      list scrolls.
    - Not in this build: sorting or filtering the font list, a search box,
      changing a font from the previewer, and writing the preview to a file.

59. ✓ **Generate missing punctuation and symbols (Build 45):**
    - **Generate missing…** has a thirteenth set, **Punctuation and symbols**
      (`punct`, 69 characters, code point order, in the places where the
      signs live): 31 signs of Basic Latin without `&` (everything from `!` to
      `~` that is not a letter or a digit, the backtick included: ! " # $ % '
      ( ) * + , - . / : ; < = > ? @ [ \ ] ^ _ { | } ~), 17 of Latin-1 (¡ ¢ ¥ ¦ ¨ «
      ¬ ¯ ° ± ´ · ¸ » ¿ × ÷) and 21 of General Punctuation and math (`‐ ‑ ‒ –
      — ― ‘ ’ ‚ “ ” „ • … ′ ″ ‹ › ‾ ⁄ −`). The 17 Latin-1 signs are also in
      the Latin-1 Supplement set and count once there; the 13 sets hold 1,845
      entries and 1,828 different characters.
    - Each mark is drawn from the font's own parts: the thickness of its stem
      (the total outline width across `l`, else `I`, on a horizontal line at
      45 % of the x-height, else 30, 60 or 75 %; the default 8 % of the em
      when there is no stem), the dot of `i` or `j` (the top outline above
      55 % of the x-height; else a drawn circle the size of the stem), rings
      and `@` from `o`, `a` inside `@`, `S` in `$`, `c` in `¢`, `Y` in `¥`,
      and the heights (x-height, cap height, ascender, descender). 63 marks
      need no letter; `$`, `@`, `¢` and `¥` have no draft when the font lacks
      `S`, `o` and `a`, `c` or `Y` and the dialog names the letter. `&` has no
      automatic rule.
    - `!` and `¡`, `?` and `¿`, `‘` and `’`, `(` and `)`, `[` and `]`, `{` and
      `}`, `<` and `>`, `‹` and `›`, `«` and `»` are turns or mirrors of one
      shape; `:` is two dots, `,` a dot with a tail, `;` both. **Mark size**
      (`scalePct`) also sizes the drawn punctuation.
    - **Make or redo a character…** (or a right-click on a character) with the
      Auto template builds one punctuation mark or symbol the same way; a
      direction mirrors or turns the drawn shape, and notes read `Built from
      … [turned 180°|mirrored left-right|mirrored top-bottom]. Check the
      shape.` A Template letter copies that letter's shape instead.
    - Drafts show in the list like other drafts: a preview, the base letter
      (the dot of i, the stem of l, the letter S and so on) and the note.
      Nothing changes in the font until Accept or Accept all. No new storage
      key.

## 6. Export

- **UFO package (Build 22, built):** `js/ufo.js` writes the plists and
  GLIF format 2 files of UFO 3 and zips them stored (the folder at the root
  of the zip); closed contours use `line`, `qcurve` and `offcurve` points and
  no `move` point. A source-backed project exports the whole font: the
  project glyphs and then each source glyph the project has no glyph for (at
  most 4,096 from the source). Reading accepts stored and deflate zips (`js/zip.js`
  `readZip` and `inflateRaw`, RFC 1951), UFO 1 to 3 and a `.ufo/` folder
  around the files. A component or a glyph without a Unicode value is not
  imported; a cubic GLIF segment is split at its middle into two quadratic
  segments. Not built: layers, hinting, components, SFD, SVG, BDF, CFF and
  Multiple Master export.
- **`.ttf` (Build 3, built):** TrueType file written in the page. Tables:
  `head`, `hhea`, `maxp`, `OS/2`, `hmtx`, `cmap` (format 4 and/or format 12),
  `loca`, `glyf`, `name` (including designer and licence), `post`, and `kern`
  (Build 6) when the project has kerning pairs. Quadratic contours map
  straight from the model; unchanged source-font glyphs are copied raw; CFF
  source glyphs are converted to quadratic contours. The notes are in
  [TTF-PLAN.md](TTF-PLAN.md).
- **`kern` table (Build 6, built):** version 0, one horizontal format 0
  subtable; pairs sorted by glyph id; pairs with the value 0 and pairs whose
glyphs are not in the font are skipped. No table when there are no pairs.
- **`GPOS` table (Build 8, built):** version 1.0; ScriptList with `DFLT`
  and `latn` (default LangSys), FeatureList with one `kern` feature,
  LookupList with one lookup type 2 (PairPos), valueFormat1 = XAdvance
  (0x0004), valueFormat2 = 0. The subtable is class-based **PairPos format
  2** (left glyphs with the same row of values share a class, right glyphs
  with the same column share a class; header, value matrix, then coverage and
  ClassDef format 2 ranges) when it is not larger than format 1 (pairs), and
  **PairPos format 1** otherwise. The same pairs are written to `kern` and
  `GPOS`; both are 12-table exports with kerning.
- **Check:** load the bytes with the browser's `FontFace` API (`face.load()`).
  The status line shows `Font check: pass` or the failure. A font that cannot
  load is not done. TTF, WOFF and WOFF2 all go through this check.
- **`.woff` (Build 6, built):** the same tables in a WOFF 1.0 container;
  zlib per table through `CompressionStream('deflate')` (a table that does
  not get smaller is stored as it is).
- **`.woff2` (Build 6, built):** WOFF2 container with the 63 known tags,
  UIntBase128 lengths, null transforms (`glyf` and `loca` version 3, others
  version 0) and one Brotli stream of all tables, padded to 4 bytes. The
  Brotli encoder is `js/vendor/brotli-encode.js` (npm `brotli` 1.3.3, MIT,
  about 707 KB; one classic script, no network). This closes open question 3.
- **Export text:** the status line names the Craft Fonts store as the place
  for the Craft apps: "Craft Fonts" on macOS and Windows, "craft-fonts" under
  `XDG_DATA_HOME` on Linux.
- **Font package for the Craft apps (Build 7, built):** **Send to Craft
  Fonts…** writes `<family>.zip` with one folder holding `<family>.ttf`,
  `<family>.woff2`, `fonts.css` (a `@font-face` rule with the TTF and WOFF2
  sources) and `README.txt` (files, sizes, the three store paths and where to
  put them), and shows the Craft Fonts store path with a copy button. The
  page cannot write into the store folder or push to GitHub; the user uploads
  the ZIP to `xoxide101/craft-fonts` or copies the files into the store.

## 7. Rules

- No glyph, contour or value changes without the user's action.
- One action = one undo step.
- Export and save never change the project.
- The project stays in this browser unless the user exports or saves it.
- `index.html` must keep working offline by double-click.
- Keep `build.json`, `VERSION` and the `?v=` marks in step.

## 8. Build plan (short)

| Build | What it adds | Done when |
| --- | --- | --- |
| **1** | Repo, docs, plan, font model, studio shell | Live site shows Build 1; 15 tests pass |
| **2** | Canvas drawing: pen, nodes, shapes, eraser; pick/move; undo/redo; autosave; Save/Open `.fontcraft.json` | A glyph outline can be drawn, saved and reopened |
| **3** | `.ttf` export with `FontFace` check; TTF/OTF import with source-backed vector editing; Craft Fonts catalog (7 files of `craft-fonts`); designer and licence; Reverse outline; Remove overlap with the plugin clipper | A real font imports, edits on the canvas and exports to a `.ttf` that passes the browser's `FontFace` load |
| **4** | Desktop chrome: menu bar (File, Edit, View, Tools, Help), ribbon undo/redo arrows, status line under the ribbon, bottom bar with glyph readout and scale (zoom, Fit), canvas zoom and pan, shortcuts and About dialogs | The studio has the usual menu, ribbon, status line and zoom controls; a real glyph zooms and pans on the canvas |
| **5** | Image and curve tools from VectorCraft: picture guide, Image Trace (6 presets, Threshold, Paths, Corners, Noise, Snap, live preview), Curve tool, Add / Convert / Delete point, handle lines, Simplify, Pathfinder (Subtract, Intersect, Exclude, Unite), Flip H/V, Rotate 90°. Glyph tools from ABDCraft: cell size, cell copy menu, Preview dialog (Tester, Waterfall, Compare, Guides) | A picture traces to glyph outlines; points can be added, converted and deleted; shapes subtract, intersect and exclude; a glyph copies as character, code point, HTML entity or name; the Preview dialog shows the font in Tester, Waterfall and Compare |
| **6** | `.woff` and `.woff2` export; spacing and kerning tools (`kern` table); the Craft Fonts store named in the export text | Spacing and kerning can be set by dragging in the sample strip; a `.woff` and a `.woff2` export pass the browser's `FontFace` load with kerning pairs in the file |
| **7** | Start screen and starter sets; Send to Craft Fonts (store path + ZIP package); `AGENTS.md` | A new user sees a start screen, can begin from a starter set, and can send the font to the Craft Fonts store or download a package for `craft-fonts` |
| **8** | OpenType `GPOS` kerning with pair classes next to `kern`; auto-spacing help (side-bearing presets, equal sides, copy advance from the source); import of `.woff` and `.woff2` | A font with kerning exports a `GPOS` `kern` feature that fontTools and OTS read with the same values as `kern`; the Spacing dialog sets side bearings in one press; a `.woff` and a plain-table `.woff2` import with all glyphs |
| **9** | Font and emoji library from the FontCraft app for Android (RipperHybrid/FontCraft): FontLib fonts and emoji packs with previews, import and download with progress and cancel, mirrors, a custom library URL, a local file pick | The library dialog lists the 45 FontLib fonts and 12 emoji packs with previews; Import opens a font in the studio; a download shows progress and stops on Cancel; a custom URL and the Auto fallback both load |
| **10** | Element tools from FontForge: Transform (scale, rotate, skew, move; picked glyph or all; origin or centre; advance scaling), Add extrema, Cleanup glyph, Correct direction, Validate font with Fix and Fix all | A test project with a missing extreme, a repeated point with the wrong direction and a bowtie lists the right problems; Add extrema adds the top point and keeps the shape; Fix and Fix all clear the fixable problems, one undo step each; Transform gives the stated coordinates and advance width; the dialogs fit at 600×900 |
| **11** | Shift-style studio tools from Shift: Snap to metrics and points with guides, Handle block (angle and length), Outlines list with direction and Reverse, Copy / Paste outline, Languages coverage with Generate, Appearance themes (System, Light, Dark, Solarized Light, Dracula, Nord, Gruvbox, One Dark) | A test project passes the snap, handle, outline, clipboard, language and theme checks in the VM; the page still opens offline; 168 tests pass |
| **12** | Font manager studio tools from ZFontManager (`TheHolyOneZ/ZFontManager`): command palette (`Ctrl+K`, ranked filter, disabled commands skipped), specimen sheet PNG export (alphabet, sizes, sample text, facts), character map in the project font with click-to-copy and a size slider, accent colour and interface font on top of the theme | A test project passes the palette, specimen PNG, character map and appearance checks in the VM; the page still opens offline; 184 tests pass |
| **13** | Font manager utility tools from Font Manager (`FontManager/font-manager`): automatic Categories (Weight, Width, Slant, Spacing) in the inspector, read-only Font properties dialog (project, categories, source font), character map language filter (22 languages with have / total counts) | A test project passes the Categories, Properties and character map language checks in the VM; the page still opens offline; 192 tests pass |
| **14** | Typestash library tools from Typestash (`jatinkrmalik/typestash`): preview presets (Pangram, Alphabet, Numbers, Punctuation) with a Script list and a have / total note, the Scripts coverage list in the Languages dialog (12 writing systems, Complete / Partial / None), glyph details in the character map | A test project passes the preview preset, Scripts and glyph detail checks in the VM; the page still opens offline; 200 tests pass |
| **15** | Font set tools from FontWizard (`karnyadavdev/FontWizard`): project Backups (3 kept in this browser, restore as one undo step, delete), preflight Checks in Font properties (Names, Designer and licence, Outlines, Kerning, Source font, Project size, with a summary), and Copy characters from the source font (all or the Latin range U+0020–U+2E7F, replace option, one undo step) | A test project and a source TTF pass the backup, preflight and source copy checks in the VM; the page still opens offline; 218 tests pass |
| **16** | Font Manager metadata, licence and character map search tools from Font Manager (`FontManager/font-manager`): licence type of the project and the source font in Font properties, extra source font facts from the font file (name records, OS/2 fsType embedding bits, PANOSE family kind), and the Find field of the character map (decimal and hex code points, single character, glyph name; Enter copies and picks; works with the language filter) | A test project and a source TTF with extra records pass the licence, source fact and character map search checks in the VM; the page still opens offline; 235 tests pass |
| **17** | ZFontManager organize and compare tools from ZFontManager (`TheHolyOneZ/ZFontManager`): tags, favorite star and notes on each family with Export / Import data (`fontcraft.organize.v1`, `fontcraft-organize.json`); a compare view of two to four fonts (project, source font, backups) with sample text, size slider and coverage note per lane; Copy buttons for the Family and PostScript names in Font properties | A test project, source TTF and 3 backups pass the organizer, compare and name copy checks in the VM; the page still opens offline; 251 tests pass |

| 18 | Font collection, category and feature tools from tuna-fonts (`atunfrito/tuna-fonts`): `.ttc` / `.otc` collections opened face by face (face list, Import face, broken faces disabled), the automatic category and the OpenType feature tags (GSUB) of the source font in Font properties, and dropping a font or a project on the window to open it | A test collection (`.ttc`), broken and empty collections, dropped files and a source face pass the collection, category, feature and drop checks in the VM; the page still opens offline; 271 tests pass |
| 19 | Typestash pairing and compare views (`jatinkrmalik/typestash`): heading and body font pairing with Suggest and Swap roles (`js/pairing.js`, `#pair-dialog`), compare Rows and Overlay views with metric bars (`js/compare.js`), and four more themes (GitHub Light, Tokyo Night, Catppuccin Mocha, Rosé Pine Dawn) | A pairing preview with your own text, the three compare views and the 12 themes pass the VM checks; 285 tests pass |
| 20 | mtpFontManager app font, weights and text styles (`MostafaTaghipour/mtpFontManager`): View › App font… sets one font for the whole app, a font for each of the nine weights, a weight for each of the eleven text styles, and the twelve Dynamic Type content sizes (`js/appfont.js`, `#appfont-dialog`, `fontcraft.appfont.v1`) | The app font dialog passes the VM checks at 1280×800 and 600×900; 295 tests pass |
| 21 | yunatype QuickLook (`yunatype/yunatype`): View › QuickLook… shows one font large, with sample text and presets, the weights of the family, the character set and details (`js/quicklook.js`, `#quicklook-dialog`) | The QuickLook dialog passes the VM checks at 1280×800 and 600×900; 306 tests pass |
| **22** (this build) | UFO (Unified Font Object) packages from FontForge (`fontforge/fontforge`, Edit Many Formats: UFO; UFO 3 specification): export as `.ufo.zip` with read-back check, import of stored and deflate UFO zips (UFO 1 to 3), cubic to quadratic curves, `Zip.readZip` and `Zip.inflateRaw` (`js/ufo.js`, `js/zip.js`) | The export, deflate import and round trip pass the VM checks at 1280×800 and 600×900 and offline; the page still opens offline; 319 tests pass |

## 9. Open questions

1. **ABDCraft:** closed — it is `storytold/fontcraft`; see §2. Still open:
   should FontCraft also manage and preview installed fonts like that app (item
   4), or only create new ones?
2. **Outlines:** import reads TrueType and CFF (cubics become quadratic
   nodes within 0.25 unit); export writes TrueType only. Writing CFF/`.otf`
   stays open — add it only if a later build needs it.
3. **WOFF2:** closed in Build 6 — npm `brotli` 1.3.3 (MIT, JavaScript port) is
   vendored as `js/vendor/brotli-encode.js`, about 707 KB in one classic
   script. Build 8 uses the decoder in the same bundle for `.woff2` import.
   **Open:** reading `.woff2` files that use the WOFF2 transforms (transformed
   `glyf`/`loca`, `hmtx`), which most other tools write, and writing
   transformed `glyf`/`loca` for smaller exports. Both wait for a later build;
   for now FontCraft opens its own plain-table WOFF2 files and asks for `.ttf`
   otherwise.
4. **Font library:** closed in part in Build 9 — FontCraft now has a reading
   side: the FontLib library of the FontCraft app for Android (fonts and emoji
   packs, previews, downloads, mirrors, a custom source). It does not install
   fonts into the operating system, and it cannot edit a colour emoji font.
   More library sources (for example `xoxide101/craft-fonts` as a JSON
   library) can be added by a custom URL or a new entry in `js/fontlib.js`.
5. **Craft apps:** closed in Build 7 — the page cannot write to the store
   folder or push to GitHub, so **Send to Craft Fonts…** does both routes: it
   shows the Craft Fonts store path (with a copy button and the font files as
   downloads) and writes a ZIP package (TTF, WOFF2, `fonts.css`, `README.txt`)
   that the user uploads to `xoxide101/craft-fonts`.
6. **Images to trace:** closed in Build 5 — the picture stays for the session
   only and is never saved in the project file (embed it later only if users
   ask for it).
7. **Contour direction:** closed in Build 3 for a lone outline (reversed on
   export), extended in Build 10 — **Element › Correct direction** and
   **Validate font…** fix outer outlines and holes in the project, and
   Reverse outline changes one outline by hand. **Font store growth:**
   imported source fonts stay in IndexedDB (`fontcraft` → `sources`); add a
   cache-size readout and cleanup in a later build.
