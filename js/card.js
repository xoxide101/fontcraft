/* FontCraft — the card for the art layer (js/card.js).
 *
 * Build 34: the second art style. It puts a card behind the letter: a frame
 * (a ring with a hole), a pattern inside it (stripes, dots or checks) and
 * the letter on top. The card is built from the bounds of the outlines: the
 * inner rectangle is the bounds plus the pad, the frame sits outside it, and
 * the corners are rounded.
 *
 * The result is a list of closed, filled paths in font units:
 *   [{ closed: true, fill: true, points: [{ x, y }] }]
 * ready for the art layer of a glyph (Model.cleanArt keeps them). Nothing
 * here reads or changes the outlines of the character.
 *
 * Browser: window.FontCraftCard.  Node: require('./js/card.js').
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FontCraftCard = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* Options: pad (space between the outlines and the inner edge of the
   * frame, font units), radius (outer corner radius, font units), border
   * (frame width, font units; 0 = no frame) and pattern ('none', 'stripes',
   * 'dots', 'checks'). */
  const DEFAULTS = { pad: 80, radius: 60, border: 24, pattern: 'stripes' };
  const LIMITS = { pad: [0, 300], radius: [0, 240], border: [0, 80] };
  const PATTERNS = ['none', 'stripes', 'dots', 'checks'];

  const ARC_STEPS = 5;      // samples for each rounded corner
  const COORD = 16384;      // the coordinate limit of a font unit
  const CELLS = 96;         // most pattern cells in a card (keeps paths under the stroke limit)

  function int(value, lo, hi, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(lo, Math.min(hi, Math.round(n)));
  }

  function cleanOptions(options) {
    const o = options && typeof options === 'object' && !Array.isArray(options) ? options : {};
    return {
      pad: int(o.pad, LIMITS.pad[0], LIMITS.pad[1], DEFAULTS.pad),
      radius: int(o.radius, LIMITS.radius[0], LIMITS.radius[1], DEFAULTS.radius),
      border: int(o.border, LIMITS.border[0], LIMITS.border[1], DEFAULTS.border),
      pattern: PATTERNS.indexOf(o.pattern) >= 0 ? o.pattern : DEFAULTS.pattern
    };
  }

  function clampX(v) {
    return Math.max(-COORD, Math.min(COORD, Math.round(v)));
  }

  function cleanLoop(loop) {
    const out = [];
    for (const p of loop) {
      const q = { x: clampX(p.x), y: clampX(p.y) };
      const last = out[out.length - 1];
      if (last && last.x === q.x && last.y === q.y) continue;
      out.push(q);
    }
    if (out.length > 1) {
      const a = out[0];
      const b = out[out.length - 1];
      if (a.x === b.x && a.y === b.y) out.pop();
    }
    return out;
  }

  function area(loop) {
    let s = 0;
    for (let i = 0; i < loop.length; i++) {
      const p = loop[i];
      const q = loop[(i + 1) % loop.length];
      s += p.x * q.y - q.x * p.y;
    }
    return s / 2;
  }

  function filled(points) {
    const loop = cleanLoop(points);
    if (loop.length < 3) return null;
    if (Math.abs(area(loop)) < 2) return null;
    return { closed: true, fill: true, points: loop };
  }

  /* A rounded rectangle as a closed loop (counter-clockwise in font units;
   * a radius of 0 gives four corners). reverse gives the hole (clockwise),
   * so an outer loop and its hole fill as one ring. */
  function roundedRect(x0, y0, x1, y1, r, reverse) {
    const lo = Math.min(x0, x1);
    const hi = Math.max(x0, x1);
    const bot = Math.min(y0, y1);
    const top = Math.max(y0, y1);
    const rad = Math.max(0, Math.min(Math.round(r), Math.floor((hi - lo) / 2), Math.floor((top - bot) / 2)));
    const out = [];
    if (rad < 1) {
      out.push({ x: lo, y: bot }, { x: hi, y: bot }, { x: hi, y: top }, { x: lo, y: top });
    } else {
      const arc = function (cx, cy, a0, a1) {
        for (let i = 0; i <= ARC_STEPS; i++) {
          const a = a0 + (a1 - a0) * (i / ARC_STEPS);
          out.push({ x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad });
        }
      };
      arc(lo + rad, bot + rad, Math.PI, Math.PI * 1.5);       // left edge down to the bottom edge
      arc(hi - rad, bot + rad, Math.PI * 1.5, Math.PI * 2);   // bottom edge to the right edge
      arc(hi - rad, top - rad, 0, Math.PI * 0.5);             // right edge up to the top edge
      arc(lo + rad, top - rad, Math.PI * 0.5, Math.PI);       // top edge left to the left edge
    }
    const loop = cleanLoop(out);
    if (reverse) loop.reverse();
    return loop;
  }

  /* How far a point at height y is from the straight side of a rounded
   * rectangle: 0 in the straight part, up to r at the top and bottom edges. */
  function insetAt(rect, r, y) {
    if (r < 1) return 0;
    const d = Math.min(y - rect.y0, rect.y1 - y);
    if (d >= r) return 0;
    const gap = r - Math.max(0, d);
    return r - Math.sqrt(Math.max(0, r * r - gap * gap));
  }

  /* True when (x, y) is inside the rounded rectangle with a margin m. */
  function insideRounded(rect, r, x, y, m) {
    if (x < rect.x0 + m || x > rect.x1 - m || y < rect.y0 + m || y > rect.y1 - m) return false;
    if (r < 1) return true;
    const dx = Math.max(rect.x0 + r - x, 0, x - (rect.x1 - r));
    const dy = Math.max(rect.y0 + r - y, 0, y - (rect.y1 - r));
    return Math.hypot(dx, dy) <= r - m;
  }

  /* The pattern shapes inside an inner rectangle: horizontal bars (stripes),
   * a grid of round dots, or a gingham board of squares (checks). Every shape
   * is cut to the rounded inner rectangle. */
  function patternPaths(rect, r, pattern) {
    const out = [];
    if (pattern === 'none') return out;
    const w = rect.x1 - rect.x0;
    const h = rect.y1 - rect.y0;
    if (!(w >= 40) || !(h >= 40)) return out;
    const cell = Math.max(24, Math.round(Math.min(w, h) / 7), Math.ceil(Math.sqrt((w * h) / CELLS)));
    if (pattern === 'stripes') {
      const bar = Math.max(6, Math.round(cell / 2));
      for (let y = rect.y0; y + bar <= rect.y1 + 0.5; y += cell) {
        const ya = y;
        const yb = Math.min(rect.y1, y + bar);
        const inset = Math.ceil(Math.max(insetAt(rect, r, ya), insetAt(rect, r, yb)));
        const xa = rect.x0 + inset;
        const xb = rect.x1 - inset;
        if (xb - xa < 8) continue;
        const one = filled([{ x: xa, y: ya }, { x: xb, y: ya }, { x: xb, y: yb }, { x: xa, y: yb }]);
        if (one) out.push(one);
      }
      return out;
    }
    const cols = Math.max(1, Math.floor(w / cell));
    const rows = Math.max(1, Math.floor(h / cell));
    const cw = w / cols;
    const ch = h / rows;
    if (pattern === 'dots') {
      const rad = Math.max(4, Math.round(Math.min(cw, ch) * 0.22));
      const margin = rad + 6;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const cx = rect.x0 + (i + 0.5) * cw;
          const cy = rect.y0 + (j + 0.5) * ch;
          if (!insideRounded(rect, r, cx, cy, margin)) continue;
          const pts = [];
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2;
            pts.push({ x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad });
          }
          const one = filled(pts);
          if (one) out.push(one);
        }
      }
      return out;
    }
    // Checks: one square in two of a gingham board.
    const gap = 3;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        if ((i + j) % 2) continue;
        const xa = rect.x0 + i * cw + gap;
        const xb = rect.x0 + (i + 1) * cw - gap;
        const ya = rect.y0 + j * ch + gap;
        const yb = rect.y0 + (j + 1) * ch - gap;
        if (xb - xa < 6 || yb - ya < 6) continue;
        if (!insideRounded(rect, r, xa, ya, 0) || !insideRounded(rect, r, xb, ya, 0) ||
            !insideRounded(rect, r, xb, yb, 0) || !insideRounded(rect, r, xa, yb, 0)) continue;
        const one = filled([{ x: xa, y: ya }, { x: xb, y: ya }, { x: xb, y: yb }, { x: xa, y: yb }]);
        if (one) out.push(one);
      }
    }
    return out;
  }

  /* The card behind a letter: a frame ring, then the pattern shapes. box is
   * the bounds of the outlines { x0, y0, x1, y1 } in font units (the app
   * passes Model.glyphBounds). Returns an empty list for a box with no size
   * or for a card with neither a frame nor a pattern. */
  function card(box, options) {
    const opt = cleanOptions(options);
    if (!box || typeof box !== 'object') return [];
    const bx0 = Number(box.x0);
    const by0 = Number(box.y0);
    const bx1 = Number(box.x1);
    const by1 = Number(box.y1);
    if (![bx0, by0, bx1, by1].every(Number.isFinite)) return [];
    const gx0 = Math.min(bx0, bx1);
    const gy0 = Math.min(by0, by1);
    const gx1 = Math.max(bx0, bx1);
    const gy1 = Math.max(by0, by1);
    if (!(gx1 - gx0 >= 1) || !(gy1 - gy0 >= 1)) return [];
    // The inner rectangle is the outlines plus the pad; the frame sits outside it.
    const b = opt.border;
    const inner = { x0: gx0 - opt.pad, y0: gy0 - opt.pad, x1: gx1 + opt.pad, y1: gy1 + opt.pad };
    const outer = { x0: inner.x0 - b, y0: inner.y0 - b, x1: inner.x1 + b, y1: inner.y1 + b };
    const out = [];
    const rIn = Math.max(0, opt.radius - b);
    if (b > 0) {
      const ring = roundedRect(outer.x0, outer.y0, outer.x1, outer.y1, opt.radius, false)
        .concat(roundedRect(inner.x0, inner.y0, inner.x1, inner.y1, rIn, true));
      const one = filled(ring);
      if (!one) return [];
      out.push(one);
    }
    for (const one of patternPaths(inner, rIn, opt.pattern)) out.push(one);
    return out;
  }

  return {
    DEFAULTS: DEFAULTS,
    LIMITS: LIMITS,
    PATTERNS: PATTERNS,
    cleanOptions: cleanOptions,
    card: card
  };
});
