/* FontCraft — distort effects (js/effects.js).
 *
 * Build 36: transformation effects from GeoCraft (VectorCraft,
 * storytold/vectorcraft), its Distort & Transform and Warp groups. New
 * JavaScript for FontCraft's TrueType outlines; no code is copied.
 *   - Pucker & Bloat: anchors move toward (bloat) or away from (pucker) the
 *     centre, handles the other way;
 *   - Roughen: resample the outline and jitter each point (deterministic);
 *   - Tweak: resample and move the points a little, H and V apart;
 *   - Twist: turn each point around the centre, more near the centre and
 *     not at all on the outer circle;
 *   - Zig Zag: ridges per segment, evenly spaced along the segment, pushed
 *     out along the normal, alternately in and out;
 *   - Warp: 15 envelope styles (Arc, Arc Lower, Arc Upper, Arch, Bulge, Shell
 *     Lower, Shell Upper, Flag, Wave, Fish, Rise, Fisheye, Inflate, Squeeze,
 *     Twist) with Bend, Distort H, Distort V and Horizontal / Vertical.
 *
 * Curved effects flatten the contour, move the points and fit quadratic
 * curves again (Curve.fitPolygon). The results are whole font units, like
 * the rest of the model; the caller checks the coordinate limit.
 *
 * Browser: window.FontCraftEffects.  Node: require('./js/effects.js').
 */
