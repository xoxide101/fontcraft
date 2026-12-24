/* FontCraft — the brush ribbon (js/brush.js).
 *
 * Build 32: the first art style. It takes the center line of a character
 * (the Follow line, in writing order) and draws it as a ribbon: a brush with
 * a broad nib and pressure. The width changes along the stroke: thick on
 * downstrokes, thin on upstrokes, thinnest where the path runs along the nib
 * edge. Open strokes taper at both ends. A closed stroke becomes a ring (two
 * loops with opposite winding: outer edge and hole). A dot (a filled shape
 * with no stroke) becomes a small round dab.
 *
 * The result is a list of closed, filled paths in font units:
 *   [{ closed: true, fill: true, points: [{ x, y }] }]
 * ready for the art layer of a glyph (Model.cleanArt keeps them). Nothing
 * here reads or changes the outlines of the character.
 *
 * Browser: window.FontCraftBrush.  Node: require('./js/brush.js').
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FontCraftBrush = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* Options: nib (degrees, 0 = the nib edge is horizontal), width (font
   * units, the thickest point), thin (the thinnest width as a part of
   * width: 0.2 = 20 %). */
  const DEFAULTS = { nib: 30, width: 70, thin: 0.2 };
  const LIMITS = { nib: [0, 180], width: [10, 400], thin: [0, 0.8] };

  const STEP_MIN = 2;       // smallest distance between two samples, font units
  const SAMPLES = 360;      // samples along one stroke at most (two edges: 720 points)
  const FLAT_STEPS = 6;     // samples for each quadratic piece of the smooth line
  const TAPER_PART = 0.16;  // end taper length as a part of the stroke length
  const TAPER_LEN = 1.1;    // end taper length in brush widths (the shorter one is used)
  const TIP = 0.12;         // width at the very end of a tapered stroke (part of width)
  const DAB_RADIUS = 0.36;  // radius of a dot dab (part of width)
  const DOWN_SHARE = 0.65;  // how much the downstroke pressure adds to the nib shape

  function num(value, lo, hi, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(lo, Math.min(hi, n));
  }

  function cleanOptions(options) {
    const o = options && typeof options === 'object' ? options : {};
    return {
      nib: num(o.nib, LIMITS.nib[0], LIMITS.nib[1], DEFAULTS.nib),
      width: num(o.width, LIMITS.width[0], LIMITS.width[1], DEFAULTS.width),
      thin: num(o.thin, LIMITS.thin[0], LIMITS.thin[1], DEFAULTS.thin)
    };
  }

  function mid(a, b) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  function quad(out, a, c, b) {
    for (let k = 1; k <= FLAT_STEPS; k++) {
      const t = k / FLAT_STEPS;
      const u = 1 - t;
      out.push({
        x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
        y: u * u * a.y + 2 * u * t * c.y + t * t * b.y
      });
    }
  }

  /* The smooth line of the canvas: the control points joined through their
   * midpoints with quadratic curves (closed round for a closed path). */
  function flatten(points, closed) {
    const n = points.length;
    const out = [];
    if (closed) {
      if (n < 3) return out;
      let cur = mid(points[n - 1], points[0]);
      out.push(cur);
      for (let i = 0; i < n; i++) {
        const b = mid(points[i], points[(i + 1) % n]);
        quad(out, cur, points[i], b);
        cur = b;
      }
      out.pop(); // the last sample is the first point again
      return out;
    }
    if (n === 1) return [{ x: points[0].x, y: points[0].y }];
    out.push({ x: points[0].x, y: points[0].y });
    let cur = points[0];
    for (let i = 1; i < n - 1; i++) {
      const b = mid(points[i], points[i + 1]);
      quad(out, cur, points[i], b);
      cur = b;
    }
    out.push({ x: points[n - 1].x, y: points[n - 1].y });
    return out;
  }

  /* Points at the same distance along a polyline (both ends included for an
   * open line; an even step round the loop for a closed one). */
  function resample(poly, closed, step) {
    const n = poly.length;
    if (n < 2) return poly.slice();
    const seg = [];
    let total = 0;
    const last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % n];
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      seg.push(d);
      total += d;
    }
    if (!(total > 0)) return [];
    const count = closed ? Math.max(8, Math.round(total / step)) : Math.max(2, Math.ceil(total / step) + 1);
    const gap = closed ? total / count : total / (count - 1);
    const out = [];
    let idx = 0;
    let acc = 0;
    for (let k = 0; k < count; k++) {
      const s = Math.min(k * gap, total);
      while (idx < seg.length - 1 && acc + seg[idx] < s) {
        acc += seg[idx];
        idx++;
      }
      const a = poly[idx];
      const b = poly[(idx + 1) % n];
      const t = seg[idx] > 0 ? Math.min(1, Math.max(0, (s - acc) / seg[idx])) : 0;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
    return out;
  }

  function wrapIndex(i, n, closed) {
    if (closed) return ((i % n) + n) % n;
    return i < 0 ? 0 : (i >= n ? n - 1 : i);
  }

  function cleanLoop(loop, closed) {
    const out = [];
    for (const p of loop) {
      const q = { x: Math.round(p.x), y: Math.round(p.y) };
      const last = out[out.length - 1];
      if (last && last.x === q.x && last.y === q.y) continue;
      out.push(q);
    }
    if (closed && out.length > 1) {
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
    const loop = cleanLoop(points, true);
    if (loop.length < 3) return null;
    if (Math.abs(area(loop)) < 2) return null;
    return { closed: true, fill: true, points: loop };
  }

  function circle(cx, cy, radius) {
    const pts = [];
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
    }
    return pts;
  }

  /* One stroke of the center line as ribbon paths (in font units). */
  function ribbonOne(path, opt) {
    const pts = path.points;
    const closed = path.closed === true;
    if (pts.length === 1) {
      if (closed) return [];
      const dab = filled(circle(pts[0].x, pts[0].y, opt.width * DAB_RADIUS));
      return dab ? [dab] : [];
    }
    const dense = flatten(pts, closed);
    if (dense.length < 2) return [];
    let total = 0;
    for (let i = 1; i < dense.length; i++) total += Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y);
    if (closed) total += Math.hypot(dense[0].x - dense[dense.length - 1].x, dense[0].y - dense[dense.length - 1].y);
    if (!(total > 0.5)) return [];
    const step = Math.max(STEP_MIN, total / SAMPLES);
    const samples = resample(dense, closed, step);
    const n = samples.length;
    if (n < 2) return [];
    const phi = (opt.nib * Math.PI) / 180;
    const ux = Math.cos(phi);
    const uy = Math.sin(phi);
    const W = opt.width;
    const thin = opt.thin;
    const taper = Math.min(total * TAPER_PART, W * TAPER_LEN);
    const left = [];
    const right = [];
    for (let i = 0; i < n; i++) {
      const p = samples[i];
      const a = samples[wrapIndex(i - 1, n, closed)];
      const b = samples[wrapIndex(i + 1, n, closed)];
      let tx = b.x - a.x;
      let ty = b.y - a.y;
      const len = Math.hypot(tx, ty);
      if (len < 1e-9) {
        tx = 1;
        ty = 0;
      } else {
        tx /= len;
        ty /= len;
      }
      // 1 when the path runs across the nib edge, 0 along it.
      const nibFactor = Math.abs(tx * uy - ty * ux);
      // 1 on a straight downstroke, 0 on a straight upstroke, 0.5 sideways.
      const down = (1 - ty) / 2;
      const edge = nibFactor * ((1 - DOWN_SHARE) + DOWN_SHARE * down);
      let w = W * (thin + (1 - thin) * edge);
      if (!closed && taper > 0) {
        const s = (i * total) / (n - 1);
        const d = Math.min(s, total - s);
        if (d < taper) {
          const t = d / taper;
          w *= TIP + (1 - TIP) * (t * t * (3 - 2 * t));
        }
      }
      const h = w / 2;
      // Left and right edge: half the width on each side of the path.
      left.push({ x: p.x - ty * h, y: p.y + tx * h });
      right.push({ x: p.x + ty * h, y: p.y - tx * h });
    }
    if (!closed) {
      const ring = left.concat(right.slice().reverse());
      const one = filled(ring);
      return one ? [one] : [];
    }
    // A closed stroke: two loops with opposite winding (outer edge and hole).
    const aL = area(left);
    const aR = area(right);
    const out = [];
    const outer = Math.abs(aL) >= 4 ? left : null;
    if (outer) {
      const one = filled(outer);
      if (one) out.push(one);
    }
    if (Math.abs(aR) >= 4 && outer) {
      const hole = (aR < 0) === (aL < 0) ? right.slice().reverse() : right;
      const one = filled(hole);
      if (one) out.push(one);
    } else if (!outer && Math.abs(aR) >= 4) {
      const one = filled(right);
      if (one) out.push(one);
    }
    return out;
  }

  /* The center-line paths of a glyph (Stroke.skeleton output) as brush
   * ribbons for the art layer. */
  function ribbon(paths, options) {
    const opt = cleanOptions(options);
    const out = [];
    if (!Array.isArray(paths)) return out;
    for (const path of paths) {
      if (!path || !Array.isArray(path.points) || !path.points.length) continue;
      const made = ribbonOne(path, opt);
      for (const one of made) out.push(one);
    }
    return out;
  }

  return {
    DEFAULTS: DEFAULTS,
    LIMITS: LIMITS,
    cleanOptions: cleanOptions,
    flatten: flatten,
    ribbon: ribbon
  };
});
