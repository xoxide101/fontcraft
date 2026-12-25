/* FontCraft — generate missing characters (js/fillmiss.js).
 *
 * Build 41: makes drafts of missing Latin-1 Supplement and Latin Extended-A
 * characters from the letters and marks in the project. Build 42 adds Latin
 * Extended-B, Latin Extended Additional, Greek and Coptic and Cyrillic, and
 * letters with two marks (a mark above a mark, or a mark above and a mark
 * below). Build 43 adds Latin Extended-C, D, E and F, Greek Extended and
 * Cyrillic Supplement, letters with three marks (Greek Extended: breathing,
 * accent and iota subscript), mark gap and size settings, the base letter in
 * a draft for the side-by-side preview, and custom(): make or redo one
 * character from a template letter, an optional mark template and a
 * direction (mirror or turn). Nothing is added to the font here: the studio
 * adds a draft only when the user accepts it.
 *
 * Build 45 adds punctuation and symbols (set punct: 69 characters from Basic
 * Latin, Latin-1 and General Punctuation, and U+2212 minus): a drawn shape
 * that follows the font's own parts — its stem width (from l or I), its dot
 * (the top outline of i or j, else a drawn dot), its letters (o for rings,
 * a inside @, S for $, c for ¢, Y for ¥) and its heights.
 *
 * Four automatic rules, in this order:
 *   - dotless i (U+0131) is made from i by removing its dot outline;
 *   - an accented letter is built from its base letter (NFD) and its
 *     combining marks (one, two or three): the mark outline of this font
 *     when it has one (for example U+00B4 for acute), else a simple drawn
 *     mark; a second mark above goes over the first, a mark below goes under
 *     the base letter, and a horn sits at the right side near the top;
 *   - a few letters are copied from a similar letter (Ø and ø from O and o,
 *     with a slash; Æ from A; Ð from D; and so on);
 *   - a punctuation mark or symbol is drawn from the font's stem, dot and
 *     letters (see punct()).
 *
 * A draft is { cp, ch, name, method, note, advance, contours, base }.
 * Contours use the FontCraft node shape { x, y, on } with whole font units,
 * and outer outlines go clockwise (holes go the other way), as FontCraft
 * expects. base is { cp, ch, contours, advance } of the letter a draft was
 * built from, or null; the studio shows it beside the draft.
 *
 * Browser: window.FontCraftFillMiss.  Node: require('./js/fillmiss.js').
 */
