/* FontCraft — center stroke lines (js/stroke.js).
 *
 * Build 27: the center stroke line of a glyph is a smooth line that runs
 * through the middle of every stroke of the character. It is a guide, never
 * part of the font.
 *
 * How it works: the outlines are flattened and filled (nonzero winding, the
 * TrueType rule) into a fine grid, the filled cells are thinned to a
 * one-cell skeleton (Zhang-Suen), short corner spurs at junctions are pruned,
 * the skeleton pixels are traced into paths between their endpoints and
 * junctions, open ends are carried out to the edge of the glyph, and each
 * path is smoothed (Chaikin) and simplified (Douglas-Peucker). The result is
 * in font units.
 *
 * Browser: window.FontCraftStroke.  Node: require('./js/stroke.js').
 */
(function (root, factory) {
  let curve = null;
  if (typeof module === 'object' && module.exports) curve = require('./curve.js');
  else curve = root.FontCraftCurve;
  const api = factory(curve);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.FontCraftStroke = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Curve) {
  'use strict';

  const RES = 220;        // cells across the longest side of the glyph
  const PAD = 3;          // empty cells around the glyph
  const FLAT_TOL = 0.25;  // curve flattening for the fill, font units
  const PRUNE = 1.15;     // spur limit, times the local half stroke width (cells)
  const MIN_SPUR = 2.5;   // spurs shorter than this many cells are always dropped
  const CHAIKIN_STEPS = 2; // corner cutting steps on every path
  const SIMPLIFY = 0.4;   // Douglas-Peucker limit after smoothing, in cells
  const STEP = 0.25;      // endpoint extension step, in cells
  const EPS = 1e-9;
  const SQRT2 = Math.SQRT2;

  function ringsOf(contours) {
    const rings = [];
    for (const c of contours || []) {
      if (!Array.isArray(c) || c.length < 2) continue;
      const pts = Curve.flattenRing(c, FLAT_TOL);
      if (pts.length >= 3) rings.push(pts);
    }
    return rings;
  }

  function ringBounds(rings) {
    let xMin = Infinity, yMin = Infinity, xMax = -Infinity, yMax = -Infinity;
    for (const pts of rings) {
      for (const p of pts) {
        if (p[0] < xMin) xMin = p[0];
        if (p[0] > xMax) xMax = p[0];
        if (p[1] < yMin) yMin = p[1];
        if (p[1] > yMax) yMax = p[1];
      }
    }
    return { xMin: xMin, yMin: yMin, xMax: xMax, yMax: yMax };
  }

  /* Fill the rings into a grid with the nonzero winding rule. Row 0 is the
   * bottom of the glyph (font units point up). The grid has PAD empty cells
   * around the glyph, so every skeleton pixel has all eight neighbours. */
  function rasterize(rings, box, cell) {
    const cols = Math.ceil((box.xMax - box.xMin) / cell) + PAD * 2;
    const rows = Math.ceil((box.yMax - box.yMin) / cell) + PAD * 2;
    const x0 = box.xMin - PAD * cell;
    const y0 = box.yMin - PAD * cell;
    const edges = [];
    for (const pts of rings) {
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        if (Math.abs(a[1] - b[1]) < EPS) continue;
        edges.push([a[0], a[1], b[0], b[1]]);
      }
    }
    const mask = new Uint8Array(cols * rows);
    const cross = [];
    for (let r = 0; r < rows; r++) {
      const y = y0 + (r + 0.5) * cell;
      let n = 0;
      for (const e of edges) {
        const ay = e[1], by = e[3];
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          const t = (y - ay) / (by - ay);
          cross.push({ x: e[0] + t * (e[2] - e[0]), dir: by > ay ? 1 : -1 });
          n++;
        }
      }
      if (n < 2) { cross.length = 0; continue; }
      cross.sort(function (p, q) { return p.x - q.x; });
      let winding = 0;
      let start = cross[0].x;
      const base = r * cols;
      for (let i = 0; i < cross.length; i++) {
        const c = cross[i];
        if (winding !== 0 && c.x > start + EPS) {
          const cMin = Math.max(0, Math.floor((start - x0) / cell - 0.5) + 1);
          const cMax = Math.min(cols - 1, Math.ceil((c.x - x0) / cell - 0.5) - 1);
          for (let col = cMin; col <= cMax; col++) mask[base + col] = 1;
        }
        winding += c.dir;
        start = c.x;
      }
      cross.length = 0;
    }
    return { mask: mask, cols: cols, rows: rows, cell: cell, x0: x0, y0: y0 };
  }

  /* Distance from each ink cell to the nearest paper cell (chamfer 1, √2). */
  function distanceField(mask, cols, rows) {
    const BIG = 1e6;
    const dist = new Float32Array(cols * rows);
    for (let i = 0; i < mask.length; i++) dist[i] = mask[i] ? BIG : 0;
    for (let r = 1; r < rows - 1; r++) {
      const base = r * cols;
      for (let c = 1; c < cols - 1; c++) {
        const i = base + c;
        if (!mask[i]) continue;
        let d = dist[i];
        const n = Math.min(dist[i - cols], dist[i - 1]);
        const dg = Math.min(dist[i - cols - 1], dist[i - cols + 1]);
        if (n + 1 < d) d = n + 1;
        if (dg + SQRT2 < d) d = dg + SQRT2;
        dist[i] = d;
      }
    }
    for (let r = rows - 2; r >= 1; r--) {
      const base = r * cols;
      for (let c = cols - 2; c >= 1; c--) {
        const i = base + c;
        if (!mask[i]) continue;
        let d = dist[i];
        const s = Math.min(dist[i + cols], dist[i + 1]);
        const dg = Math.min(dist[i + cols + 1], dist[i + cols - 1]);
        if (s + 1 < d) d = s + 1;
        if (dg + SQRT2 < d) d = dg + SQRT2;
        dist[i] = d;
      }
    }
    return dist;
  }

  /* Zhang-Suen thinning: each ink cell with 2 to 6 neighbours and exactly
   * one 0→1 step around its ring is removed when it is not a corner of the
   * local pattern, in two passes, until nothing changes. The filled area
   * becomes a one-cell skeleton. */
  function thin(mask, cols, rows) {
    const del = new Uint8Array(cols * rows);
    let changed = true;
    let guard = 0;
    while (changed && guard < 600) {
      guard++;
      changed = false;
      for (let step = 0; step < 2; step++) {
        let count = 0;
        for (let r = 1; r < rows - 1; r++) {
          const base = r * cols;
          for (let c = 1; c < cols - 1; c++) {
            const i = base + c;
            if (!mask[i]) continue;
            const p2 = mask[i - cols];
            const p3 = mask[i - cols + 1];
            const p4 = mask[i + 1];
            const p5 = mask[i + cols + 1];
            const p6 = mask[i + cols];
            const p7 = mask[i + cols - 1];
            const p8 = mask[i - 1];
            const p9 = mask[i - cols - 1];
            const b = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
            if (b < 2 || b > 6) continue;
            const a = (p2 === 0 && p3 === 1 ? 1 : 0) + (p3 === 0 && p4 === 1 ? 1 : 0) +
              (p4 === 0 && p5 === 1 ? 1 : 0) + (p5 === 0 && p6 === 1 ? 1 : 0) +
              (p6 === 0 && p7 === 1 ? 1 : 0) + (p7 === 0 && p8 === 1 ? 1 : 0) +
              (p8 === 0 && p9 === 1 ? 1 : 0) + (p9 === 0 && p2 === 1 ? 1 : 0);
            if (a !== 1) continue;
            if (step === 0) {
              if (p2 * p4 * p6 !== 0 || p4 * p6 * p8 !== 0) continue;
            } else {
              if (p2 * p4 * p8 !== 0 || p2 * p6 * p8 !== 0) continue;
            }
            del[i] = 1;
            count++;
          }
        }
        if (count) {
          changed = true;
          for (let i = 0; i < mask.length; i++) if (del[i]) mask[i] = 0;
        }
      }
    }
    return mask;
  }

  /* Skeleton neighbours of a pixel. The four side neighbours always count.
   * A diagonal neighbour counts only when neither of the two cells between
   * them is in the skeleton: when one is, the two pixels are already joined
   * through it and the diagonal would be a false junction (the corner of an
   * L-shaped chain looks like degree 3 otherwise). */
  function stepOf(mask, i, dx, dy, cols) {
    if (dx === 0) return mask[i + dy * cols] ? i + dy * cols : -1;
    if (dy === 0) return mask[i + dx] ? i + dx : -1;
    const j = i + dy * cols + dx;
    if (!mask[j]) return -1;
    if (mask[i + dy * cols] || mask[i + dx]) return -1;
    return j;
  }

  function neighborList(mask, i, cols) {
    const out = [];
    const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
    for (const d of dirs) {
      const j = stepOf(mask, i, d[0], d[1], cols);
      if (j >= 0) out.push(j);
    }
    return out;
  }

  function degrees(mask, cols, rows) {
    const deg = new Uint8Array(cols * rows);
    for (let r = 2; r < rows - 2; r++) {
      const base = r * cols;
      for (let c = 2; c < cols - 2; c++) {
        const i = base + c;
        if (!mask[i]) continue;
        let d = 0;
        for (const j of neighborList(mask, i, cols)) { void j; d++; }
        deg[i] = d;
      }
    }
    return deg;
  }

  /* Short spurs: a chain from an endpoint (degree 1) to a junction (degree 3
   * or more) that is shorter than the local half stroke width is a corner
   * artifact of thinning. Remove it and look again. Chains between two
   * endpoints (a whole isolated stroke) and between two junctions stay. */
  function pruneSpurs(mask, cols, rows, dist) {
    for (let round = 0; round < 200; round++) {
      const deg = degrees(mask, cols, rows);
      const visited = new Uint8Array(cols * rows);
      const seenEdge = new Set();
      let removed = false;
      for (let p = 0; p < mask.length && !removed; p++) {
        if (!mask[p] || deg[p] === 2) continue;
        const pNbrs = neighborList(mask, p, cols);
        for (const q of pNbrs) {
          let chain = [];
          let end = -1;
          if (deg[q] === 2) {
            if (visited[q]) continue;
            let prev = p;
            let cur = q;
            while (deg[cur] === 2) {
              visited[cur] = 1;
              chain.push(cur);
              let next = -1;
              for (const c2 of neighborList(mask, cur, cols)) {
                if (c2 !== prev) { next = c2; break; }
              }
              if (next < 0) break;
              prev = cur;
              cur = next;
            }
            if (deg[cur] === 2) continue;
            end = cur;
          } else {
            const key = p < q ? p + ':' + q : q + ':' + p;
            if (seenEdge.has(key)) continue;
            seenEdge.add(key);
            end = q;
          }
          const pEnd = deg[p] === 1;
          const qEnd = deg[end] === 1;
          if ((pEnd && deg[end] >= 3) || (qEnd && deg[p] >= 3)) {
            const junction = pEnd ? end : p;
            let len = 0;
            let prev = p;
            for (const c2 of chain) {
              len += Math.hypot((prev % cols) - (c2 % cols), Math.floor(prev / cols) - Math.floor(c2 / cols));
              prev = c2;
            }
            len += Math.hypot((prev % cols) - (end % cols), Math.floor(prev / cols) - Math.floor(end / cols));
            const limit = Math.max(MIN_SPUR, PRUNE * dist[junction]);
            if (len < limit || len <= MIN_SPUR) {
              mask[pEnd ? p : end] = 0;
              for (const c2 of chain) mask[c2] = 0;
              removed = true;
              break;
            }
          }
        }
      }
      if (!removed) break;
    }
  }

  function filledAt(grid, x, y) {
    const col = Math.floor((x - grid.x0) / grid.cell);
    const row = Math.floor((y - grid.y0) / grid.cell);
    if (col < 0 || col >= grid.cols || row < 0 || row >= grid.rows) return false;
    return grid.fill[row * grid.cols + col] === 1;
  }

  /* Walk one skeleton chain, collect pixel centres and the two terminal
   * pixels it joins, and turn it into a path in font units. */
  function pixelPoint(grid, px) {
    const c = px % grid.cols;
    const r = (px - c) / grid.cols;
    return {
      x: grid.x0 + (c + 0.5) * grid.cell,
      y: grid.y0 + (r + 0.5) * grid.cell
    };
  }

  function extendEnd(grid, point, inner) {
    let dx = point.x - inner.x;
    let dy = point.y - inner.y;
    const len = Math.hypot(dx, dy);
    if (len < EPS) return point;
    dx /= len;
    dy /= len;
    const step = grid.cell * STEP;
    const col = Math.floor((point.x - grid.x0) / grid.cell);
    const row = Math.floor((point.y - grid.y0) / grid.cell);
    const radius = grid.dist[row * grid.cols + col] || 1;
    const limit = Math.max(3, 2.4 * radius + 1.5) * grid.cell;
    let best = point;
    let bestLen = 0;
    for (let t = step; t <= limit; t += step) {
      const x = point.x + dx * t;
      const y = point.y + dy * t;
      if (!filledAt(grid, x, y)) break;
      best = { x: x, y: y };
      bestLen = t;
    }
    if (bestLen > 0) {
      // Stop a quarter cell inside the edge so the line reaches the outline.
      const back = Math.min(bestLen, grid.cell * 0.3);
      return { x: point.x + dx * (bestLen - back), y: point.y + dy * (bestLen - back) };
    }
    return point;
  }

  function tracePaths(grid) {
    const mask = grid.mask;
    const cols = grid.cols;
    const deg = degrees(mask, cols, grid.rows);
    const raw = [];

    // Junction clusters: junction pixels that touch each other are one node.
    const clusterOf = new Int32Array(cols * grid.rows).fill(-1);
    const clusters = [];
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i] || deg[i] < 3 || clusterOf[i] >= 0) continue;
      const id = clusters.length;
      const stack = [i];
      clusterOf[i] = id;
      let sx = 0, sy = 0, count = 0;
      while (stack.length) {
        const px = stack.pop();
        const c = px % cols;
        const r = (px - c) / cols;
        sx += c;
        sy += r;
        count++;
        for (const q of neighborList(mask, px, cols)) {
          if (deg[q] >= 3 && clusterOf[q] < 0) {
            clusterOf[q] = id;
            stack.push(q);
          }
        }
      }
      clusters.push({ col: sx / count, row: sy / count });
    }
    const nodeAt = function (px) {
      if (deg[px] >= 3) {
        const cl = clusters[clusterOf[px]];
        return {
          x: grid.x0 + (cl.col + 0.5) * grid.cell,
          y: grid.y0 + (cl.row + 0.5) * grid.cell,
          cluster: clusterOf[px],
          endpoint: false
        };
      }
      const pt = pixelPoint(grid, px);
      return { x: pt.x, y: pt.y, cluster: -1, endpoint: deg[px] <= 1 };
    };

    const visited = new Uint8Array(cols * grid.rows);

    // Chains that start and end at an endpoint or a junction.
    for (let p = 0; p < mask.length; p++) {
      if (!mask[p]) continue;
      if (deg[p] === 2) continue;
      if (deg[p] === 0) {
        const pt = pixelPoint(grid, p);
        raw.push({ pts: [pt], closed: false, ends: [true, true] });
        continue;
      }
      for (const q of neighborList(mask, p, cols)) {
        let chain = [];
        let end = -1;
        if (deg[q] === 2) {
          if (visited[q]) continue;
          let prev = p;
          let cur = q;
          while (deg[cur] === 2) {
            visited[cur] = 1;
            chain.push(cur);
            let next = -1;
            for (const c2 of neighborList(mask, cur, cols)) {
              if (c2 !== prev) { next = c2; break; }
            }
            if (next < 0) break;
            prev = cur;
            cur = next;
          }
          if (deg[cur] === 2) continue;
          end = cur;
        } else {
          if (p > q) continue; // a direct node-to-node step is taken once
          end = q;
        }
        const a = nodeAt(p);
        const b = nodeAt(end);
        const pts = [{ x: a.x, y: a.y }];
        for (const px of chain) pts.push(pixelPoint(grid, px));
        pts.push({ x: b.x, y: b.y });
        raw.push({ pts: pts, closed: false, ends: [a.endpoint, b.endpoint] });
      }
    }

    // Loops with no node at all (a ring such as the bowl of O).
    for (let s = 0; s < mask.length; s++) {
      if (!mask[s] || deg[s] !== 2 || visited[s]) continue;
      const pts = [];
      let prev = -1;
      let cur = s;
      for (let guard = 0; guard < mask.length; guard++) {
        visited[cur] = 1;
        pts.push(pixelPoint(grid, cur));
        let next = -1;
        for (const c2 of neighborList(mask, cur, cols)) {
          if (c2 === prev) continue;
          if (c2 === s) { next = -2; break; }
          if (!visited[c2]) { next = c2; break; }
        }
        if (next === -2 || next < 0) break;
        prev = cur;
        cur = next;
      }
      if (pts.length >= 3) raw.push({ pts: pts, closed: true, ends: [false, false] });
    }
    return raw;
  }

  function dist2(a, b) {
    const dx = a.x - b.x, dy = a.y - b.y;
    return dx * dx + dy * dy;
  }

  function pathLength(pts, closed) {
    let len = 0;
    const n = pts.length;
    for (let i = 1; i < n; i++) {
      len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    }
    // A closed loop also has the edge from its last point back to its first.
    if (closed && n > 1) len += Math.hypot(pts[0].x - pts[n - 1].x, pts[0].y - pts[n - 1].y);
    return len;
  }

  /* Douglas-Peucker on an open polyline between indices a and b. */
  function dpOpen(pts, eps) {
    const n = pts.length;
    if (n < 3) return pts.slice();
    const keep = new Uint8Array(n);
    keep[0] = 1;
    keep[n - 1] = 1;
    const stack = [[0, n - 1]];
    while (stack.length) {
      const range = stack.pop();
      const a = range[0], b = range[1];
      const ax = pts[a].x, ay = pts[a].y;
      const bx = pts[b].x, by = pts[b].y;
      const dx = bx - ax, dy = by - ay;
      const len = Math.hypot(dx, dy);
      let worst = -1;
      let worstD = eps;
      for (let i = a + 1; i < b; i++) {
        const p = pts[i];
        let d;
        if (len < EPS) d = Math.hypot(p.x - ax, p.y - ay);
        else d = Math.abs((p.x - ax) * dy - (p.y - ay) * dx) / len;
        if (d > worstD) { worstD = d; worst = i; }
      }
      if (worst >= 0) {
        keep[worst] = 1;
        stack.push([a, worst]);
        stack.push([worst, b]);
      }
    }
    const out = [];
    for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i]);
    return out;
  }

  function simplify(pts, eps, closed) {
    if (pts.length < 3) return pts.slice();
    if (!closed) return dpOpen(pts, eps);
    // Closed loop: split at the point farthest from the first point.
    let far = 1;
    let best = -1;
    for (let i = 2; i < pts.length; i++) {
      const d = dist2(pts[0], pts[i]);
      if (d > best) { best = d; far = i; }
    }
    const a = dpOpen(pts.slice(0, far + 1), eps);
    const b = dpOpen(pts.slice(far).concat([pts[0]]), eps);
    const out = a.slice(0, a.length - 1).concat(b.slice(0, b.length - 1));
    return out.length >= 3 ? out : pts.slice();
  }

  function chaikin(pts, closed) {
    const n = pts.length;
    if (n < 3) return pts.slice();
    const out = [];
    if (closed) {
      for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
        out.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
      }
    } else {
      out.push(pts[0]);
      for (let i = 0; i < n - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
        out.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
      }
      out.push(pts[n - 1]);
    }
    return out;
  }

  function roundPoints(pts, closed) {
    const out = [];
    for (const p of pts) {
      const q = { x: Math.round(p.x), y: Math.round(p.y) };
      const last = out[out.length - 1];
      if (last && last.x === q.x && last.y === q.y) continue;
      out.push(q);
    }
    if (closed && out.length > 1) {
      const a = out[0], b = out[out.length - 1];
      if (a.x === b.x && a.y === b.y) out.pop();
    }
    return out;
  }

  /* The center stroke line of a glyph: an array of paths, each
   * { closed: boolean, points: [{ x, y }, …] } in font units. Paths are
   * sorted longest first. Empty when the glyph has no filled outline. */
  function skeleton(contours, options) {
    const opt = options && typeof options === 'object' ? options : {};
    const resolution = Number.isFinite(opt.resolution) && opt.resolution >= 24 ? Math.min(600, opt.resolution) : RES;
    const rings = ringsOf(contours);
    if (!rings.length) return [];
    const box = ringBounds(rings);
    if (!(box.xMax > box.xMin + EPS) || !(box.yMax > box.yMin + EPS)) return [];

    const span = Math.max(box.xMax - box.xMin, box.yMax - box.yMin);
    const cell = span / resolution;
    const g = rasterize(rings, box, cell);
    g.fill = g.mask.slice();
    const dist = distanceField(g.mask, g.cols, g.rows);
    g.dist = dist;
    thin(g.mask, g.cols, g.rows);
    pruneSpurs(g.mask, g.cols, g.rows, dist);
    const raw = tracePaths(g);

    const paths = [];
    for (const item of raw) {
      let pts = item.pts;
      if (item.closed) {
        if (pts.length < 3) continue;
      } else if (pts.length === 1) {
        // A dot (a filled spot thinned to one cell): one point in its middle.
        const q = roundPoints(pts, false)[0];
        if (q) paths.push({ closed: false, points: [q], length: 0 });
        continue;
      } else {
        // Carry open ends out to the edge of the glyph.
        if (item.ends[0] && pts.length >= 3) {
          const inner = pts[Math.min(3, pts.length - 1)];
          const moved = extendEnd(g, pts[0], inner);
          pts = [moved].concat(pts.slice(1));
        }
        if (item.ends[1] && pts.length >= 3) {
          const inner = pts[Math.max(0, pts.length - 4)];
          const moved = extendEnd(g, pts[pts.length - 1], inner);
          pts = pts.slice(0, pts.length - 1).concat([moved]);
        }
      }
      let work = simplify(pts, g.cell * 0.7, item.closed);
      for (let s = 0; s < CHAIKIN_STEPS; s++) work = chaikin(work, item.closed);
      work = simplify(work, g.cell * SIMPLIFY, item.closed);
      work = roundPoints(work, item.closed);
      if (item.closed && work.length < 3) continue;
      if (!item.closed && work.length < 2) continue;
      const len = pathLength(work, item.closed);
      if (item.closed ? len < g.cell * 4 : len < Math.max(g.cell * 1.1, 0.8)) continue;
      paths.push({ closed: item.closed, points: work, length: Math.round(len) });
    }
    if (!paths.length) {
      // Safety net: a filled glyph always has a center (the middle of its ink).
      let sx = 0, sy = 0, n = 0;
      for (let i = 0; i < g.fill.length; i++) {
        if (!g.fill[i]) continue;
        const c = i % g.cols;
        const r = (i - c) / g.cols;
        sx += c + 0.5;
        sy += r + 0.5;
        n++;
      }
      if (n) {
        paths.push({
          closed: false,
          points: [{ x: Math.round(g.x0 + sx / n * g.cell), y: Math.round(g.y0 + sy / n * g.cell) }],
          length: 0
        });
      }
    }
    paths.sort(function (a, b) { return b.length - a.length; });
    return paths.map(function (p) { return { closed: p.closed, points: p.points }; });
  }

  /* Short facts about a set of paths, for the status line. */
  function stats(paths) {
    let points = 0;
    let length = 0;
    let closed = 0;
    let dots = 0;
    const list = paths || [];
    for (const p of list) {
      const n = p.points.length;
      points += n;
      if (n === 1) dots++; // a filled shape with no stroke to follow
      length += pathLength(p.points, p.closed);
      if (p.closed) closed++;
    }
    return {
      paths: list.length,
      lines: list.length - dots,
      dots: dots,
      closed: closed,
      open: list.length - closed,
      points: points,
      length: Math.round(length)
    };
  }

  return {
    RES: RES,
    PAD: PAD,
    skeleton: skeleton,
    stats: stats,
    pathLength: pathLength
  };
});