(function (root, factory) {
  let curve = null;
  if (typeof module !== 'undefined' && module.exports) curve = require('./curve.js');
  else curve = root.FontCraftCurve || null;
  const api = factory(curve);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FontCraftEffects = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Curve) {
  'use strict';

  const EFFECTS = [
    { id: 'pucker', name: 'Pucker & Bloat' },
    { id: 'roughen', name: 'Roughen' },
    { id: 'tweak', name: 'Tweak' },
    { id: 'twist', name: 'Twist' },
    { id: 'zigzag', name: 'Zig Zag' },
    { id: 'warp', name: 'Warp' }
  ];

  const WARP_STYLES = [
    ['arc', 'Arc'], ['arcLower', 'Arc Lower'], ['arcUpper', 'Arc Upper'], ['arch', 'Arch'],
    ['bulge', 'Bulge'], ['shellLower', 'Shell Lower'], ['shellUpper', 'Shell Upper'],
    ['flag', 'Flag'], ['wave', 'Wave'], ['fish', 'Fish'], ['rise', 'Rise'],
    ['fisheye', 'Fisheye'], ['inflate', 'Inflate'], ['squeeze', 'Squeeze'], ['twist', 'Twist']
  ];

  /* One entry for each control of the dialog: number fields carry min, max,
   * step and def; select fields carry options ([value, label]) and def. */
  const PARAMETERS = {
    pucker: [
      { key: 'amount', label: 'Amount (%)', min: -200, max: 200, step: 5, def: 40 }
    ],
    roughen: [
      { key: 'size', label: 'Size (units)', min: 0, max: 200, step: 2, def: 20 },
      { key: 'detail', label: 'Detail (points per 1,000 units)', min: 1, max: 100, step: 1, def: 20 },
      { key: 'points', label: 'Points', options: [['corner', 'Corner'], ['smooth', 'Smooth']], def: 'corner' }
    ],
    tweak: [
      { key: 'moveH', label: 'Move H (units)', min: -300, max: 300, step: 5, def: 40 },
      { key: 'moveV', label: 'Move V (units)', min: -300, max: 300, step: 5, def: 40 }
    ],
    twist: [
      { key: 'angle', label: 'Angle (°)', min: -360, max: 360, step: 5, def: 45 }
    ],
    zigzag: [
      { key: 'size', label: 'Size (units)', min: 0, max: 200, step: 2, def: 30 },
      { key: 'ridges', label: 'Ridges per segment', min: 1, max: 20, step: 1, def: 4 },
      { key: 'points', label: 'Points', options: [['corner', 'Corner'], ['smooth', 'Smooth']], def: 'corner' }
    ],
    warp: [
      { key: 'style', label: 'Style', options: WARP_STYLES, def: 'arc' },
      { key: 'bend', label: 'Bend (%)', min: -100, max: 100, step: 5, def: 50 },
      { key: 'horizontal', label: 'Distort H (%)', min: -100, max: 100, step: 5, def: 0 },
      { key: 'vertical', label: 'Distort V (%)', min: -100, max: 100, step: 5, def: 0 },
      { key: 'orientation', label: 'Bend across', options: [['horizontal', 'Horizontal'], ['vertical', 'Vertical']], def: 'horizontal' }
    ]
  };

  const DEFAULT_SEED = 1;

  function copyNode(n) {
    return { x: n.x, y: n.y, on: n.on !== false };
  }

  function copyContours(contours) {
    return (contours || []).map(function (c) { return (c || []).map(copyNode); });
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  /* Fill the defaults of an effect and clamp its values to the ranges above. */
  function cleanOptions(kind, options) {
    const specs = PARAMETERS[kind];
    const o = options && typeof options === 'object' ? options : {};
    const out = {};
    if (!specs) return out;
    specs.forEach(function (p) {
      if (p.options) {
        const allowed = p.options.map(function (x) { return x[0]; });
        out[p.key] = allowed.indexOf(o[p.key]) >= 0 ? o[p.key] : p.def;
        return;
      }
      let v = Number(o[p.key]);
      if (!Number.isFinite(v)) v = p.def;
      out[p.key] = clamp(v, p.min, p.max);
    });
    return out;
  }

  function defaults(kind) {
    return cleanOptions(kind, {});
  }

  /* ---- shared helpers ---- */

  function flatRings(contours, tol) {
    return (contours || []).map(function (c) { return Curve.flattenRing(c, tol == null ? 0.25 : tol); });
  }

  function ringBounds(rings) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    (rings || []).forEach(function (ring) {
      (ring || []).forEach(function (p) {
        if (p[0] < x0) x0 = p[0];
        if (p[0] > x1) x1 = p[0];
        if (p[1] < y0) y0 = p[1];
        if (p[1] > y1) y1 = p[1];
      });
    });
    if (!Number.isFinite(x0)) return null;
    return { x0: x0, y0: y0, x1: x1, y1: y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  }

  function contoursBounds(contours) {
    return ringBounds(flatRings(contours, 0.25));
  }

  function ringPerimeter(ring) {
    let total = 0;
    const n = ring.length;
    for (let i = 0; i < n; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % n];
      total += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    return total;
  }

  /* Fit a moved ring as quadratic nodes: reduce first, keep sharp turns as
   * corners (cornerDeg), and fall back to a corner polygon when the fit is
   * empty. Returns whole font units. */
  function fromRing(ring, cornerDeg, tol) {
    let pts = ring;
    if (tol > 0 && pts.length > 4) pts = Curve.simplifyRing(pts, tol);
    let fitted = [];
    try {
      fitted = Curve.fitPolygon(pts, { cornerDeg: cornerDeg == null ? 60 : cornerDeg });
    } catch (err) {
      fitted = [];
    }
    if (fitted && fitted.length) return fitted;
    if (pts.length >= 3) {
      return pts.map(function (p) { return { x: Math.round(p[0]), y: Math.round(p[1]), on: true }; });
    }
    return [];
  }

  /* Cut every edge of a ring into pieces no longer than maxLen, so a long
   * straight side bends with the effect and is not only moved at its ends. */
  function densifyRing(ring, maxLen) {
    const m = Math.max(1e-6, maxLen);
    const n = ring.length;
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % n];
      const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / m));
      for (let j = 0; j < k; j++) {
        const t = j / k;
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  }

  function mapContours(contours, fn, cornerDeg, tol) {
    return (contours || []).map(function (nodes) {
      const flat = Curve.flattenRing(nodes, 0.25);
      if (flat.length < 3) return (nodes || []).map(copyNode);
      const b = ringBounds([flat]);
      const step = b ? Math.max(6, Math.hypot(b.w, b.h) / 48) : 6;
      const ring = densifyRing(flat, step);
      const mapped = ring.map(function (p, i) { return fn(p[0], p[1], i); });
      const fitted = fromRing(mapped, cornerDeg, tol);
      return fitted.length ? fitted : (nodes || []).map(copyNode);
    });
  }

  /* Evenly spaced points along a closed polyline. Deterministic. */
  function resampleRing(ring, count) {
    const n = ring.length;
    if (n < 3 || count < 3) return ring.slice();
    const cum = [0];
    for (let i = 1; i <= n; i++) {
      const a = ring[i - 1];
      const b = ring[i % n];
      cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    const total = cum[n];
    if (!(total > 1e-9)) return ring.slice();
    const out = [];
    let seg = 0;
    for (let k = 0; k < count; k++) {
      const target = total * k / count;
      while (seg < n - 1 && cum[seg + 1] < target) seg++;
      const a = ring[seg];
      const b = ring[(seg + 1) % n];
      const span = cum[seg + 1] - cum[seg];
      const f = span > 1e-12 ? (target - cum[seg]) / span : 0;
      out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
    return out;
  }

  /* Pseudo-random value in -1..1, the same on every run for the same inputs. */
  function hashNoise(seed, a, b, axis) {
    let n = (seed | 0) ^ Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263) ^ Math.imul(axis + 1, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    n ^= n >>> 16;
    return ((n >>> 0) / 4294967295) * 2 - 1;
  }

  /* ---- Pucker & Bloat ---- */

  /* Anchors move toward the centre for bloat (positive) and away from it for
   * pucker (negative); control points move the other way. A straight piece
   * gets a control point at its middle first, so it bulges or pinches too. */
  function puckerBloat(contours, options) {
    const o = cleanOptions('pucker', options);
    if (!o.amount) return copyContours(contours);
    const b = contoursBounds(contours);
    if (!b) return copyContours(contours);
    const a = o.amount / 100;
    const fa = 1 - a * 0.5;
    const fh = 1 + a * 0.5;
    const move = function (x, y, f) {
      return [Math.round(b.cx + (x - b.cx) * f), Math.round(b.cy + (y - b.cy) * f)];
    };
    return (contours || []).map(function (nodes) {
      if (!nodes || !nodes.length) return [];
      const nml = Curve.normalize(nodes);
      const n = nml.length;
      const out = [];
      for (let i = 0; i < n; i++) {
        const cur = nml[i];
        if (cur.on) {
          const p = move(cur.x, cur.y, fa);
          out.push({ x: p[0], y: p[1], on: true });
          const next = nml[(i + 1) % n];
          if (next.on) {
            const c = move((cur.x + next.x) / 2, (cur.y + next.y) / 2, fh);
            out.push({ x: c[0], y: c[1], on: false });
          }
        } else {
          const c = move(cur.x, cur.y, fh);
          out.push({ x: c[0], y: c[1], on: false });
        }
      }
      return out;
    });
  }

  /* ---- Twist ---- */

  /* Every point turns around the centre by angle x (1 - r / rOuter), where
   * rOuter is the farthest point of the outlines: the outer circle stays
   * still, the middle turns the most. Positive turns counter-clockwise. */
  function twist(contours, options) {
    const o = cleanOptions('twist', options);
    if (!o.angle) return copyContours(contours);
    const rings = flatRings(contours, 0.25);
    const b = ringBounds(rings);
    if (!b) return copyContours(contours);
    let rOuter = 0;
    rings.forEach(function (ring) {
      ring.forEach(function (p) {
        const d = Math.hypot(p[0] - b.cx, p[1] - b.cy);
        if (d > rOuter) rOuter = d;
      });
    });
    if (rOuter < 1e-6) return copyContours(contours);
    const rad = o.angle * Math.PI / 180;
    return mapContours(contours, function (x, y) {
      const dx = x - b.cx;
      const dy = y - b.cy;
      const r = Math.hypot(dx, dy);
      const a = rad * Math.max(0, 1 - r / rOuter);
      if (!a) return [x, y];
      const c = Math.cos(a);
      const s = Math.sin(a);
      return [b.cx + dx * c - dy * s, b.cy + dx * s + dy * c];
    }, 60, 1.2);
  }

  /* ---- Zig Zag ---- */

  function segLength(seg) {
    const N = 16;
    let len = 0;
    let prev = Curve.pointAt(seg, 0);
    for (let i = 1; i <= N; i++) {
      const p = Curve.pointAt(seg, i / N);
      len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      prev = p;
    }
    return len;
  }

  function segTangent(seg, t) {
    if (seg.type === 'line') {
      const dx = seg.x1 - seg.x0;
      const dy = seg.y1 - seg.y0;
      const l = Math.hypot(dx, dy) || 1;
      return [dx / l, dy / l];
    }
    const dx = 2 * ((1 - t) * (seg.cx - seg.x0) + t * (seg.x1 - seg.cx));
    const dy = 2 * ((1 - t) * (seg.cy - seg.y0) + t * (seg.y1 - seg.cy));
    const l = Math.hypot(dx, dy);
    if (l < 1e-9) {
      const ex = seg.x1 - seg.x0;
      const ey = seg.y1 - seg.y0;
      const el = Math.hypot(ex, ey) || 1;
      return [ex / el, ey / el];
    }
    return [dx / l, dy / l];
  }

  function segNormal(seg, t) {
    const tan = segTangent(seg, t);
    return [-tan[1], tan[0]];
  }

  /* Parameter t on a segment at a share of its length (0..1). */
  function tAtLength(seg, frac) {
    if (frac <= 0) return 0;
    if (frac >= 1) return 1;
    const N = 24;
    const cum = [0];
    let prev = Curve.pointAt(seg, 0);
    for (let i = 1; i <= N; i++) {
      const p = Curve.pointAt(seg, i / N);
      cum.push(cum[i - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1]));
      prev = p;
    }
    const target = cum[N] * frac;
    for (let i = 1; i <= N; i++) {
      if (cum[i] >= target) {
        const span = cum[i] - cum[i - 1];
        const f = span > 1e-12 ? (target - cum[i - 1]) / span : 0;
        return ((i - 1) + f) / N;
      }
    }
    return 1;
  }

  /* Ridges per segment, evenly spaced along each segment by length and
   * pushed out along the normal, in and out in turn. Corner keeps sharp
   * peaks; Smooth fits a wave through them. */
  function zigZag(contours, options) {
    const o = cleanOptions('zigzag', options);
    if (!o.size) return copyContours(contours);
    const ridges = Math.max(1, Math.round(o.ridges));
    const smooth = o.points === 'smooth';
    return (contours || []).map(function (nodes) {
      const nml = Curve.normalize(nodes);
      const segs = Curve.segments(nml);
      if (!segs.length) return nml.map(copyNode);
      const ring = [];
      let sign = 1;
      for (let i = 0; i < segs.length; i++) {
        const seg = segs[i];
        const prev = segs[(i - 1 + segs.length) % segs.length];
        const n0 = segNormal(seg, 0);
        const np = segNormal(prev, 1);
        let nx = n0[0] + np[0];
        let ny = n0[1] + np[1];
        const nl = Math.hypot(nx, ny) || 1;
        nx /= nl;
        ny /= nl;
        for (let j = 0; j <= ridges; j++) {
          const frac = j / (ridges + 1);
          const t = frac === 0 ? 0 : tAtLength(seg, frac);
          const p = Curve.pointAt(seg, t);
          const n = j === 0 ? [nx, ny] : segNormal(seg, t);
          ring.push([p[0] + n[0] * o.size * sign, p[1] + n[1] * o.size * sign]);
          sign = -sign;
        }
      }
      if (smooth) {
        const fitted = fromRing(ring, 150, Math.min(0.5, o.size / 8));
        if (fitted.length) return fitted;
      }
      return ring.map(function (p) { return { x: Math.round(p[0]), y: Math.round(p[1]), on: true }; });
    });
  }

  /* ---- Roughen and Tweak ---- */

  /* Roughen: resample at Detail points per 1,000 units of outline length
   * (6 to 240 points per outline) and jitter each point up to Size units in
   * x and y. The same values always give the same outline. */
  function roughen(contours, options) {
    const o = cleanOptions('roughen', options);
    if (!o.size) return copyContours(contours);
    const spacing = Math.max(6, 1000 / Math.max(1, o.detail));
    const smooth = o.points === 'smooth';
    return (contours || []).map(function (nodes, ci) {
      const ring = Curve.flattenRing(nodes, 0.25);
      if (ring.length < 3) return (nodes || []).map(copyNode);
      const count = Math.round(ringPerimeter(ring) / spacing);
      const pts = resampleRing(ring, clamp(count, 6, 240));
      for (let k = 0; k < pts.length; k++) {
        pts[k] = [
          pts[k][0] + o.size * hashNoise(DEFAULT_SEED, ci, k, 1),
          pts[k][1] + o.size * hashNoise(DEFAULT_SEED, ci, k, 2)
        ];
      }
      const fitted = fromRing(pts, smooth ? 150 : 20, smooth ? Math.min(0.5, o.size / 8) : 0.25);
      return fitted.length ? fitted : pts.map(function (p) { return { x: Math.round(p[0]), y: Math.round(p[1]), on: true }; });
    });
  }

  /* Tweak: resample the outline (about 60 units apart) and move each point
   * by up to Move H in x and Move V in y. The same values always give the
   * same outline. */
  function tweak(contours, options) {
    const o = cleanOptions('tweak', options);
    if (!o.moveH && !o.moveV) return copyContours(contours);
    return (contours || []).map(function (nodes, ci) {
      const ring = Curve.flattenRing(nodes, 0.25);
      if (ring.length < 3) return (nodes || []).map(copyNode);
      const count = Math.round(ringPerimeter(ring) / 60);
      const pts = resampleRing(ring, clamp(count, 4, 160));
      for (let k = 0; k < pts.length; k++) {
        pts[k] = [
          pts[k][0] + o.moveH * hashNoise(7, ci, k, 1),
          pts[k][1] + o.moveV * hashNoise(7, ci, k, 2)
        ];
      }
      const fitted = fromRing(pts, 60, 0.25);
      return fitted.length ? fitted : pts.map(function (p) { return { x: Math.round(p[0]), y: Math.round(p[1]), on: true }; });
    });
  }

  /* ---- Warp ---- */

  /* The warp map of GeoCraft (VectorCraft) on normalised box coordinates
   * (-1..1, y down): b = bend, dh / dv = distortion, both -1..1; aspect is
   * the half-height over the half-width, for Arc in real proportions. */
  function warpPoint(style, b, dh, dv, aspect, x, y) {
    const t = (y + 1) / 2; // 0 at top, 1 at bottom
    const par = 1 - x * x; // 1 at centre, 0 at sides
    const k = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
    let x2, y2;
    switch (style) {
      case 'arcLower':
        x2 = x; y2 = y + b * par * t;
        break;
      case 'arcUpper':
        x2 = x; y2 = y - b * par * (1 - t);
        break;
      case 'arch':
        x2 = x; y2 = y - b * par;
        break;
      case 'bulge':
        x2 = x; y2 = y + b * par * y;
        break;
      case 'shellLower':
        x2 = x * (1 - 0.5 * b * (1 - t)); y2 = y + b * par * t;
        break;
      case 'shellUpper':
        x2 = x * (1 - 0.5 * b * t); y2 = y - b * par * (1 - t);
        break;
      case 'flag':
        x2 = x; y2 = y + 0.5 * b * Math.sin(Math.PI * x);
        break;
      case 'wave':
        x2 = x + 0.1 * b * Math.sin(Math.PI * y);
        y2 = y + 0.3 * b * Math.sin(2 * Math.PI * x) * (0.5 + 0.5 * t);
        break;
      case 'fish':
        x2 = x; y2 = y * (1 + 0.5 * b * Math.sin(0.75 * Math.PI * (x + 1)));
        break;
      case 'rise':
        x2 = x; y2 = y - b * Math.pow((x + 1) / 2, 2) * 2 + b;
        break;
      case 'fisheye': {
        const r2 = x * x + y * y;
        const s = r2 < 1 ? 1 + 0.5 * b * (1 - r2) : 1;
        x2 = x * s; y2 = y * s;
        break;
      }
      case 'inflate':
        x2 = x * (1 + 0.5 * b * (1 - y * y));
        y2 = y * (1 + 0.5 * b * par);
        break;
      case 'squeeze':
        x2 = x * (1 - 0.5 * b * (1 - y * y));
        y2 = y * (1 + 0.3 * b * par);
        break;
      case 'twist': {
        const r = Math.hypot(x, y);
        const a = -b * Math.PI * 0.5 * Math.max(0, 1 - r / Math.SQRT2);
        const s = Math.sin(a);
        const c = Math.cos(a);
        x2 = x * c - y * s; y2 = x * s + y * c;
        break;
      }
      case 'arc':
      default: {
        if (Math.abs(b) < 1e-6) { x2 = x; y2 = y; break; }
        // A circular arc of equal length (sweep = |b| x 180 degrees) in the
        // box's real proportions; an edge that would pass the centre stops
        // there instead of folding over.
        const sweep = Math.abs(b) * Math.PI;
        const r0 = 2 / sweep;
        const yy = (b > 0 ? y : -y) * k;
        const a = x / r0;
        const r = Math.max(0, r0 - yy);
        const s = Math.sin(a);
        const c = Math.cos(a);
        const ny = (r0 - r * c) / k;
        x2 = r * s;
        y2 = b > 0 ? ny : -ny;
        break;
      }
    }
    // Perspective-like distortion: horizontal narrows one side, vertical one end.
    if (dh) y2 *= Math.max(0, 1 + dh * x2 * 0.5);
    if (dv) x2 *= Math.max(0, 1 + dv * y2 * 0.5);
    return [x2, y2];
  }

  /* The warp as one Bézier patch over the box, as GeoCraft (VectorCraft) does:
   * rows x cols control points in box coordinates (origin at the top left, y
   * down, up to 4 x 4), degree-raised to a bicubic patch. Lines and curves
   * are mapped through the patch, so a tall letter never folds over itself. */
  function netPoint(x, y) {
    return { x: x, y: y };
  }

  function lerpNet(a, b, t) {
    return netPoint(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
  }

  function cubicLine(pts) {
    if (pts.length === 2) return [pts[0], lerpNet(pts[0], pts[1], 1 / 3), lerpNet(pts[0], pts[1], 2 / 3), pts[1]];
    if (pts.length === 3) return [pts[0], lerpNet(pts[0], pts[1], 2 / 3), lerpNet(pts[2], pts[1], 2 / 3), pts[2]];
    return pts.slice(0, 4);
  }

  function flatNet(w, h, rows, cols) {
    const p = [];
    for (let r = 0; r < 4; r++) {
      p.push([netPoint(0, 0), netPoint(0, 0), netPoint(0, 0), netPoint(0, 0)]);
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) p[r][c] = netPoint(w * c / (cols - 1), h * r / (rows - 1));
    }
    return { rows: rows, cols: cols, p: p };
  }

  function mirrorNet(net, h) {
    const out = { rows: net.rows, cols: net.cols, p: [[], [], [], []] };
    for (let r = 0; r < net.rows; r++) {
      const src = net.p[net.rows - 1 - r];
      for (let c = 0; c < net.cols; c++) out.p[r][c] = netPoint(src[c].x, h - src[c].y);
    }
    return out;
  }

  function transposeNet(net) {
    const out = { rows: net.cols, cols: net.rows, p: [[], [], [], []] };
    for (let r = 0; r < net.rows; r++) {
      for (let c = 0; c < net.cols; c++) out.p[c][r] = netPoint(net.p[r][c].y, net.p[r][c].x);
    }
    return out;
  }

  /* Each column scaled about the midpoint of its end points by
   * 1 + a (2t - 1): a horizontal distortion a (-1..1). */
  function distortColumns(net, a) {
    if (!a) return;
    for (let c = 0; c < net.cols; c++) {
      const s = 1 + a * (2 * c / (net.cols - 1) - 1);
      const top = net.p[0][c];
      const bot = net.p[net.rows - 1][c];
      const mid = netPoint((top.x + bot.x) / 2, (top.y + bot.y) / 2);
      for (let r = 0; r < net.rows; r++) {
        const q = net.p[r][c];
        net.p[r][c] = netPoint(mid.x + (q.x - mid.x) * s, mid.y + (q.y - mid.y) * s);
      }
    }
  }

  /* Each row scaled about the midpoint of its end points by 1 + a (2t - 1):
   * a vertical distortion a (-1..1). */
  function distortRows(net, a) {
    if (!a) return;
    for (let r = 0; r < net.rows; r++) {
      const s = 1 + a * (2 * r / (net.rows - 1) - 1);
      const left = net.p[r][0];
      const right = net.p[r][net.cols - 1];
      const mid = netPoint((left.x + right.x) / 2, (left.y + right.y) / 2);
      for (let c = 0; c < net.cols; c++) {
        const q = net.p[r][c];
        net.p[r][c] = netPoint(mid.x + (q.x - mid.x) * s, mid.y + (q.y - mid.y) * s);
      }
    }
  }

  /* The patch as 4 x 4 bicubic control points (degree elevation). */
  function bicubicNet(net) {
    const rows = [];
    for (let r = 0; r < net.rows; r++) rows.push(cubicLine(net.p[r].slice(0, net.cols)));
    const out = [[], [], [], []];
    for (let c = 0; c < 4; c++) {
      const col = rows.map(function (row) { return row[c]; });
      const cubic = cubicLine(col);
      for (let r = 0; r < 4; r++) out[r][c] = cubic[r];
    }
    return out;
  }

  /* Handles of a cubic circular arc over a chord that turns |b| x 180 degrees. */
  function arcHandles(chord, b) {
    const th = Math.min(1, Math.abs(b)) * Math.PI;
    const len = chord / (3 * Math.pow(Math.cos(th / 4), 2));
    return [len * Math.cos(th / 2), len * Math.sin(th / 2)];
  }

  /* A row from (0, y) to (w, y) bent into a circular arc; up for a positive
   * bend when up is true, down when not. */
  function arcRow(w, y, b, up) {
    const hd = arcHandles(w, b);
    const dy = (b > 0) === up ? -hd[1] : hd[1];
    return [netPoint(0, y), netPoint(hd[0], y + dy), netPoint(w - hd[0], y + dy), netPoint(w, y)];
  }

  /* Arc at bend |b| as four rows: the bottom edge bends up through the
   * bottom corners, the top edge is the arc h further out around the same
   * centre, and the rows between are spaced evenly along the radii. */
  function arcRows(w, h, b) {
    const th = Math.min(1, Math.abs(b)) * Math.PI;
    const s = Math.sin(th / 2);
    const c = Math.cos(th / 2);
    const tl = netPoint(-h * s, h * (1 - c));
    const tr = netPoint(w + h * s, h * (1 - c));
    const hd = arcHandles(tr.x - tl.x, b);
    const top = [tl, netPoint(tl.x + hd[0], tl.y - hd[1]), netPoint(tr.x - hd[0], tr.y - hd[1]), tr];
    const bottom = arcRow(w, h, Math.abs(b), true);
    const out = [];
    for (let r = 0; r < 4; r++) {
      out.push(top.map(function (q, i) { return lerpNet(q, bottom[i], r / 3); }));
    }
    return out;
  }

  /* The style's own net over a box w x h at bend b (-1..1). */
  function styleNet(style, b, w, h, vertical) {
    const two = function (top, bottom) {
      const p = [[], [], [], []];
      p[0] = top;
      p[1] = bottom;
      return { rows: 2, cols: 4, p: p };
    };
    const flatRow = function (y) {
      return [netPoint(0, y), netPoint(w / 3, y), netPoint(w * 2 / 3, y), netPoint(w, y)];
    };
    switch (style) {
      case 'arcLower':
        return two(flatRow(0), arcRow(w, h, b, false));
      case 'arcUpper':
        return two(arcRow(w, 0, b, true), flatRow(h));
      case 'arch': {
        const top = arcRow(w, 0, b, true);
        return two(top, top.map(function (q) { return netPoint(q.x, q.y + h); }));
      }
      case 'bulge':
        return two(arcRow(w, 0, b, true), arcRow(w, h, b, false));
      case 'shellLower':
      case 'shellUpper': {
        const a = arcRows(w, h, b);
        let net = flatNet(w, h, 4, 4);
        if (b >= 0) {
          net.p[0] = a[0];
          net.p[1][0] = a[1][0];
          net.p[1][3] = a[1][3];
          if (style === 'shellLower') net = mirrorNet(net, h);
        } else {
          net.p[3] = a[3];
          net.p[2][0] = a[2][0];
          net.p[2][3] = a[2][3];
          if (style === 'shellUpper') net = mirrorNet(net, h);
        }
        return net;
      }
      case 'flag':
      case 'fish':
      case 'rise': {
        const net = flatNet(w, h, 2, 4);
        const d = 2 * b * h;
        if (style === 'flag') {
          for (let r = 0; r < 2; r++) {
            net.p[r][1].y += d;
            net.p[r][2].y -= d;
          }
        } else if (style === 'fish') {
          net.p[0][1].y -= d;
          net.p[0][2].y += d;
          net.p[1][1].y += d;
          net.p[1][2].y -= d;
        } else {
          for (let r = 0; r < 2; r++) {
            if (vertical) {
              net.p[r][2].y -= d;
              net.p[r][3].y -= d;
            } else {
              net.p[r][0].y += d;
              net.p[r][1].y += d;
            }
          }
        }
        return net;
      }
      case 'wave': {
        const net = flatNet(w, h, 3, 4);
        const d = 2 * b * h;
        net.p[1][1].y += d;
        net.p[1][2].y -= d;
        return net;
      }
      case 'fisheye': {
        const net = flatNet(w, h, 4, 4);
        const cx = w / 2;
        const cy = h / 2;
        const k = 1 + 4 * b;
        for (let r = 1; r < 3; r++) {
          for (let c = 1; c < 3; c++) {
            const q = net.p[r][c];
            net.p[r][c] = netPoint(cx + (q.x - cx) * k, cy + (q.y - cy) * k);
          }
        }
        return net;
      }
      case 'inflate':
      case 'squeeze': {
        const net = flatNet(w, h, 3, 3);
        const side = style === 'inflate' ? b * w / 2 : -b * w / 2;
        net.p[0][1].y -= b * h / 2;
        net.p[2][1].y += b * h / 2;
        net.p[1][0].x -= side;
        net.p[1][2].x += side;
        return net;
      }
      case 'twist': {
        const net = flatNet(w, h, 4, 4);
        const dx = Math.abs(b) * w;
        const dy = Math.abs(b) * h;
        if (b >= 0) {
          net.p[1][1].x += dx;
          net.p[1][2].y += dy;
          net.p[2][2].x -= dx;
          net.p[2][1].y -= dy;
        } else {
          net.p[1][1].y += dy;
          net.p[1][2].x -= dx;
          net.p[2][2].y -= dy;
          net.p[2][1].x += dx;
        }
        return net;
      }
      case 'arc':
      default: {
        const rows = arcRows(w, h, b);
        const net = two(rows[0], rows[3]);
        return b < 0 ? mirrorNet(net, h) : net;
      }
    }
  }

  function warpNet(style, bend, dh, dv, w, h, vertical) {
    let net = vertical ? transposeNet(styleNet(style, bend, h, w, true)) : styleNet(style, bend, w, h, false);
    distortColumns(net, dh);
    distortRows(net, dv);
    return bicubicNet(net);
  }

  function warpNetAt(net, u, v) {
    const su = 1 - u;
    const sv = 1 - v;
    const bu = [su * su * su, 3 * u * su * su, 3 * u * u * su, u * u * u];
    const bv = [sv * sv * sv, 3 * v * sv * sv, 3 * v * v * sv, v * v * v];
    let x = 0;
    let y = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const wgt = bv[r] * bu[c];
        x += wgt * net[r][c].x;
        y += wgt * net[r][c].y;
      }
    }
    return [x, y];
  }

  function warp(contours, options) {
    const o = cleanOptions('warp', options);
    const b = contoursBounds(contours);
    if (!b || (b.w === 0 && b.h === 0)) return copyContours(contours);
    if (!o.bend && !o.horizontal && !o.vertical) return copyContours(contours);
    const w = Math.max(b.w, 1e-9);
    const h = Math.max(b.h, 1e-9);
    const bend = o.bend / 100;
    const dh = o.horizontal / 100;
    const dv = o.vertical / 100;
    const vertical = o.orientation === 'vertical';
    const net = warpNet(o.style, bend, dh, dv, w, h, vertical);
    return mapContours(contours, function (x, y) {
      const u = (x - b.x0) / w;
      const v = (b.y1 - y) / h;
      const q = warpNetAt(net, u, v);
      return [b.x0 + q[0], b.y1 - q[1]];
    }, 60, 1.2);
  }

  /* Apply one effect by its id. Returns a new contour list; the input is
   * never changed. */
  function apply(contours, kind, options) {
    const list = Array.isArray(contours) ? contours : [];
    switch (kind) {
      case 'pucker': return puckerBloat(list, options);
      case 'roughen': return roughen(list, options);
      case 'tweak': return tweak(list, options);
      case 'twist': return twist(list, options);
      case 'zigzag': return zigZag(list, options);
      case 'warp': return warp(list, options);
      default: return copyContours(list);
    }
  }

  return {
    EFFECTS: EFFECTS,
    WARP_STYLES: WARP_STYLES,
    PARAMETERS: PARAMETERS,
    cleanOptions: cleanOptions,
    defaults: defaults,
    bounds: contoursBounds,
    warpPoint: warpPoint,
    puckerBloat: puckerBloat,
    roughen: roughen,
    tweak: tweak,
    twist: twist,
    zigZag: zigZag,
    warp: warp,
    apply: apply
  };
});