(function (root, factory) {
  let model = null;
  if (typeof module === 'object' && module.exports) model = require('./model.js');
  else model = root.FontCraftModel;
  const api = factory(model);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.FontCraftFillMiss = api;
})(typeof self !== 'undefined' ? self : this, function (Model) {
  'use strict';

  const COORD = 16384;
  const ADVANCE = 16384;
  /* The thirteen sets hold 1,828 different characters together (1,776
   * letters, and 69 punctuation marks and symbols of which 17 are also in
   * Latin-1), so the cap never trims a full list; a host can pass a smaller
   * limit (the studio passes the free glyph slots). */
  const MAX_DRAFTS = 2000;
  const DEFAULT_UPM = 1000;
  const MAX_NODES = 2048;
  const MAX_CONTOURS = 128;
  const DEFAULT_GAP_PCT = 3;
  const DEFAULT_SCALE_PCT = 100;
  const DIRECTIONS = ['none', 'flipH', 'flipV', 'rot180'];

  /* Punctuation marks and symbols that punct() can draw, in code point
   * order: 31 signs of Basic Latin (all but &), 17 of Latin-1, and 21 of
   * General Punctuation and math. */
  const PUNCT_CPS = [
    0x21, 0x22, 0x23, 0x24, 0x25, 0x27, 0x28, 0x29, 0x2a, 0x2b, 0x2c, 0x2d, 0x2e, 0x2f,
    0x3a, 0x3b, 0x3c, 0x3d, 0x3e, 0x3f, 0x40, 0x5b, 0x5c, 0x5d, 0x5e, 0x5f, 0x60, 0x7b, 0x7c, 0x7d, 0x7e,
    0xa1, 0xa2, 0xa5, 0xa6, 0xa8, 0xab, 0xac, 0xaf, 0xb0, 0xb1, 0xb4, 0xb7, 0xb8, 0xbb, 0xbf, 0xd7, 0xf7,
    0x2010, 0x2011, 0x2012, 0x2013, 0x2014, 0x2015, 0x2018, 0x2019, 0x201a, 0x201c, 0x201d, 0x201e,
    0x2022, 0x2026, 0x2032, 0x2033, 0x2039, 0x203a, 0x203e, 0x2044, 0x2212
  ];

  /* The character sets that can be drafted, in Unicode order. Ranges are
   * inclusive; a set with cps lists its code points one by one. */
  const SETS = [
    { id: 'punct', label: 'Punctuation and symbols', cps: PUNCT_CPS },
    { id: 'latin1', label: 'Latin-1 Supplement', ranges: [[0xa0, 0xff]] },
    { id: 'latinExtA', label: 'Latin Extended-A', ranges: [[0x100, 0x17f]] },
    { id: 'latinExtB', label: 'Latin Extended-B', ranges: [[0x180, 0x24f]] },
    { id: 'latinExtAdd', label: 'Latin Extended Additional', ranges: [[0x1e00, 0x1eff]] },
    { id: 'latinExtC', label: 'Latin Extended-C', ranges: [[0x2c60, 0x2c7f]] },
    { id: 'latinExtD', label: 'Latin Extended-D', ranges: [[0xa720, 0xa7ff]] },
    { id: 'latinExtE', label: 'Latin Extended-E', ranges: [[0xab30, 0xab6f]] },
    { id: 'latinExtF', label: 'Latin Extended-F', ranges: [[0x10780, 0x107bf]] },
    { id: 'greek', label: 'Greek and Coptic', ranges: [[0x370, 0x3ff]] },
    { id: 'greekExt', label: 'Greek Extended', ranges: [[0x1f00, 0x1fff]] },
    { id: 'cyrillic', label: 'Cyrillic', ranges: [[0x400, 0x4ff]] },
    { id: 'cyrSupp', label: 'Cyrillic Supplement', ranges: [[0x500, 0x52f]] }
  ];

  /* Combining mark -> spacing characters in a font that can stand for it. */
  const MARKS = {
    0x300: [0x60, 0x2cb], 0x301: [0xb4, 0x2ca, 0x384], 0x302: [0x2c6, 0x5e], 0x303: [0x2dc, 0x7e],
    0x304: [0xaf], 0x306: [0x2d8], 0x307: [0x2d9], 0x308: [0xa8], 0x30a: [0x2da],
    0x30b: [0x2dd], 0x30c: [0x2c7], 0x313: [0x1fbf], 0x314: [0x1ffe], 0x327: [0xb8], 0x328: [0x2db],
    0x342: [0x1fc0]
  };
  const MARK_NAMES = {
    0x300: 'grave', 0x301: 'acute', 0x302: 'circumflex', 0x303: 'tilde', 0x304: 'macron',
    0x306: 'breve', 0x307: 'dot above', 0x308: 'diaeresis', 0x309: 'hook above',
    0x30a: 'ring above', 0x30b: 'double acute', 0x30c: 'caron', 0x30f: 'double grave',
    0x311: 'inverted breve', 0x313: 'psili', 0x314: 'dasia', 0x31b: 'horn', 0x323: 'dot below',
    0x325: 'ring below', 0x326: 'comma below', 0x327: 'cedilla', 0x328: 'ogonek',
    0x331: 'macron below', 0x332: 'low line', 0x342: 'perispomeni', 0x345: 'iota subscript'
  };
  /* Marks that sit under the letter, and the horn that sits at its right. */
  const BELOW = [0x323, 0x325, 0x326, 0x327, 0x328, 0x331, 0x332, 0x345];
  const HORN = 0x31b;

  /* A similar letter to copy when the character is missing. */
  const SIMILAR = {
    0xd8: 0x4f, 0xf8: 0x6f, 0x152: 0x4f, 0x153: 0x6f, 0x141: 0x4c, 0x142: 0x6c,
    0x110: 0x44, 0x111: 0x64, 0x126: 0x48, 0x127: 0x68, 0x166: 0x54, 0x167: 0x74,
    0xd0: 0x44, 0xc6: 0x41, 0xe6: 0x61
  };
  const SLASHED = [0xd8, 0xf8];

  function isInt(n) { return typeof n === 'number' && Number.isInteger(n); }
  function isNum(n) { return typeof n === 'number' && Number.isFinite(n); }
  function clampInt(v, lo, hi, fallback) {
    if (!isNum(v)) return fallback;
    const r = Math.round(v);
    return r < lo ? lo : (r > hi ? hi : r);
  }
  function hex(cp) { return cp.toString(16).toUpperCase().padStart(4, '0'); }
  function nameFor(cp) {
    if (Model && Model.glyphName) return Model.glyphName(cp);
    return isInt(cp) && cp >= 0 ? (cp > 0xffff ? 'u' + cp.toString(16).toUpperCase() : 'uni' + hex(cp)) : 'notdef';
  }

  /* ---- the font ---- */

  function glyphList(font) {
    if (!font || !font.glyphs) return [];
    const g = font.glyphs;
    if (Array.isArray(g)) return g;
    return Object.keys(g).map(function (k) { return g[k]; });
  }

  /* Code points this font has a glyph for (with or without an outline). */
  function cpSet(font) {
    const set = new Set();
    glyphList(font).forEach(function (g) {
      if (g && isInt(g.cp) && g.cp >= 0 && g.cp <= 0x10ffff) set.add(g.cp);
    });
    return set;
  }

  /* Code point -> glyph, for glyphs that have an outline. First glyph wins. */
  function outlineMap(font) {
    const map = new Map();
    glyphList(font).forEach(function (g) {
      if (!g || !isInt(g.cp) || !Array.isArray(g.contours) || !g.contours.length) return;
      if (!map.has(g.cp)) map.set(g.cp, g);
    });
    return map;
  }

  function upmOf(font) {
    return font ? clampInt(font.unitsPerEm, 16, COORD, DEFAULT_UPM) : DEFAULT_UPM;
  }

  function setsFor(setIds) {
    if (!Array.isArray(setIds)) return SETS.slice();
    return SETS.filter(function (s) { return setIds.indexOf(s.id) >= 0; });
  }

  /* All code points of one set, in order. */
  function cpsOf(s) {
    if (Array.isArray(s.cps)) return s.cps;
    const out = [];
    s.ranges.forEach(function (r) {
      for (let cp = r[0]; cp <= r[1]; cp++) out.push(cp);
    });
    return out;
  }

  /* [{ id, label, total, missing }] for the chosen sets (all sets by default). */
  function coverage(font, setIds) {
    const have = cpSet(font);
    return setsFor(setIds).map(function (s) {
      const all = cpsOf(s);
      let missing = 0;
      all.forEach(function (cp) { if (!have.has(cp)) missing++; });
      return { id: s.id, label: s.label, total: all.length, missing: missing };
    });
  }

  /* Sorted code points of the chosen sets that the font has no glyph for.
   * A code point in two sets (¬ is in Latin-1 and in punctuation) counts
   * once. */
  function missingList(font, setIds) {
    const have = cpSet(font);
    const out = new Set();
    setsFor(setIds).forEach(function (s) {
      cpsOf(s).forEach(function (cp) { if (!have.has(cp)) out.add(cp); });
    });
    return Array.from(out).sort(function (a, b) { return a - b; });
  }

  /* ---- outline helpers ---- */

  function bounds(contours) {
    if (!Array.isArray(contours) || !contours.length) return null;
    let xMin = Infinity;
    let yMin = Infinity;
    let xMax = -Infinity;
    let yMax = -Infinity;
    contours.forEach(function (nodes) {
      if (!Array.isArray(nodes)) return;
      nodes.forEach(function (n) {
        if (!n || !isNum(n.x) || !isNum(n.y)) return;
        if (n.x < xMin) xMin = n.x;
        if (n.x > xMax) xMax = n.x;
        if (n.y < yMin) yMin = n.y;
        if (n.y > yMax) yMax = n.y;
      });
    });
    return Number.isFinite(xMin) ? { xMin: xMin, yMin: yMin, xMax: xMax, yMax: yMax } : null;
  }

  function cloneContours(contours) {
    return contours.map(function (c) {
      return c.map(function (n) { return { x: n.x, y: n.y, on: n.on !== false }; });
    });
  }

  function moveContours(contours, dx, dy) {
    return contours.map(function (c) {
      return c.map(function (n) { return { x: n.x + dx, y: n.y + dy, on: n.on !== false }; });
    });
  }

  /* Whole units inside the model limits; bad nodes and short contours go. */
  function cleanContours(contours) {
    const out = [];
    contours.forEach(function (nodes) {
      if (!Array.isArray(nodes) || out.length >= MAX_CONTOURS) return;
      const list = [];
      nodes.forEach(function (n) {
        if (list.length >= MAX_NODES || !n || !isNum(n.x) || !isNum(n.y)) return;
        list.push({
          x: clampInt(n.x, -COORD, COORD, 0),
          y: clampInt(n.y, -COORD, COORD, 0),
          on: n.on !== false
        });
      });
      if (list.length >= 2) out.push(list);
    });
    return out;
  }

  /* Mirror or turn outlines that were copied from another glyph. A mirror
   * reverses each outline, so outer shapes stay clockwise and holes stay the
   * other way. The box keeps the outline where it was. */
  function transformContours(contours, direction, box) {
    if (direction !== 'flipH' && direction !== 'flipV' && direction !== 'rot180') return cloneContours(contours);
    const b = box || bounds(contours);
    if (!b) return cloneContours(contours);
    const mx = b.xMin + b.xMax;
    const my = b.yMin + b.yMax;
    return contours.map(function (c) {
      let list = c.map(function (n) {
        const x = direction === 'flipH' || direction === 'rot180' ? mx - n.x : n.x;
        const y = direction === 'flipV' || direction === 'rot180' ? my - n.y : n.y;
        return { x: x, y: y, on: n.on !== false };
      });
      if (direction === 'flipH' || direction === 'flipV') list = list.reverse();
      return list;
    });
  }

  /* Stretch outlines so their bounds fill a box (a mark template takes the
   * place and size of the drawn mark). */
  function fitContours(contours, box) {
    const b = bounds(contours);
    if (!b || !box) return cloneContours(contours);
    const sx = (box.xMax - box.xMin) / Math.max(1, b.xMax - b.xMin);
    const sy = (box.yMax - box.yMin) / Math.max(1, b.yMax - b.yMin);
    return contours.map(function (c) {
      return c.map(function (n) {
        return { x: box.xMin + (n.x - b.xMin) * sx, y: box.yMin + (n.y - b.yMin) * sy, on: n.on !== false };
      });
    });
  }

  /* Shoelace area of a plain point ring (positive = counter-clockwise, y up). */
  function area(pts) {
    let sum = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      sum += a.x * b.y - b.x * a.y;
    }
    return sum / 2;
  }
  function cwPts(pts) { return area(pts) > 0 ? pts.slice().reverse() : pts; }
  function ccwPts(pts) { return area(pts) < 0 ? pts.slice().reverse() : pts; }
  function ring(pts) { return pts.map(function (p) { return { x: p.x, y: p.y, on: true }; }); }
  /* An outer shape (clockwise), as FontCraft wants. */
  function solid(pts) { return ring(cwPts(pts)); }
  /* A hole inside an outer shape (counter-clockwise). */
  function hole(pts) { return ring(ccwPts(pts)); }

  function thickLine(a, b, t) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / len * t / 2;
    const ny = dx / len * t / 2;
    return [
      { x: a.x + nx, y: a.y + ny }, { x: b.x + nx, y: b.y + ny },
      { x: b.x - nx, y: b.y - ny }, { x: a.x - nx, y: a.y - ny }
    ];
  }

  function circle(cx, cy, r, n) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    return pts;
  }

  /* Build 45 helpers for drawn punctuation. */
  function rectPts(x0, y0, x1, y1) {
    return [{ x: x0, y: y0 }, { x: x0, y: y1 }, { x: x1, y: y1 }, { x: x1, y: y0 }];
  }
  /* A bar w wide and t thick, centred at (cx, cy). */
  function barPts(cx, cy, w, t) {
    return rectPts(cx - w / 2, cy - t / 2, cx + w / 2, cy + t / 2);
  }
  /* Points along an ellipse from angle a0 to a1 (radians), n steps. */
  function arcPts(cx, cy, rx, ry, a0, a1, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n;
      pts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
    }
    return pts;
  }
  /* The closed points of a stroke along a polyline, t thick, angles mitred. */
  function strokePts(pts, t) {
    const n = pts.length;
    if (n < 2) return [];
    const left = [];
    const right = [];
    for (let i = 0; i < n; i++) {
      let nx = 0;
      let ny = 0;
      if (i === 0 || i === n - 1) {
        const a = i === 0 ? pts[0] : pts[n - 2];
        const b = i === 0 ? pts[1] : pts[n - 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const l = Math.sqrt(dx * dx + dy * dy) || 1;
        nx = -dy / l; ny = dx / l;
      } else {
        const d1x = pts[i].x - pts[i - 1].x;
        const d1y = pts[i].y - pts[i - 1].y;
        const d2x = pts[i + 1].x - pts[i].x;
        const d2y = pts[i + 1].y - pts[i].y;
        const l1 = Math.sqrt(d1x * d1x + d1y * d1y) || 1;
        const l2 = Math.sqrt(d2x * d2x + d2y * d2y) || 1;
        const n1x = -d1y / l1, n1y = d1x / l1;
        const n2x = -d2y / l2, n2y = d2x / l2;
        let mx = n1x + n2x;
        let my = n1y + n2y;
        const ml = Math.sqrt(mx * mx + my * my);
        if (ml < 0.05) { nx = n1x; ny = n1y; } else {
          mx /= ml; my /= ml;
          const cos = Math.max(0.4, mx * n1x + my * n1y);
          nx = mx / cos; ny = my / cos;
        }
      }
      left.push({ x: pts[i].x + nx * t / 2, y: pts[i].y + ny * t / 2 });
      right.push({ x: pts[i].x - nx * t / 2, y: pts[i].y - ny * t / 2 });
    }
    return left.concat(right.reverse());
  }
  /* One outer contour for a stroke along a polyline. */
  function stroke(pts, t) { return solid(strokePts(pts, t)); }

  /* Outlines scaled the same in x and y to a given height, centred at
   * (cx, cy). Null when there is no outline. */
  function fitLetter(contours, height, cx, cy) {
    const b = bounds(contours);
    if (!b || height <= 0) return null;
    const h = b.yMax - b.yMin;
    if (h <= 0) return null;
    const k = height / h;
    const ax = cx - (b.xMin + b.xMax) / 2 * k;
    const ay = cy - (b.yMin + b.yMax) / 2 * k;
    return contours.map(function (c) {
      return c.map(function (p) { return { x: p.x * k + ax, y: p.y * k + ay, on: p.on !== false }; });
    });
  }

  /* Crossings of a line or a quadratic curve with the horizontal line y = h. */
  function crossLineX(a, b, h, xs) {
    if ((a.y <= h && b.y > h) || (b.y <= h && a.y > h)) {
      xs.push(a.x + (b.x - a.x) * (h - a.y) / (b.y - a.y));
    }
  }
  function crossQuadX(a, c, b, h, xs) {
    const A = a.y - 2 * c.y + b.y;
    const B = 2 * (c.y - a.y);
    const C = a.y - h;
    const add = function (t) {
      if (t > 0 && t < 1) {
        const u = 1 - t;
        xs.push(u * u * a.x + 2 * u * t * c.x + t * t * b.x);
      }
    };
    if (Math.abs(A) < 1e-9) {
      if (Math.abs(B) > 1e-9) add(-C / B);
      return;
    }
    const disc = B * B - 4 * A * C;
    if (disc < 0) return;
    const sq = Math.sqrt(disc);
    add((-B - sq) / (2 * A));
    add((-B + sq) / (2 * A));
  }
  /* Total width of the outline along the horizontal line y = h (lines and
   * quadratic curves; off-curve nodes have on: false). */
  function spanAt(contours, h) {
    const xs = [];
    contours.forEach(function (c) {
      const n = c.length;
      let idx = -1;
      for (let i = 0; i < n; i++) if (c[i] && c[i].on !== false) { idx = i; break; }
      if (idx < 0) return;
      let cur = c[idx];
      let ctrl = null;
      for (let k = 1; k <= n; k++) {
        const p = c[(idx + k) % n];
        if (!p) continue;
        if (p.on !== false) {
          if (ctrl) { crossQuadX(cur, ctrl, p, h, xs); ctrl = null; } else crossLineX(cur, p, h, xs);
          cur = p;
        } else {
          if (ctrl) {
            const mid = { x: (ctrl.x + p.x) / 2, y: (ctrl.y + p.y) / 2 };
            crossQuadX(cur, ctrl, mid, h, xs);
            cur = mid;
          }
          ctrl = p;
        }
      }
    });
    xs.sort(function (a, b) { return a - b; });
    let sum = 0;
    for (let i = 0; i + 1 < xs.length; i += 2) sum += xs[i + 1] - xs[i];
    return sum;
  }

  /* The thickness of the font's stem, measured across l (else I): the total
   * width of the outline on a horizontal line at 45 % of the x-height (else
   * 30 %, 60 %, 75 %). A slanted or brush stem has a wide box but a small
   * thickness, so the box width (stemWidth) is too big for punctuation.
   * Null when the font has no l or I with an outline. */
  function stemThickness(font, map) {
    const g = map.get(0x6c) || map.get(0x49);
    if (!g || !Array.isArray(g.contours) || !bounds(g.contours)) return null;
    const u = upmOf(font);
    const xh = isNum(font.xHeight) && font.xHeight > 0 ? font.xHeight : u * 0.5;
    const tries = [0.45, 0.3, 0.6, 0.75];
    for (let i = 0; i < tries.length; i++) {
      const w = spanAt(g.contours, xh * tries[i]);
      if (w >= 1) return w;
    }
    return null;
  }

  /* The dot of i or j: the top outline of the letter, when it sits above
   * half the x-height. Null when the font has no dotted i or j. */
  function dotOf(map, xh) {
    for (const cp of [0x69, 0x6a]) {
      const g = map.get(cp);
      if (!g || !Array.isArray(g.contours) || g.contours.length < 2) continue;
      let top = null;
      let tb = null;
      g.contours.forEach(function (c) {
        const b = bounds([c]);
        if (!b) return;
        if (!tb || b.yMin > tb.yMin) { tb = b; top = c; }
      });
      if (!tb) continue;
      const w = tb.xMax - tb.xMin;
      const h = tb.yMax - tb.yMin;
      if (w <= 0 || h <= 0 || tb.yMin < xh * 0.55) continue;
      return { contours: [top.map(function (n) { return { x: n.x, y: n.y, on: n.on !== false }; })], cx: (tb.xMin + tb.xMax) / 2, cy: (tb.yMin + tb.yMax) / 2, w: w, h: h, cp: cp };
    }
    return null;
  }

  /* A simple drawn mark, about w wide and s (the stem width) thick. Above
   * marks sit on y = 0; below marks (cedilla, ogonek, iota subscript) go
   * under it. */
  function synthMark(cp, w, s) {
    const t = s * 0.7;
    const h = s * 1.6;
    const bars = function (list) {
      return list.map(function (p) { return solid(thickLine(p[0], p[1], t)); });
    };
    switch (cp) {
      case 0x301: return bars([[{ x: 0, y: 0 }, { x: w * 0.6, y: h }]]);
      case 0x300: return bars([[{ x: w * 0.4, y: 0 }, { x: w, y: h }]]);
      case 0x302: return bars([[{ x: 0, y: 0 }, { x: w / 2, y: h }], [{ x: w / 2, y: h }, { x: w, y: 0 }]]);
      case 0x30c: return bars([[{ x: 0, y: h }, { x: w / 2, y: 0 }], [{ x: w / 2, y: 0 }, { x: w, y: h }]]);
      case 0x303: return bars([
        [{ x: 0, y: 0 }, { x: w / 4, y: h * 0.6 }],
        [{ x: w / 4, y: h * 0.6 }, { x: w * 0.75, y: h * 0.2 }],
        [{ x: w * 0.75, y: h * 0.2 }, { x: w, y: h * 0.8 }]
      ]);
      case 0x308: return [solid(circle(w * 0.25, 0, t * 0.7, 12)), solid(circle(w * 0.75, 0, t * 0.7, 12))];
      case 0x307: return [solid(circle(w / 2, 0, t * 0.7, 12))];
      case 0x304: return bars([[{ x: 0, y: 0 }, { x: w, y: 0 }]]);
      case 0x306: return bars([[{ x: 0, y: h * 0.6 }, { x: 0, y: 0 }], [{ x: 0, y: 0 }, { x: w, y: 0 }], [{ x: w, y: 0 }, { x: w, y: h * 0.6 }]]);
      case 0x30a: {
        const r = Math.max(2, s * 0.9);
        return [solid(circle(w / 2, 0, r, 24)), hole(circle(w / 2, 0, Math.max(1, r - t), 24))];
      }
      case 0x30b: return bars([[{ x: 0, y: 0 }, { x: w * 0.4, y: h }], [{ x: w * 0.6, y: 0 }, { x: w, y: h }]]);
      case 0x309: return bars([[{ x: 0, y: 0 }, { x: w * 0.4, y: h * 0.6 }], [{ x: w * 0.4, y: h * 0.6 }, { x: w * 0.8, y: h * 0.25 }]]);
      case 0x30f: return bars([[{ x: 0, y: h }, { x: w * 0.35, y: 0 }], [{ x: w * 0.55, y: h }, { x: w * 0.9, y: 0 }]]);
      case 0x311: return bars([[{ x: 0, y: 0 }, { x: w * 0.2, y: h * 0.6 }], [{ x: w * 0.2, y: h * 0.6 }, { x: w * 0.8, y: h * 0.6 }], [{ x: w * 0.8, y: h * 0.6 }, { x: w, y: 0 }]]);
      case 0x313: return bars([[{ x: w * 0.6, y: 0 }, { x: w * 0.25, y: h * 0.5 }], [{ x: w * 0.25, y: h * 0.5 }, { x: w * 0.6, y: h }]]);
      case 0x314: return bars([[{ x: w * 0.4, y: 0 }, { x: w * 0.75, y: h * 0.5 }], [{ x: w * 0.75, y: h * 0.5 }, { x: w * 0.4, y: h }]]);
      case 0x31b: return bars([[{ x: 0, y: 0 }, { x: w * 0.45, y: s * 0.55 }]]);
      case 0x323: return [solid(circle(w / 2, 0, t * 0.7, 12))];
      case 0x325: {
        const r = Math.max(2, s * 0.9);
        return [solid(circle(w / 2, 0, r, 24)), hole(circle(w / 2, 0, Math.max(1, r - t), 24))];
      }
      case 0x326: return bars([[{ x: w * 0.55, y: 0 }, { x: w * 0.35, y: -h * 0.5 }]]);
      case 0x327: return bars([[{ x: w / 2, y: 0 }, { x: w / 2, y: -h * 0.6 }], [{ x: w / 2, y: -h * 0.6 }, { x: w * 0.2, y: -h * 0.9 }]]);
      case 0x328: return bars([[{ x: w * 0.7, y: 0 }, { x: w * 0.7, y: -h * 0.6 }], [{ x: w * 0.7, y: -h * 0.6 }, { x: w * 0.3, y: -h * 0.6 }]]);
      case 0x331: return bars([[{ x: 0, y: 0 }, { x: w, y: 0 }]]);
      case 0x332: return bars([[{ x: 0, y: -h * 0.15 }, { x: w, y: -h * 0.15 }]]);
      case 0x342: return bars([[{ x: 0, y: 0 }, { x: w / 2, y: h * 0.8 }], [{ x: w / 2, y: h * 0.8 }, { x: w, y: 0 }]]);
      case 0x345: return bars([[{ x: w * 0.5, y: 0 }, { x: w * 0.5, y: -h * 1.3 }]]);
      default: return [];
    }
  }

  function stemWidth(font, map) {
    const l = map.get(0x6c) || map.get(0x49);
    const b = l ? bounds(l.contours) : null;
    return b ? Math.max(4, b.xMax - b.xMin) : upmOf(font) * 0.08;
  }

  /* ---- options, base letter, draft packing ---- */

  function cleanOpts(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    return {
      gapPct: isNum(o.gapPct) ? Math.max(0, Math.min(15, o.gapPct)) : DEFAULT_GAP_PCT,
      scalePct: isNum(o.scalePct) ? Math.max(50, Math.min(200, o.scalePct)) : DEFAULT_SCALE_PCT
    };
  }

  function gapOf(font, opts) {
    return Math.max(1, Math.round(upmOf(font) * cleanOpts(opts).gapPct / 100));
  }

  /* The letter a draft was built from, for the side-by-side preview. */
  function packBase(cp, glyph) {
    if (!glyph || !isInt(cp)) return null;
    const cs = cloneContours(glyph.contours);
    if (!bounds(cs)) return null;
    return { cp: cp, ch: String.fromCodePoint(cp), contours: cs, advance: glyph.advance };
  }

  function finishDraft(cp, r) {
    const contours = cleanContours(r.contours);
    if (!contours.length) return null;
    return {
      cp: cp,
      ch: String.fromCodePoint(cp),
      name: nameFor(cp),
      method: r.method,
      note: r.note,
      advance: clampInt(r.advance, 0, ADVANCE, 600),
      contours: contours,
      base: r.base || null
    };
  }

  /* ---- the three rules ---- */

  /* An accented letter from its base outline and one, two or three marks.
   * Marks above stack in NFD order (the second goes over the first); marks
   * below stack under the base; the horn attaches at the right side near the
   * top.
   * opts: gapPct (gap between letter and marks, 3 % of the em at start),
   * scalePct (size of the drawn marks, 100 % at start), baseGlyph +
   * baseLabel + baseCp (a template letter in place of the NFD base letter),
   * markTemplate (outlines of a template letter, stretched into the box of a
   * drawn mark) + markLabel. */
  function compose(font, map, cp, opts) {
    let parts;
    try { parts = Array.from(String.fromCodePoint(cp).normalize('NFD')); } catch (err) { return null; }
    if (!isInt(cp) || parts.length < 2 || parts.length > 4) return null;
    const tpl = opts && opts.baseGlyph ? opts.baseGlyph : null;
    const base = tpl || map.get(parts[0].codePointAt(0));
    if (!base) return null;
    const bb = bounds(base.contours);
    if (!bb || bb.xMax <= bb.xMin) return null;
    const markCps = [];
    for (let i = 1; i < parts.length; i++) {
      const m = parts[i].codePointAt(0);
      if (!MARK_NAMES[m]) return null;
      markCps.push(m);
    }
    const o = cleanOpts(opts);
    const gap = gapOf(font, o);
    const bw = bb.xMax - bb.xMin;
    const s = stemWidth(font, map);
    const k = o.scalePct / 100;
    const cx = (bb.xMin + bb.xMax) / 2;
    const out = cloneContours(base.contours);
    const desc = [];
    let topY = bb.yMax + gap;
    let botY = Math.min(0, bb.yMin) - gap;
    let above = 0;
    for (let k2 = 0; k2 < markCps.length; k2++) {
      const markCp = markCps[k2];
      const below = BELOW.indexOf(markCp) >= 0;
      let markContours = null;
      let text = '';
      for (const c of MARKS[markCp] || []) {
        const mg = map.get(c);
        if (mg) {
          markContours = cloneContours(mg.contours);
          text = 'the mark ' + String.fromCodePoint(c) + ' (U+' + hex(c) + ') in this font';
          break;
        }
      }
      if (!markContours) {
        const w = bw * (markCp === HORN || below ? 0.4 : (above ? 0.36 : 0.45)) * k;
        markContours = synthMark(markCp, w, s * k);
        text = 'a drawn ' + MARK_NAMES[markCp] + ' mark';
        if (opts && Array.isArray(opts.markTemplate) && opts.markTemplate.length) {
          const mb0 = bounds(markContours);
          if (mb0) {
            markContours = fitContours(opts.markTemplate, mb0);
            text = 'a ' + MARK_NAMES[markCp] + ' mark copied from ' + (opts.markLabel || 'the mark template');
          }
        }
      }
      if (!markContours.length) return null;
      const mb = bounds(markContours);
      if (!mb) return null;
      let dx;
      let dy;
      if (markCp === HORN) {
        dx = bb.xMax - mb.xMin - gap;
        dy = (bb.yMin + (bb.yMax - bb.yMin) * 0.82) - (mb.yMin + mb.yMax) / 2;
      } else if (below) {
        dx = cx - (mb.xMin + mb.xMax) / 2;
        dy = botY - mb.yMax;
        botY = mb.yMin + dy - gap;
      } else {
        dx = cx - (mb.xMin + mb.xMax) / 2;
        dy = topY - mb.yMin;
        topY = mb.yMax + dy + gap;
        above++;
      }
      moveContours(markContours, dx, dy).forEach(function (c) { out.push(c); });
      desc.push(text);
    }
    const from = tpl && opts.baseLabel ? opts.baseLabel : parts[0];
    const note = desc.length === 1
      ? 'Built from ' + from + ' and ' + desc[0] + '. Check the mark position.'
      : 'Built from ' + from + ' and ' + desc.slice(0, -1).join(', ') + ' and ' + desc[desc.length - 1] + '. Check the mark positions.';
    const baseCp = tpl && isInt(opts.baseCp) ? opts.baseCp : parts[0].codePointAt(0);
    return { contours: out, advance: base.advance, method: 'composed', note: note, base: packBase(baseCp, map.get(baseCp)) };
  }

  /* Dotless i: the outline of i without the outline that holds its dot. */
  function dotless(map) {
    const i = map.get(0x69);
    if (!i || i.contours.length < 2) return null;
    const cs = cloneContours(i.contours);
    let idx = 0;
    let best = -Infinity;
    cs.forEach(function (c, k) {
      const b = bounds([c]);
      if (b && b.yMin > best) { best = b.yMin; idx = k; }
    });
    cs.splice(idx, 1);
    if (!cs.length) return null;
    return {
      contours: cs,
      advance: i.advance,
      method: 'dotless',
      note: 'Made from i by removing its dot.',
      base: packBase(0x69, i)
    };
  }

  /* A similar letter, copied; slashed for Ø and ø. */
  function similar(font, map, cp) {
    const srcCp = SIMILAR[cp];
    if (srcCp === undefined) return null;
    const src = map.get(srcCp);
    if (!src) return null;
    const cs = cloneContours(src.contours);
    if (SLASHED.indexOf(cp) >= 0) {
      const b = bounds(cs);
      if (b) {
        const s = Math.max(4, stemWidth(font, map) * 0.8);
        const a = { x: b.xMin - s * 0.2, y: b.yMin - s * 0.2 };
        const c = { x: b.xMax + s * 0.2, y: b.yMax + s * 0.2 };
        cs.push(solid(thickLine(a, c, s)));
      }
    }
    return {
      contours: cs,
      advance: src.advance,
      method: 'similar',
      note: 'Copied from ' + String.fromCodePoint(srcCp) + ', a similar letter. Check the shape.',
      base: packBase(srcCp, src)
    };
  }

  /* ---- Build 45: punctuation and symbols ---- */

  /* Punctuation and symbols drawn from the font's own parts: its stem width
   * (from l or I), its dot (the top outline of i or j, else a drawn circle),
   * its letters (o for rings, a inside @, S for $, c for ¢, Y for ¥) and its
   * heights. The mark size setting (scalePct) sizes every drawn shape.
   * Returns { contours, advance, src, refs } or null; src tells what the
   * shape was built from and refs are the code points of the letters used
   * (main source first). */
  function punct(font, map, cp, opts) {
    const u = upmOf(font);
    const xh = isNum(font.xHeight) && font.xHeight > 0 ? font.xHeight : u * 0.5;
    const cap = isNum(font.capHeight) && font.capHeight > 0 ? font.capHeight : u * 0.7;
    const asc = isNum(font.ascender) && font.ascender > 0 ? font.ascender : u * 0.8;
    const desc = isNum(font.descender) && font.descender < 0 ? font.descender : -u * 0.2;
    const o = cleanOpts(opts);
    const k = o.scalePct / 100;
    const E = u;
    const stemCp = map.has(0x6c) ? 0x6c : (map.has(0x49) ? 0x49 : -1);
    const thick = stemThickness(font, map);
    const s = Math.min(Math.round(E * 0.3), Math.max(4, Math.round((thick !== null ? thick : stemWidth(font, map)) * k)));
    const t = Math.max(2, Math.round(s * 0.8));
    const ax = Math.round(xh * 0.55);
    const hy = Math.round(xh * 0.62);
    const sb = Math.max(4, Math.round(s * 0.9));
    const dot = dotOf(map, xh);
    const dw = dot ? Math.max(2, Math.round(dot.w * k)) : Math.max(4, Math.round(s * 1.44));
    const dh = dot ? Math.max(2, Math.round(dot.h * k)) : Math.max(4, Math.round(s * 1.44));
    const R = dh / 2;
    const refs = [];
    const stemSrc = stemCp >= 0 ? 'the stem of ' + String.fromCodePoint(stemCp) : 'the stem width of the font';
    const dotSrc = dot ? 'the dot of ' + String.fromCodePoint(dot.cp) : 'a drawn dot';
    const useStem = function () { if (stemCp >= 0 && refs.indexOf(stemCp) < 0) refs.push(stemCp); };
    const useDot = function () { if (dot && refs.indexOf(dot.cp) < 0) refs.push(dot.cp); };

    /* Dot outlines centred at (cx, cy), sc times the normal dot size. */
    const dotAt = function (cx, cy, sc) {
      const q = sc || 1;
      if (!dot) return [solid(circle(cx, cy, Math.max(2, Math.round(s * 0.72 * q)), 24))];
      const kk = k * q;
      return dot.contours.map(function (c) {
        return c.map(function (p) {
          return { x: Math.round((p.x - dot.cx) * kk + cx), y: Math.round((p.y - dot.cy) * kk + cy), on: p.on !== false };
        });
      });
    };
    const letter = function (cps) {
      for (let i = 0; i < cps.length; i++) {
        const g = map.get(cps[i]);
        if (g && bounds(g.contours)) return g;
      }
      return null;
    };
    const useLetter = function (g) { if (refs.indexOf(g.cp) < 0) refs.push(g.cp); return String.fromCodePoint(g.cp); };
    /* A ring of the given height from o or O, else a drawn ring. */
    const ringAt = function (cx, cy, height) {
      const og = letter([0x6f, 0x4f]);
      if (og) {
        const cs = fitLetter(og.contours, height, cx, cy);
        if (cs) return { contours: cs, cp: og.cp };
      }
      const ro = height / 2;
      return { contours: [solid(circle(cx, cy, ro, 28)), hole(circle(cx, cy, Math.max(1, ro - t), 28))], cp: -1 };
    };

    let contours = null;
    let advance = 0;
    let src = '';
    const advFor = function (w) { return Math.max(1, Math.round(w + 2 * sb)); };
    const bar = function (cx, cy, w, th) { return solid(barPts(cx, cy, w, th || t)); };
    const flip = function (cs, adv) {
      return cs.map(function (c) { return c.map(function (p) { return { x: adv - p.x, y: p.y, on: p.on !== false }; }); });
    };
    const turnCs = function (cs, adv, mid) {
      return cs.map(function (c) { return c.map(function (p) { return { x: adv - p.x, y: 2 * mid - p.y, on: p.on !== false }; }); });
    };
    const tail = function (x) {
      return solid(thickLine({ x: x + s * 0.05, y: R * 0.9 }, { x: x - s * 0.5, y: -s * 1.8 }, Math.max(2, Math.round(s * 0.55))));
    };
    const hook = function (x) {
      return solid(thickLine({ x: x + s * 0.1, y: cap }, { x: x - s * 0.3, y: cap - s * 1.9 }, Math.max(2, Math.round(s * 0.6))));
    };

    switch (cp) {
      /* The dot marks: . : · and , ; ‚ „ */
      case 0x2E: case 0xB7: case 0x3A: {
        useDot();
        advance = advFor(Math.max(dw, Math.round(s), t));
        const cx = advance / 2;
        if (cp === 0xB7) contours = dotAt(cx, ax);
        else {
          contours = dotAt(cx, R);
          if (cp === 0x3A) contours = contours.concat(dotAt(cx, xh - R));
        }
        src = dotSrc + (cp === 0x3A ? ', twice' : '');
        break;
      }
      case 0x2C: case 0x201A: case 0x3B: case 0x201E: {
        useDot(); useStem();
        const two = cp === 0x201E;
        const gap = two ? Math.round(dw + s * 0.9) : 0;
        advance = advFor(Math.max(dw, Math.round(s), t) + gap);
        const cx = advance / 2;
        const xs = two ? [cx - gap / 2, cx + gap / 2] : [cx];
        contours = [];
        xs.forEach(function (x) { contours = contours.concat(dotAt(x, R), [tail(x)]); });
        if (cp === 0x3B) contours = contours.concat(dotAt(cx, xh - R));
        src = dotSrc + (cp === 0x3B || two ? ', twice' : '') + (cp === 0x3B || two ? ', and ' : ' and ') + stemSrc + (two ? ' for the tails' : ' for the tail');
        break;
      }
      case 0x2022: {
        useDot();
        advance = advFor(Math.round(dw * 1.55));
        contours = dotAt(advance / 2, Math.round(xh * 0.5), 1.55);
        src = dotSrc + ', larger';
        break;
      }
      case 0x2026: {
        useDot();
        const gap = Math.round(dw + s * 0.9);
        advance = advFor(2 * gap + dw);
        const cx = advance / 2;
        contours = [].concat(dotAt(cx - gap, R), dotAt(cx, R), dotAt(cx + gap, R));
        src = dotSrc + ', three times';
        break;
      }
      /* Exclamation marks: ! and its 180° turn ¡ */
      case 0x21: case 0xA1: {
        useStem(); useDot();
        advance = advFor(Math.max(t, dw));
        const cx = advance / 2;
        const bw = Math.max(2, Math.round(s * 0.95));
        const y0 = 2 * R + Math.max(3, Math.round(s * 0.5));
        contours = [solid([{ x: cx - bw / 2, y: y0 }, { x: cx - bw * 0.4, y: cap }, { x: cx + bw * 0.4, y: cap }, { x: cx + bw / 2, y: y0 }])].concat(dotAt(cx, R));
        if (cp === 0xA1) contours = turnCs(contours, advance, cap / 2);
        src = stemSrc + ' and ' + dotSrc;
        break;
      }
      /* Question marks: ? and its 180° turn ¿ */
      case 0x3F: case 0xBF: {
        useStem(); useDot();
        advance = advFor(Math.max(Math.round(E * 0.42 * k), dw));
        const cx = advance / 2;
        const hw = Math.max(3, Math.round(E * 0.21 * k));
        const ry = Math.round(cap * 0.2);
        const cy = cap - ry;
        const bot = Math.max(2 * R + Math.round(s * 0.7), Math.round(cap * 0.36));
        const pts = arcPts(cx, cy, hw, ry, Math.PI, 0, 10).concat([
          { x: cx + Math.round(hw * 0.62), y: Math.round(cy - ry * 0.62) },
          { x: cx + Math.round(hw * 0.18), y: Math.round(cy - ry * 1.25) },
          { x: cx, y: bot }
        ]);
        contours = [stroke(pts, t)].concat(dotAt(cx, R));
        if (cp === 0xBF) contours = turnCs(contours, advance, cap / 2);
        src = stemSrc + ' and ' + dotSrc;
        break;
      }
      /* Quotes: ' ’ ′ (blob at the top, tail down-left), ‘ (turned 180°), " ” ″ and “ */
      case 0x27: case 0x2019: case 0x2032: case 0x2018: {
        useStem();
        advance = advFor(Math.max(t, Math.round(s * 0.8)));
        const cx = advance / 2;
        contours = [hook(cx)];
        if (cp === 0x2018) contours = turnCs(contours, advance, cap - s * 0.95);
        src = stemSrc + (cp === 0x2018 ? ', turned 180°' : '');
        break;
      }
      case 0x22: case 0x201D: case 0x2033: case 0x201C: {
        useStem();
        const gap = Math.round(s * 1.15);
        advance = advFor(gap + Math.round(s * 0.8));
        const cx = advance / 2;
        contours = [hook(cx - gap / 2), hook(cx + gap / 2)];
        if (cp === 0x201C) contours = turnCs(contours, advance, cap - s * 0.95);
        src = stemSrc + ', twice' + (cp === 0x201C ? ', turned 180°' : '');
        break;
      }
      /* Accents: ` ´ ¨ ¸ */
      case 0x60: case 0xB4: {
        useStem();
        advance = advFor(Math.max(Math.round(E * 0.28 * k), t));
        const cx = advance / 2;
        let cs = [solid(thickLine({ x: cx - s * 0.35, y: asc - s * 1.3 }, { x: cx + s * 0.35, y: asc }, t))];
        if (cp === 0x60) cs = flip(cs, advance);
        contours = cs;
        src = stemSrc + (cp === 0x60 ? ', mirrored' : '');
        break;
      }
      case 0xA8: {
        useDot();
        const gap = Math.round(dw + s * 0.45);
        advance = advFor(gap + dw);
        const cx = advance / 2;
        contours = dotAt(cx - gap / 2, asc - R).concat(dotAt(cx + gap / 2, asc - R));
        src = dotSrc + ', twice';
        break;
      }
      case 0xB8: {
        useStem();
        advance = advFor(Math.max(dw, Math.round(s), t));
        const cx = advance / 2;
        contours = [stroke([{ x: cx + s * 0.1, y: 0 }, { x: cx + s * 0.04, y: -s * 1.3 }, { x: cx - s * 0.42, y: -s * 2.1 }], Math.max(2, Math.round(s * 0.65)))];
        src = stemSrc;
        break;
      }
      /* Bars and dashes: - ‐ ‑ ‒ – — ― − _ ‾ ¯ */
      case 0x2D: case 0x2010: case 0x2011: {
        useStem();
        const w = Math.max(t, Math.round(E * 0.28 * k));
        advance = advFor(w);
        contours = [bar(advance / 2, hy, w)];
        src = stemSrc + ', as a bar';
        break;
      }
      case 0x2012: case 0x2013: {
        useStem();
        const w = Math.max(t, Math.round(E * 0.5 * k));
        advance = advFor(w);
        contours = [bar(advance / 2, hy, w)];
        src = stemSrc + ', as a bar';
        break;
      }
      case 0x2014: case 0x2015: {
        useStem();
        advance = Math.max(t, Math.round(E * k));
        contours = [bar(advance / 2, hy, Math.max(t, advance - Math.round(E * 0.08 * k)))];
        src = stemSrc + ', as a bar as wide as the em';
        break;
      }
      case 0x2212: {
        useStem();
        advance = Math.max(t, Math.round(E * 0.56 * k));
        contours = [bar(advance / 2, ax, Math.min(advance, Math.max(t, Math.round(E * 0.5 * k))))];
        src = stemSrc + ', as a bar';
        break;
      }
      case 0x5F: {
        useStem();
        const w = Math.max(t, Math.round(E * 0.5 * k));
        advance = advFor(w);
        contours = [bar(advance / 2, Math.round(desc * 0.4), w)];
        src = stemSrc + ', as a low bar';
        break;
      }
      case 0x203E: case 0xAF: {
        useStem();
        const w = Math.max(t, Math.round(E * (cp === 0x203E ? 0.5 : 0.4) * k));
        advance = advFor(w);
        contours = [bar(advance / 2, cap, w)];
        src = stemSrc + ', as a high bar';
        break;
      }
      /* Math signs: * + = ± × ÷ ¬ # % ^ ~ */
      case 0x2A: {
        useStem();
        const L = Math.round(E * 0.4 * k);
        const cy = cap - Math.round(E * 0.08 * k);
        advance = advFor(Math.round(L * 0.9));
        const cx = advance / 2;
        const th = Math.max(2, Math.round(s * 0.6));
        contours = [0, Math.PI / 3, Math.PI * 2 / 3].map(function (a) {
          const dx = Math.cos(a) * L / 2;
          const dy = Math.sin(a) * L / 2;
          return solid(thickLine({ x: cx - dx, y: cy - dy }, { x: cx + dx, y: cy + dy }, th));
        });
        src = stemSrc + ', three times';
        break;
      }
      case 0x2B: case 0x3D: case 0xB1: {
        useStem();
        const w = Math.max(t, Math.round(E * 0.46 * k));
        advance = advFor(w);
        const cx = advance / 2;
        const off = Math.round(E * 0.075 * k);
        const cy = cp === 0xB1 ? ax + Math.round(E * 0.06 * k) : ax;
        contours = [];
        if (cp === 0x2B || cp === 0xB1) {
          contours.push(bar(cx, cy, w), solid(barPts(cx, cy, t, w)));
        } else {
          contours.push(bar(cx, ax + off, w), bar(cx, ax - off, w));
        }
        if (cp === 0xB1) contours.push(bar(cx, ax - Math.round(E * 0.22 * k), w));
        src = stemSrc + (cp === 0x3D ? ', twice' : (cp === 0xB1 ? ', with a bar below' : ', twice'));
        break;
      }
      case 0xD7: {
        useStem();
        const half = Math.max(t, Math.round(E * 0.19 * k));
        advance = advFor(half * 2);
        const cx = advance / 2;
        contours = [
          solid(thickLine({ x: cx - half, y: ax - half }, { x: cx + half, y: ax + half }, t)),
          solid(thickLine({ x: cx - half, y: ax + half }, { x: cx + half, y: ax - half }, t))
        ];
        src = stemSrc + ', twice';
        break;
      }
      case 0xF7: {
        useStem(); useDot();
        const w = Math.max(t, Math.round(E * 0.46 * k));
        advance = advFor(w);
        const cx = advance / 2;
        const dy = Math.round(E * 0.17 * k);
        contours = [bar(cx, ax, w)].concat(dotAt(cx, ax + dy), dotAt(cx, ax - dy));
        src = stemSrc + ' and ' + dotSrc + ', twice';
        break;
      }
      case 0xAC: {
        useStem();
        const w = Math.max(t, Math.round(E * 0.5 * k));
        advance = advFor(w);
        const cx = advance / 2;
        const h = Math.round(E * 0.22 * k);
        const xr = cx + w / 2;
        contours = [bar(cx, ax, w), solid([{ x: xr - t, y: ax - h }, { x: xr, y: ax - h }, { x: xr, y: ax + t / 2 }, { x: xr - t, y: ax + t / 2 }])];
        src = stemSrc;
        break;
      }
      case 0x23: {
        useStem();
        const w = Math.max(t, Math.round(E * 0.46 * k));
        const h2 = Math.max(2, Math.round(E * 0.1 * k));
        advance = advFor(w);
        const cx = advance / 2;
        const yb = Math.round(E * 0.04 * k);
        const yt = Math.round(cap + E * 0.02 * k);
        contours = [
          solid(thickLine({ x: cx - h2 * 1.22, y: yb }, { x: cx - h2 * 0.78, y: yt }, t)),
          solid(thickLine({ x: cx + h2 * 0.78, y: yb }, { x: cx + h2 * 1.22, y: yt }, t)),
          bar(cx, Math.round(xh * 0.52), w),
          bar(cx, Math.round(xh * 0.92), w)
        ];
        src = stemSrc + ', four times';
        break;
      }
      case 0x25: {
        useStem();
        const rh = Math.round(E * 0.22 * k);
        const w = Math.max(t, Math.round(E * 0.62 * k));
        advance = advFor(w);
        const cx = advance / 2;
        const ringA = ringAt(cx - Math.round(E * 0.19 * k), cap - rh / 2, rh);
        const ringB = ringAt(cx + Math.round(E * 0.19 * k), rh / 2, rh);
        if (ringA.cp >= 0 && refs.indexOf(ringA.cp) < 0) refs.push(ringA.cp);
        contours = ringA.contours.concat(ringB.contours, [solid(thickLine({ x: cx - Math.round(E * 0.27 * k), y: Math.round(E * 0.02 * k) }, { x: cx + Math.round(E * 0.27 * k), y: cap - Math.round(E * 0.02 * k) }, t))]);
        src = (ringA.cp >= 0 ? 'the letter ' + String.fromCodePoint(ringA.cp) + ', twice, and ' : 'two drawn rings and ') + stemSrc + ' for the slash';
        break;
      }
      case 0x5E: {
        useStem();
        const w2 = Math.max(2, Math.round(E * 0.2 * k));
        const h = Math.round(E * 0.34 * k);
        advance = advFor(w2 * 2);
        const cx = advance / 2;
        contours = [stroke([{ x: cx - w2, y: cap - h }, { x: cx, y: cap }, { x: cx + w2, y: cap - h }], t)];
        src = stemSrc + ', twice';
        break;
      }
      case 0x7E: {
        useStem();
        const w = Math.round(E * 0.46 * k);
        const A = Math.round(E * 0.06 * k);
        advance = advFor(w);
        const cx = advance / 2;
        const pts = [];
        for (let i = 0; i <= 12; i++) {
          pts.push({ x: cx - w / 2 + w * i / 12, y: ax + A * Math.sin(Math.PI * 2 * i / 12) });
        }
        contours = [stroke(pts, t)];
        src = stemSrc;
        break;
      }
      case 0xB0: {
        const rh = Math.round(E * 0.24 * k);
        advance = advFor(Math.round(rh * 1.2));
        const cx = advance / 2;
        const ring = ringAt(cx, cap - rh / 2, rh);
        if (ring.cp >= 0) refs.push(ring.cp);
        contours = ring.contours;
        src = ring.cp >= 0 ? 'the letter ' + String.fromCodePoint(ring.cp) + ', scaled down' : 'a drawn ring, the width of the stem';
        break;
      }
      /* Letters with a sign: $ ¢ ¥ @ */
      case 0x24: {
        const g = letter([0x53, 0x73]);
        if (!g) return null;
        const ch = useLetter(g);
        useStem();
        contours = cloneContours(g.contours).concat([solid(barPts(g.advance / 2, cap / 2, t, Math.round(cap + E * 0.14 * k)))]);
        advance = g.advance;
        src = 'the letter ' + ch + ' and ' + stemSrc + ' for the bar';
        break;
      }
      case 0xA2: {
        const g = letter([0x63, 0x43]);
        if (!g) return null;
        const ch = useLetter(g);
        useStem();
        contours = cloneContours(g.contours).concat([solid(barPts(g.advance / 2, (cap - Math.round(E * 0.05 * k)) / 2, t, Math.round(cap + E * 0.16 * k)))]);
        advance = g.advance;
        src = 'the letter ' + ch + ' and ' + stemSrc + ' for the bar';
        break;
      }
      case 0xA5: {
        const g = letter([0x59, 0x79]);
        if (!g) return null;
        const ch = useLetter(g);
        useStem();
        const bw = Math.max(t, Math.round(E * 0.44 * k));
        const by = Math.round(xh * 0.62);
        contours = cloneContours(g.contours).concat([bar(g.advance / 2, by, bw), bar(g.advance / 2, by - Math.round(E * 0.13 * k), bw)]);
        advance = g.advance;
        src = 'the letter ' + ch + ' and two bars from ' + stemSrc;
        break;
      }
      case 0x40: {
        const og = letter([0x6f, 0x4f]);
        const ag = letter([0x61]);
        if (!og || !ag) return null;
        const oh = Math.round(E * 0.72 * k);
        const ah = Math.round(E * 0.36 * k);
        const probe = bounds(fitLetter(og.contours, oh, 0, 0));
        if (!probe) return null;
        advance = advFor(probe.xMax - probe.xMin);
        const cx = advance / 2;
        const cy = Math.round(E * 0.34 * k);
        contours = fitLetter(og.contours, oh, cx, cy).concat(fitLetter(ag.contours, ah, cx, cy));
        useLetter(og); useLetter(ag);
        src = 'the letters ' + String.fromCodePoint(og.cp) + ' and ' + String.fromCodePoint(ag.cp);
        break;
      }
      /* Lines and brackets: | ¦ / \ ( ) [ ] { } < > ‹ › « » */
      case 0x7C: case 0xA6: {
        useStem();
        advance = advFor(Math.round(s * 1.6));
        const cx = advance / 2;
        if (cp === 0x7C) {
          contours = [solid(rectPts(cx - t / 2, Math.round(desc * 0.75), cx + t / 2, Math.round(asc * 0.9)))];
        } else {
          const gapH = Math.max(2, Math.round(E * 0.035));
          contours = [
            solid(rectPts(cx - t / 2, Math.round(desc * 0.5), cx + t / 2, -gapH)),
            solid(rectPts(cx - t / 2, gapH, cx + t / 2, Math.round(asc * 0.8)))
          ];
        }
        src = stemSrc;
        break;
      }
      case 0x2F: case 0x2044: case 0x5C: {
        useStem();
        advance = advFor(Math.max(t, Math.round(E * 0.34 * k)));
        const cx = advance / 2;
        const hw = Math.max(1, Math.round(E * 0.16 * k));
        const yb = Math.round(desc * 0.8);
        const yt = Math.round(cap + E * 0.04 * k);
        contours = cp === 0x5C
          ? [solid(thickLine({ x: cx - hw, y: yt }, { x: cx + hw, y: yb }, t))]
          : [solid(thickLine({ x: cx - hw, y: yb }, { x: cx + hw, y: yt }, t))];
        src = stemSrc;
        break;
      }
      case 0x28: case 0x29: {
        useStem();
        const rx = Math.max(4, Math.round(E * 0.16 * k));
        const top = Math.round(cap + E * 0.03 * k);
        const bot = Math.round(desc * 0.9);
        const mid = (top + bot) / 2;
        const ry = (top - bot) / 2;
        advance = advFor(rx + Math.round(E * 0.06 * k));
        const cx = advance / 2;
        let cs = [stroke(arcPts(cx + rx * 0.55, mid, rx, ry, Math.PI / 2, Math.PI * 1.5, 12), t)];
        if (cp === 0x29) cs = flip(cs, advance);
        contours = cs;
        src = stemSrc;
        break;
      }
      case 0x5B: case 0x5D: {
        useStem();
        const w2 = Math.max(2, Math.round(E * 0.15 * k));
        const top = Math.round(cap + E * 0.04 * k);
        const bot = Math.round(desc * 0.4);
        advance = advFor(w2 * 2);
        const cx = advance / 2;
        let cs = [stroke([{ x: cx + w2, y: top }, { x: cx - w2, y: top }, { x: cx - w2, y: bot }, { x: cx + w2, y: bot }], t)];
        if (cp === 0x5D) cs = flip(cs, advance);
        contours = cs;
        src = stemSrc;
        break;
      }
      case 0x7B: case 0x7D: {
        useStem();
        const r = Math.max(4, Math.round(E * 0.13 * k));
        const top = Math.round(cap + E * 0.04 * k);
        const bot = Math.round(desc * 0.6);
        const mid = Math.round((top + bot) / 2);
        advance = advFor(Math.max(t, Math.round(E * 0.3 * k)));
        const cx = advance / 2;
        const pts = [];
        const add = function (list) { list.forEach(function (p, i) { if (!(pts.length && i === 0)) pts.push(p); }); };
        add(arcPts(cx + r, top - r, r, r, Math.PI / 2, Math.PI, 4));
        pts.push({ x: cx, y: mid + r });
        add(arcPts(cx - r, mid + r, r, r, 0, -Math.PI / 2, 4));
        add(arcPts(cx - r, mid - r, r, r, Math.PI / 2, 0, 4));
        pts.push({ x: cx, y: bot + r });
        add(arcPts(cx + r, bot + r, r, r, Math.PI, Math.PI / 2, 4));
        let cs = [stroke(pts, t)];
        if (cp === 0x7D) cs = flip(cs, advance);
        contours = cs;
        src = stemSrc;
        break;
      }
      case 0x3C: case 0x3E: {
        useStem();
        const w2 = Math.max(2, Math.round(E * 0.2 * k));
        const h2 = Math.round(E * 0.25 * k);
        advance = advFor(w2 * 2);
        const cx = advance / 2;
        let cs = [stroke([{ x: cx + w2, y: ax + h2 }, { x: cx - w2, y: ax }, { x: cx + w2, y: ax - h2 }], t)];
        if (cp === 0x3E) cs = flip(cs, advance);
        contours = cs;
        src = stemSrc;
        break;
      }
      case 0x2039: case 0x203A: {
        useStem();
        const w2 = Math.max(2, Math.round(E * 0.1 * k));
        const h2 = Math.round(E * 0.2 * k);
        advance = advFor(w2 * 2 + Math.round(E * 0.04 * k));
        const cx = advance / 2;
        let cs = [stroke([{ x: cx + w2, y: ax + h2 }, { x: cx - w2, y: ax }, { x: cx + w2, y: ax - h2 }], t)];
        if (cp === 0x203A) cs = flip(cs, advance);
        contours = cs;
        src = stemSrc;
        break;
      }
      case 0xAB: case 0xBB: {
        useStem();
        const w2 = Math.max(2, Math.round(E * 0.09 * k));
        const h2 = Math.round(E * 0.2 * k);
        const dx = Math.round(E * 0.21 * k);
        advance = advFor(2 * w2 + dx + Math.round(E * 0.04 * k));
        const cx = advance / 2;
        const chev = function (x) { return stroke([{ x: x + w2, y: ax + h2 }, { x: x - w2, y: ax }, { x: x + w2, y: ax - h2 }], t); };
        let cs = [chev(cx - dx / 2), chev(cx + dx / 2)];
        if (cp === 0xBB) cs = flip(cs, advance);
        contours = cs;
        src = stemSrc + ', twice';
        break;
      }
      default: return null;
    }
    if (!contours || !contours.length || !bounds(contours)) return null;
    return { contours: contours, advance: Math.max(1, Math.round(advance)), src: src, refs: refs };
  }

  /* The punctuation rule as a draft body: the shape from punct(), turned or
   * mirrored when opts.direction asks for it. */
  function punctRule(font, map, cp, opts) {
    if (!font || !isInt(cp)) return null;
    const r = punct(font, map, cp, opts);
    if (!r) return null;
    const o = opts && typeof opts === 'object' ? opts : {};
    const dir = DIRECTIONS.indexOf(o.direction) >= 0 ? o.direction : 'none';
    let cs = r.contours;
    let word = '';
    if (dir !== 'none') {
      const b = bounds(cs);
      if (!b) return null;
      cs = transformContours(cs, dir, b);
      word = dir === 'flipH' ? ' mirrored left-right' : dir === 'flipV' ? ' mirrored top-bottom' : ' turned 180°';
    }
    const base = r.refs.length ? packBase(r.refs[0], map.get(r.refs[0])) : null;
    return {
      contours: cs,
      advance: r.advance,
      method: 'punct',
      note: 'Built from ' + r.src + word + '. Check the shape.',
      base: base
    };
  }

  function draftWith(font, map, cp, opts) {
    let r = null;
    if (cp === 0x131) r = dotless(map);
    if (!r) r = compose(font, map, cp, opts);
    if (!r) r = similar(font, map, cp);
    if (!r) r = punctRule(font, map, cp, opts);
    if (!r) return null;
    return finishDraft(cp, r);
  }

  /* One draft for a character, or null when no rule applies. It does not
   * look at what the font has: plan() and missingList() do that. opts:
   * { gapPct, scalePct }. */
  function draft(font, cp, opts) {
    if (!font || !isInt(cp) || cp < 0 || cp > 0x10ffff) return null;
    return draftWith(font, outlineMap(font), cp, opts);
  }

  /* Drafts for the missing characters of the chosen sets. opts.limit caps
   * the drafts (whole units from 0 to MAX_DRAFTS; MAX_DRAFTS by default);
   * opts.gapPct and opts.scalePct set the mark gap and the size of drawn
   * marks. Returns { drafts, missing, made, leftOut }: missing is the number
   * of characters the sets lack, made the number that have a draft, and
   * leftOut the drafts beyond the limit. */
  function plan(font, setIds, opts) {
    const limit = opts && isInt(opts.limit) ? Math.max(0, Math.min(MAX_DRAFTS, opts.limit)) : MAX_DRAFTS;
    const miss = missingList(font, setIds);
    const map = outlineMap(font);
    const drafts = [];
    let made = 0;
    miss.forEach(function (cp) {
      const d = draftWith(font, map, cp, opts);
      if (!d) return;
      made++;
      if (drafts.length < limit) drafts.push(d);
    });
    return { drafts: drafts, missing: miss.length, made: made, leftOut: made - drafts.length };
  }

  /* ---- make or redo one character (Build 43) ---- */

  /* The base letter that the automatic rule would use for a character (the
   * NFD base letter, i for dotless i, the similar letter), or null. */
  function defaultTemplate(font, cp) {
    if (!font || !isInt(cp) || cp < 0 || cp > 0x10ffff) return null;
    let parts;
    try { parts = Array.from(String.fromCodePoint(cp).normalize('NFD')); } catch (err) { return null; }
    if (parts.length >= 2) return parts[0].codePointAt(0);
    if (cp === 0x131) return 0x69;
    if (SIMILAR[cp] !== undefined) return SIMILAR[cp];
    return null;
  }

  /* Letters of the font that have an outline, sorted by code point: the
   * choices for a template or a mark template. */
  function templates(font) {
    const out = [];
    outlineMap(font).forEach(function (g, cp) {
      if (!bounds(g.contours)) return;
      out.push({ cp: cp, ch: String.fromCodePoint(cp), name: nameFor(cp), advance: g.advance });
    });
    return out.sort(function (a, b) { return a.cp - b.cp; });
  }

  /* Make or redo one character from a template. req: { cp, template,
   * markTemplate, direction, gapPct, scalePct }:
   *   - cp: the character to make (any code point, missing or present);
   *   - template: code point of the letter whose outline is the base (null:
   *     the automatic base letter, see defaultTemplate);
   *   - markTemplate: code point of a letter whose outline is stretched into
   *     the place of each drawn mark (null: the font's mark or a drawn mark);
   *   - direction: 'none', 'flipH' (mirror left-right), 'flipV' (mirror
   *     top-bottom) or 'rot180' (turn 180°), applied to the base outline.
   * A character with no marks in its NFD form is a copy of the base outline.
   * Returns one draft or null (no base letter, or a mark with no rule). */
  function custom(font, req) {
    if (!font || !req || !isInt(req.cp) || req.cp < 0 || req.cp > 0x10ffff) return null;
    const cp = req.cp;
    const map = outlineMap(font);
    let parts;
    try { parts = Array.from(String.fromCodePoint(cp).normalize('NFD')); } catch (err) { return null; }
    const direction = DIRECTIONS.indexOf(req.direction) >= 0 ? req.direction : 'none';
    const dirWord = direction === 'flipH' ? 'mirrored left-right' : direction === 'flipV' ? 'mirrored top-bottom' : direction === 'rot180' ? 'turned 180°' : '';
    const autoCp = defaultTemplate(font, cp);
    const tplCp = isInt(req.template) ? req.template : null;
    const baseCp = tplCp !== null ? tplCp : autoCp;
    if (baseCp === null) {
      /* A punctuation mark or symbol with no template: the punctuation rule,
       * with the direction applied to the drawn shape. */
      if (tplCp === null && parts.length < 2 && PUNCT_CPS.indexOf(cp) >= 0) {
        const po = cleanOpts(req);
        po.direction = direction;
        const pr = punctRule(font, map, cp, po);
        return pr ? finishDraft(cp, pr) : null;
      }
      return null;
    }
    const baseGlyph = map.get(baseCp);
    if (!baseGlyph) return null;
    const baseBox = bounds(baseGlyph.contours);
    if (!baseBox) return null;
    const turned = transformContours(baseGlyph.contours, direction, baseBox);
    const from = (tplCp !== null && tplCp !== autoCp ? String.fromCodePoint(tplCp) + ' (template)' : String.fromCodePoint(baseCp)) +
      (dirWord ? ' ' + dirWord : '');
    let r = null;
    if (parts.length >= 2) {
      const o = cleanOpts(req);
      o.baseGlyph = { contours: turned, advance: baseGlyph.advance };
      o.baseLabel = from;
      o.baseCp = baseCp;
      if (isInt(req.markTemplate)) {
        const mg = map.get(req.markTemplate);
        if (mg && bounds(mg.contours)) {
          o.markTemplate = mg.contours;
          o.markLabel = String.fromCodePoint(req.markTemplate) + ' (template)';
        }
      }
      r = compose(font, map, cp, o);
    } else {
      r = { contours: turned, advance: baseGlyph.advance, method: 'custom', note: 'Copied from ' + from + '. Check the shape.' };
    }
    if (!r) return null;
    r.base = packBase(baseCp, baseGlyph);
    r.method = r.method || 'custom';
    return finishDraft(cp, r);
  }

  /* Every code point that matters to a draft: the sets, the base letters of
   * an accented letter, the spacing marks, the similar letters and the
   * letters the punctuation rule can use. A host can build a small font
   * view from these alone. */
  function sourceCps() {
    const set = new Set();
    SETS.forEach(function (s) {
      cpsOf(s).forEach(function (cp) { set.add(cp); });
    });
    set.add(0x69); set.add(0x6c); set.add(0x49);
    // Build 45: the dot of j, and o, a, S, c, Y for punctuation and symbols.
    [0x6a, 0x4f, 0x6f, 0x61, 0x53, 0x73, 0x63, 0x43, 0x59, 0x79].forEach(function (cp) { set.add(cp); });
    Object.keys(MARKS).forEach(function (k) { MARKS[k].forEach(function (c) { set.add(c); }); });
    Object.keys(SIMILAR).forEach(function (k) { set.add(Number(k)); set.add(SIMILAR[k]); });
    Array.from(set).forEach(function (cp) {
      let parts;
      try { parts = Array.from(String.fromCodePoint(cp).normalize('NFD')); } catch (err) { return; }
      parts.forEach(function (ch) { set.add(ch.codePointAt(0)); });
    });
    return Array.from(set).sort(function (a, b) { return a - b; });
  }
  const SOURCE_CPS = sourceCps();

  return {
    SETS: SETS,
    MARKS: MARKS,
    MARK_NAMES: MARK_NAMES,
    BELOW: BELOW,
    SIMILAR: SIMILAR,
    DIRECTIONS: DIRECTIONS,
    MAX_DRAFTS: MAX_DRAFTS,
    PUNCT: PUNCT_CPS,
    isPunct: function (cp) { return PUNCT_CPS.indexOf(cp) >= 0; },
    DEFAULT_GAP_PCT: DEFAULT_GAP_PCT,
    DEFAULT_SCALE_PCT: DEFAULT_SCALE_PCT,
    SOURCE_CPS: SOURCE_CPS,
    nameFor: nameFor,
    coverage: coverage,
    missing: missingList,
    draft: draft,
    plan: plan,
    defaultTemplate: defaultTemplate,
    templates: templates,
    custom: custom
  };
});
