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
 * Three automatic rules, in this order:
 *   - dotless i (U+0131) is made from i by removing its dot outline;
 *   - an accented letter is built from its base letter (NFD) and its
 *     combining marks (one, two or three): the mark outline of this font
 *     when it has one (for example U+00B4 for acute), else a simple drawn
 *     mark; a second mark above goes over the first, a mark below goes under
 *     the base letter, and a horn sits at the right side near the top;
 *   - a few letters are copied from a similar letter (Ø and ø from O and o,
 *     with a slash; Æ from A; Ð from D; and so on).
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
  /* The twelve sets hold 1,776 characters together, so the cap never trims a
   * full list; a host can pass a smaller limit (the studio passes the free
   * glyph slots). */
  const MAX_DRAFTS = 1800;
  const DEFAULT_UPM = 1000;
  const MAX_NODES = 2048;
  const MAX_CONTOURS = 128;
  const DEFAULT_GAP_PCT = 3;
  const DEFAULT_SCALE_PCT = 100;
  const DIRECTIONS = ['none', 'flipH', 'flipV', 'rot180'];

  /* The character sets that can be drafted, in Unicode order. Ranges are
   * inclusive. */
  const SETS = [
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

  /* [{ id, label, total, missing }] for the chosen sets (all sets by default). */
  function coverage(font, setIds) {
    const have = cpSet(font);
    return setsFor(setIds).map(function (s) {
      let total = 0;
      let missing = 0;
      s.ranges.forEach(function (r) {
        for (let cp = r[0]; cp <= r[1]; cp++) {
          total++;
          if (!have.has(cp)) missing++;
        }
      });
      return { id: s.id, label: s.label, total: total, missing: missing };
    });
  }

  /* Sorted code points of the chosen sets that the font has no glyph for. */
  function missingList(font, setIds) {
    const have = cpSet(font);
    const out = [];
    setsFor(setIds).forEach(function (s) {
      s.ranges.forEach(function (r) {
        for (let cp = r[0]; cp <= r[1]; cp++) if (!have.has(cp)) out.push(cp);
      });
    });
    return out.sort(function (a, b) { return a - b; });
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

  function draftWith(font, map, cp, opts) {
    let r = null;
    if (cp === 0x131) r = dotless(map);
    if (!r) r = compose(font, map, cp, opts);
    if (!r) r = similar(font, map, cp);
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
    if (baseCp === null) return null;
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
   * an accented letter, the spacing marks, and the similar letters. A host
   * can build a small font view from these alone. */
  function sourceCps() {
    const set = new Set();
    SETS.forEach(function (s) {
      s.ranges.forEach(function (r) { for (let cp = r[0]; cp <= r[1]; cp++) set.add(cp); });
    });
    set.add(0x69); set.add(0x6c); set.add(0x49);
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
