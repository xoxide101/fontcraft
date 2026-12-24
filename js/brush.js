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
 * Build 33: the open ends of a stroke can also get a swash. Flare runs the
 * end out into a tail that swells and tapers to a point; Curl turns the tail
 * toward the nib edge and round into a shrinking spiral. Both turn toward the
 * nib edge direction that agrees with the end of the stroke. Closed strokes
 * and dots have no ends, so flare and curl do not change them.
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
   * width: 0.2 = 20 %), flare and curl (percent: how strong the swash at
   * each open end is). */
  const DEFAULTS = { nib: 30, width: 70, thin: 0.2, flare: 0, curl: 0 };
  const LIMITS = { nib: [0, 180], width: [10, 400], thin: [0, 0.8], flare: [0, 100], curl: [0, 100] };

  const STEP_MIN = 2;       // smallest distance between two samples, font units
  const SAMPLES = 360;      // samples along one stroke at most (two edges: 720 points)
  const FLAT_STEPS = 6;     // samples for each quadratic piece of the smooth line
  const TAPER_PART = 0.16;  // end taper length as a part of the stroke length
  const TAPER_LEN = 1.1;    // end taper length in brush widths (the shorter one is used)
  const TIP = 0.12;         // width at the very end of a tapered stroke (part of width)
  const DAB_RADIUS = 0.36;  // radius of a dot dab (part of width)
  const DOWN_SHARE = 0.65;  // how much the downstroke pressure adds to the nib shape
  // Build 33: the swash at an open end of a stroke.
  const SWASH_STEPS = 26;   // samples along one swash
  const SWASH_BASE = 0.35;  // swash length at full flare/curl (in widths) before the add
  const SWASH_FLARE = 3.0;  // extra swash length per flare (in widths)
  const SWASH_CURL = 4.2;   // extra swash length per curl (in widths)
  const SWASH_PART = 0.5;   // swash length at most this part of the stroke length
  const SWELL = 1.1;        // flare swell: 1 + SWELL × flare at the peak
  const SWELL_AT = 0.85;    // the swell peaks at this part of the swash
  const CURL_TURN = 0.95;   // a full curl adds this part of a full turn
  const SPIRAL = 0.72;      // the curl radius shrinks by this part from join to tip
  const JOIN_CURL = 0.28;   // width at the join with full curl (part of the stroke width)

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
      thin: num(o.thin, LIMITS.thin[0], LIMITS.thin[1], DEFAULTS.thin),
      flare: Math.round(num(o.flare, LIMITS.flare[0], LIMITS.flare[1], DEFAULTS.flare)),
      curl: Math.round(num(o.curl, LIMITS.curl[0], LIMITS.curl[1], DEFAULTS.curl))
    };
  }

  /* The tail at one open end of a stroke: it starts at the end point p with
   * unit tangent t (pointing out of the stroke) and width wJoin, turns toward
   * the nib edge direction that agrees with t, swells with flare, and winds
   * round with curl. Returns the left and right edge points after the join
   * (join → tip), or null when there is no swash. */
  function endSwash(p, t, wJoin, L, opt) {
    const fl = opt.flare / 100;
    const cu = opt.curl / 100;
    if (!(fl > 0 || cu > 0) || !(wJoin > 0) || !(L > 0)) return null;
    const W = opt.width;
    let Ls = W * (SWASH_BASE + SWASH_FLARE * fl + SWASH_CURL * cu);
    Ls = Math.min(Ls, Math.max(W * 0.8, L * SWASH_PART));
    if (!(Ls > 1)) return null;
    const phi = (opt.nib * Math.PI) / 180;
    const ux = Math.cos(phi);
    const uy = Math.sin(phi);
    const dotU = t.x * ux + t.y * uy;
    const dx = dotU >= 0 ? ux : -ux;
    const dy = dotU >= 0 ? uy : -uy;
    const cross = t.x * dy - t.y * dx;
    const s = cross >= -1e-9 ? 1 : -1;
    const toNib = Math.acos(Math.max(-1, Math.min(1, t.x * dx + t.y * dy)));
    const total = toNib + cu * 2 * Math.PI * CURL_TURN;
    const theta0 = Math.atan2(t.y, t.x);
    // A log spiral that closes up: heading = theta0 + s × total × ease(u).
    const norm = Math.log(1 - SPIRAL);
    const ease = function (u) { return Math.log(1 - SPIRAL * u) / norm; };
    const k = -norm;
    const du = 1 / SWASH_STEPS;
    const left = [];
    const right = [];
    let x = p.x;
    let y = p.y;
    for (let i = 1; i <= SWASH_STEPS; i++) {
      const u0 = (i - 1) * du;
      const u = i * du;
      const mid = theta0 + s * total * ease((u0 + u) / 2);
      x += Math.cos(mid) * Ls * du;
      y += Math.sin(mid) * Ls * du;
      const theta = theta0 + s * total * ease(u);
      const cs = Math.cos(theta);
      const sn = Math.sin(theta);
      let w = wJoin * Math.pow(1 - u, 0.85) * (1 + SWELL * fl * Math.sin(Math.PI * Math.min(1, u / SWELL_AT)));
      if (total > 0.05) {
        // Keep the ribbon inside the turn: half the width at most 0.8 × radius.
        const radius = (k * Ls * (1 - SPIRAL * u)) / (SPIRAL * total);
        w = Math.min(w, 1.6 * radius);
      }
      const h = w / 2;
      left.push({ x: x - sn * h, y: y + cs * h });
      right.push({ x: x + sn * h, y: y - cs * h });
    }
    return { left: left, right: right };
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

  function unit(dx, dy) {
    const l = Math.hypot(dx, dy);
    return l > 1e-9 ? { x: dx / l, y: dy / l } : { x: 1, y: 0 };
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
    const fl = opt.flare / 100;
    const cu = opt.curl / 100;
    const swash = !closed && (fl > 0 || cu > 0);
    const joinF = JOIN_CURL + (1 - JOIN_CURL) * (1 - cu);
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
    let baseStart = 0;
    let baseEnd = 0;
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
      const base = W * (thin + (1 - thin) * edge);
      if (i === 0) baseStart = base;
      if (i === n - 1) baseEnd = base;
      let w = base;
      if (!closed && taper > 0) {
        const s = (i * total) / (n - 1);
        const d = Math.min(s, total - s);
        if (d < taper) {
          const t = d / taper;
          // A swash takes over from the taper: the stroke meets it at joinF.
          const tip = swash ? joinF : TIP;
          w = base * (tip + (1 - tip) * (t * t * (3 - 2 * t)));
        }
      }
      const h = w / 2;
      // Left and right edge: half the width on each side of the path.
      left.push({ x: p.x - ty * h, y: p.y + tx * h });
      right.push({ x: p.x + ty * h, y: p.y - tx * h });
    }
    if (!closed) {
      // Build 33: swashes at the open ends (flare and/or curl).
      let ringL = left;
      let ringR = right;
      if (swash) {
        const joinW = (base) => base * joinF;
        const tEnd = unit(samples[n - 1].x - samples[n - 2].x, samples[n - 1].y - samples[n - 2].y);
        const swE = endSwash(samples[n - 1], tEnd, joinW(baseEnd), total, opt);
        if (swE) {
          ringL = ringL.concat(swE.left);
          ringR = ringR.concat(swE.right);
        }
        const tStart = unit(samples[0].x - samples[1].x, samples[0].y - samples[1].y);
        const swS = endSwash(samples[0], tStart, joinW(baseStart), total, opt);
        if (swS) {
          ringL = swS.left.slice().reverse().concat(ringL);
          ringR = swS.right.slice().reverse().concat(ringR);
        }
      }
      const ring = ringL.concat(ringR.slice().reverse());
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
