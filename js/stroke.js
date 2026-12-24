/* FontCraft — center stroke lines (js/stroke.js).
 *
 * Build 28–30: the center stroke line of a glyph follows the pen, and lines
 * are trimmed at the points where they meet. Build 30 adds a second kind of
 * line: the follow line for calligraphy (option line: 'follow'). The outlines are flattened and
 * filled (nonzero winding, the TrueType rule) into a fine grid, the filled
 * cells are thinned to a one-cell skeleton (Zhang-Suen) and short corner
 * spurs at junctions are pruned. The skeleton is then read as a graph of
 * chains:
 *   - junctions joined by a very short bridge chain become one node only
 *     when the arms there pair straight through, as lines that cross do
 *     (x, X, the waist of 8, the loop of &). A bridge that is part of one
 *     line (the stem of a, the arm of K) leaves an arm without a straight
 *     partner, so the junctions stay apart and the bridge is a chain;
 *   - at a junction the two arms that carry on straightest are joined, pair
 *     by pair: a line passes through the junction like a pen and stops
 *     where it meets the next line (the crossbar of H, the arm of K);
 *   - a sharp turn inside a chain is a corner. Corners join inside one
 *     stroke when the glyph has no junction (L, V, W, N, Z, 5, 7, 1), or
 *     when the corner is pointed but open enough (the flag of 1). A sharper
 *     point where two lines meet (the apex of A) is an intersection: each
 *     line is trimmed there, and square corners in a glyph with junctions
 *     (E, F, P, B, R) end the stroke there, as a pen would;
 *   - a stroke starts where a person starts to write: a stroke with a corner,
 *     or a straight line trimmed at a corner (the diagonals of A), starts at
 *     its left end; a smooth stroke starts at its top end; a closed loop
 *     (O, 0) runs counter-clockwise from the top;
 *   - strokes come out in writing order: dots last, then top to bottom, then
 *     left to right;
 *   - the follow line (line: 'follow', the pen path for calligraphy) reads
 *     the same graph as a hand writes it: a corner in a part with junctions
 *     joins from 95° on (e is one stroke), the pen may close a loop back at
 *     the junction where the stroke started, it goes out along a short cusp
 *     and back on the same line (the middle of 3), and a stroke that grows
 *     out of another stroke starts at the junction end (the shoulder of r).
 *     Every other glyph gives the same line as the true shape.
 * Open ends are carried out to the edge of the glyph, and each stroke is
 * smoothed (Chaikin) and simplified (Douglas-Peucker). The result is in font
 * units. It is a guide, never part of the font.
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

  const RES = 220;         // cells across the longest side of the glyph
  const PAD = 3;           // empty cells around the glyph
  const FLAT_TOL = 0.25;   // curve flattening for the fill, font units
  const PRUNE = 1.15;      // spur limit, times the local half stroke width (cells)
  const MIN_SPUR = 2.5;    // spurs shorter than this many cells are always dropped
  const CHAIKIN_STEPS = 2; // corner cutting steps on every stroke
  const SIMPLIFY = 0.4;    // Douglas-Peucker limit after smoothing, in cells
  const STEP = 0.25;       // endpoint extension step, in cells
  const CORNER_WIN = 0.9;  // corner window, times the local half stroke width (cells)
  const CORNER_TURN = 1.3; // rad (about 74°): a square corner turns the line by at least this much
  const CORNER_LOCAL = 0.72; // a square corner makes most of its turn inside the window
  const CORNER_POINT = 2.2; // rad (about 126°): a pointed corner is sharp at any width
  const SHARP_TURN = 1.9;  // rad (about 109°): a pointed corner (turn at least this) stays one stroke in a glyph with junctions (flag of 1)
  const CROSS_TURN = 2.25; // rad (about 129°): a sharper corner is where two lines meet and trim, not one stroke (apex of A)
  const ARM_CELLS = 18;    // cells along a chain used for the arm direction at a junction
  const MIN_PAIR = 1.15;   // rad (about 66°): two arms join at a junction when nearly opposite
  const BRIDGE = 4.5;      // candidate bridge: junctions across a chain shorter than this times the half stroke width
  const CROSS_PAIR = 2.6;  // rad (about 149°): arms pair straight through at a crossing only when nearly opposite
  const FOLLOW_TURN = 1.65; // rad (about 95°): in the follow line a corner turns at this angle and the pen stays down (e)
  const CUSP_CELLS = 40;    // follow line: a cusp (the middle of 3) is a dead-end arm shorter than this, in cells
  const CUSP_TURN = 2.09;   // rad (about 120°): a cusp arm leaves the junction opposite to both arms beside it
  const CUSP_OPEN = 1.75;   // rad (about 100°): the two arms beside a cusp leave the junction together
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

  /* Read the skeleton as a graph: chains between nodes (junction clusters and
   * free endpoints), pure loops with no node, and single-pixel dots. Each
   * chain keeps the ids of the nodes at its two ends. */
  function traceGraph(grid) {
    const mask = grid.mask;
    const cols = grid.cols;
    const deg = degrees(mask, cols, grid.rows);
    const chains = [];
    const loops = [];
    const dots = [];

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
          key: 'c' + clusterOf[px],
          type: 'c'
        };
      }
      const pt = pixelPoint(grid, px);
      return { x: pt.x, y: pt.y, key: 'e' + px, type: deg[px] <= 1 ? 'e' : 'k' };
    };

    const visited = new Uint8Array(cols * grid.rows);

    // Chains that start and end at an endpoint or a junction.
    for (let p = 0; p < mask.length; p++) {
      if (!mask[p]) continue;
      if (deg[p] === 2) continue;
      if (deg[p] === 0) {
        dots.push(pixelPoint(grid, p));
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
        chains.push({ pts: pts, a: { t: a.type, id: a.key }, b: { t: b.type, id: b.key } });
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
      if (pts.length >= 3) loops.push({ pts: pts });
    }
    return { chains: chains, loops: loops, dots: dots, clusters: clusters };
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

  /* Corners inside a polyline. The direction is read on the two sides of a
   * pixel, over CORNER_WIN half stroke widths:
   *   far   = turn between the straight parts before and after the window;
   *   near  = turn between the two halves of the window itself.
   * A square corner (the corners of E, D, 5) turns the line by about 90° and
   * most of that turn sits inside the window. A pointed corner (the apex of
   * A) turns it by far more. A round shoulder (the humps of m) turns it by
   * less and spreads the turn out. Corners close to a chain end are left
   * out: the skeleton bends there because of the node, not the pen. */
  function cornerIndices(pts, closed, grid) {
    const n = pts.length;
    if (n < 5) return [];
    const cols = grid.cols;
    const dist = grid.dist;
    const winOf = function (i) {
      const col = Math.floor((pts[i].x - grid.x0) / grid.cell);
      const row = Math.floor((pts[i].y - grid.y0) / grid.cell);
      const r = col >= 0 && col < cols && row >= 0 && row < grid.rows ? dist[row * cols + col] || 1 : 1;
      return Math.max(3, Math.min(14, Math.round(r * CORNER_WIN)));
    };
    const at = function (i) { return closed ? pts[((i % n) + n) % n] : pts[i]; };
    const turnOf = function (a, b, c, d) {
      const v1x = b.x - a.x, v1y = b.y - a.y, v2x = d.x - c.x, v2y = d.y - c.y;
      const l1 = Math.hypot(v1x, v1y), l2 = Math.hypot(v2x, v2y);
      if (l1 < EPS || l2 < EPS) return 0;
      return Math.acos(Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2))));
    };
    const far = new Float32Array(n);
    const near = new Float32Array(n);
    const wins = new Int32Array(n);
    const score = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      if (!closed && (i === 0 || i === n - 1)) continue;
      const w = winOf(i);
      wins[i] = w;
      if (closed ? w * 4 >= n : (i < 3 * w || i > n - 1 - 3 * w)) continue;
      far[i] = turnOf(at(i - 2 * w), at(i - w), at(i + w), at(i + 2 * w));
      near[i] = turnOf(at(i - w), at(i), at(i), at(i + w));
      const isCorner = (far[i] >= CORNER_TURN && near[i] >= CORNER_LOCAL) || far[i] >= CORNER_POINT;
      if (isCorner) score[i] = far[i] + 0.5 * near[i];
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      if (!score[i]) continue;
      const w = wins[i];
      let best = true;
      for (let d = -2 * w; d <= 2 * w && best; d++) {
        if (d === 0) continue;
        let j = i + d;
        if (closed) j = ((j % n) + n) % n;
        else if (j < 1 || j > n - 2) continue;
        if (score[j] > score[i] || (score[j] === score[i] && d < 0)) best = false;
      }
      if (best) out.push({ i: i, turn: far[i] });
    }
    return out;
  }

  function signedArea(pts) {
    let s = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      s += a.x * b.y - b.x * a.y;
    }
    return s / 2;
  }

  /* The center stroke line of a glyph: an array of paths, each
   * { closed: boolean, points: [{ x, y }, …] } in font units, in writing
   * order (stroke 1 first). Empty when the glyph has no filled outline.
   * Options: resolution (cells), char (a letter with its own direction
   * rule), line ('shape' = true shape, the default; 'follow' = the pen path
   * for calligraphy). */
  function skeleton(contours, options) {
    const opt = options && typeof options === 'object' ? options : {};
    const resolution = Number.isFinite(opt.resolution) && opt.resolution >= 24 ? Math.min(600, opt.resolution) : RES;
    // A few characters break the usual direction rule: 5, J and j start at
    // their top end even though a corner would send the start to the left.
    const startHigh = opt.char === '5' || opt.char === 'J' || opt.char === 'j';
    const follow = opt.line === 'follow'; // the pen path for calligraphy (true shape is the default line)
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
    const graph = traceGraph(g);
    const cols = g.cols;
    void cols;

    /* ---- 1. A crossing of two lines: junctions joined by a very short
     * bridge chain become one node. The merge holds only when the arms at
     * the merged node pair straight through, as lines that cross do (x, X,
     * the waist of 8, the loop of &). A bridge that is part of one line
     * (the stem of a, the arm of K, the leg junction of k) leaves an arm
     * without a straight partner: the junctions stay apart, the bridge is a
     * chain like the others, and each line is trimmed where it meets the
     * next line. ---- */
    const parent = graph.clusters.map(function (_, i) { return i; });
    const findC = function (i) {
      let r = i;
      while (parent[r] !== r) r = parent[r];
      while (parent[i] !== r) { const n = parent[i]; parent[i] = r; i = n; }
      return r;
    };
    const bridges = new Set();
    const cand = [];
    const isCand = new Uint8Array(graph.chains.length);
    for (let ci = 0; ci < graph.chains.length; ci++) {
      const ch = graph.chains[ci];
      if (ch.a.t !== 'c' || ch.b.t !== 'c' || ch.a.id === ch.b.id) continue;
      const ia = Number(ch.a.id.slice(1)), ib = Number(ch.b.id.slice(1));
      const ca = graph.clusters[ia], cb = graph.clusters[ib];
      const da = dist[Math.round(ca.row) * cols + Math.round(ca.col)] || 1;
      const db = dist[Math.round(cb.row) * cols + Math.round(cb.col)] || 1;
      if (pathLength(ch.pts, false) <= BRIDGE * Math.min(da, db) * cell) {
        cand.push({ ci: ci, ia: ia, ib: ib });
        isCand[ci] = 1;
      }
    }
    // Direction of a chain into the node it touches (the arm direction).
    const armIn = function (pts, atEnd) {
      const n = pts.length;
      const k = Math.min(ARM_CELLS, n - 1);
      const p = atEnd ? pts[n - 1] : pts[0];
      const q = atEnd ? pts[n - 1 - k] : pts[k];
      const dx = p.x - q.x, dy = p.y - q.y;
      const l = Math.hypot(dx, dy);
      if (l < EPS) return { dx: 0, dy: 0 };
      return { dx: dx / l, dy: dy / l };
    };
    const tmpParent = graph.clusters.map(function (_, i) { return i; });
    const tmpFind = function (i) { while (tmpParent[i] !== i) i = tmpParent[i]; return i; };
    for (const c of cand) {
      const ra = tmpFind(c.ia), rb = tmpFind(c.ib);
      if (ra !== rb) tmpParent[ra] = rb;
    }
    const groups = new Map();
    for (const c of cand) {
      const r = tmpFind(c.ia);
      let g2 = groups.get(r);
      if (!g2) { g2 = { bridges: [], members: new Set() }; groups.set(r, g2); }
      g2.bridges.push(c);
      g2.members.add(c.ia);
      g2.members.add(c.ib);
    }
    for (const g2 of groups.values()) {
      const arms = [];
      for (let ci = 0; ci < graph.chains.length; ci++) {
        if (isCand[ci]) continue;
        const ch = graph.chains[ci];
        if (ch.a.t === 'c' && g2.members.has(Number(ch.a.id.slice(1)))) {
          const d = armIn(ch.pts, false);
          arms.push({ dx: d.dx, dy: d.dy });
        }
        if (ch.b.t === 'c' && g2.members.has(Number(ch.b.id.slice(1)))) {
          const d = armIn(ch.pts, true);
          arms.push({ dx: d.dx, dy: d.dy });
        }
      }
      if (arms.length < 4 || (arms.length & 1)) continue;
      const cands = [];
      for (let i = 0; i < arms.length; i++) {
        for (let j = i + 1; j < arms.length; j++) {
          const a = arms[i], b = arms[j];
          cands.push({ i: i, j: j, ang: Math.acos(Math.max(-1, Math.min(1, a.dx * b.dx + a.dy * b.dy))) });
        }
      }
      cands.sort(function (p, q) { return q.ang - p.ang || p.i - q.i || p.j - q.j; });
      const taken = new Uint8Array(arms.length);
      for (const p of cands) {
        if (taken[p.i] || taken[p.j] || p.ang < CROSS_PAIR) continue;
        taken[p.i] = 1;
        taken[p.j] = 1;
      }
      let ok = true;
      for (let i = 0; i < arms.length; i++) if (!taken[i]) ok = false;
      if (!ok) continue;
      for (const c of g2.bridges) {
        const ra = findC(c.ia), rb = findC(c.ib);
        if (ra !== rb) parent[ra] = rb;
        bridges.add(c.ci);
      }
    }
    const merged = new Map();
    for (let i = 0; i < graph.clusters.length; i++) {
      const r = findC(i);
      const c = graph.clusters[i];
      let m = merged.get(r);
      if (!m) { m = { col: 0, row: 0, n: 0 }; merged.set(r, m); }
      m.col += c.col;
      m.row += c.row;
      m.n++;
    }

    /* ---- 2. Which chains belong to a part of the glyph with a junction? ---- */
    const keyRoot = new Map();
    const kfind = function (x) {
      let p = keyRoot.get(x);
      if (p === undefined) { keyRoot.set(x, x); return x; }
      if (p === x) return x;
      const r = kfind(p);
      keyRoot.set(x, r);
      return r;
    };
    const kunion = function (a, b) {
      const ra = kfind(a), rb = kfind(b);
      if (ra !== rb) keyRoot.set(ra, rb);
    };
    const clusterKey = function (id) { return 'c' + findC(Number(String(id).slice(1))); };
    const endKey = function (e) { return e.t === 'c' ? clusterKey(e.id) : e.id; };
    for (let ci = 0; ci < graph.chains.length; ci++) {
      if (bridges.has(ci)) continue;
      const ch = graph.chains[ci];
      kunion(endKey(ch.a), endKey(ch.b));
    }
    const junctionRoots = new Set();
    for (const r of merged.keys()) junctionRoots.add(kfind('c' + r));

    /* ---- 3. Cut chains at corners and build the arm graph. ---- */
    const nodes = [];
    const nodeAt = new Map();
    const getNode = function (key, type, x, y, extra) {
      let idx = nodeAt.get(key);
      if (idx !== undefined) return idx;
      idx = nodes.length;
      const node = { key: key, type: type, x: x, y: y, arms: [], turn: 0, compJ: false, cut: false };
      if (extra) { node.turn = extra.turn || 0; node.compJ = !!extra.compJ; node.cut = !!extra.cut; }
      nodes.push(node);
      nodeAt.set(key, idx);
      return idx;
    };
    let cornerSeq = 0;
    const segments = [];
    const addPiece = function (pts, aKey, bKey) {
      if (pts.length < 2) return;
      segments.push({ pts: pts, aNode: nodeAt.get(aKey), bNode: nodeAt.get(bKey) });
    };

    for (let ci = 0; ci < graph.chains.length; ci++) {
      if (bridges.has(ci)) continue;
      const ch = graph.chains[ci];
      const aKey = endKey(ch.a), bKey = endKey(ch.b);
      const compJ = junctionRoots.has(kfind(aKey));
      // Nodes at the two ends of the raw chain.
      const ea = ch.a, eb = ch.b;
      if (ea.t === 'c' || eb.t === 'c' || ea.t === 'e' || eb.t === 'e') {
        const key = function (e) { return e.t === 'c' ? 'c' + findC(Number(String(e.id).slice(1))) : e.id; };
        if (ea.t === 'c') {
          const m = merged.get(findC(Number(String(ea.id).slice(1))));
          getNode(aKey, 'c', g.x0 + (m.col / m.n + 0.5) * cell, g.y0 + (m.row / m.n + 0.5) * cell);
        } else if (ea.t === 'e') {
          getNode(aKey, 'e', ch.pts[0].x, ch.pts[0].y);
        }
        if (eb.t === 'c') {
          const m = merged.get(findC(Number(String(eb.id).slice(1))));
          getNode(bKey, 'c', g.x0 + (m.col / m.n + 0.5) * cell, g.y0 + (m.row / m.n + 0.5) * cell);
        } else if (eb.t === 'e') {
          getNode(bKey, 'e', ch.pts[ch.pts.length - 1].x, ch.pts[ch.pts.length - 1].y);
        }
        void key;
      }
      const corners = cornerIndices(ch.pts, false, g).filter(function (c) {
        return c.i >= 2 && c.i <= ch.pts.length - 3;
      });
      let start = 0;
      let fromKey = aKey;
      for (const c of corners) {
        const key = 'k' + (cornerSeq++);
        const px = ch.pts[c.i];
        getNode(key, 'k', px.x, px.y, { turn: c.turn, compJ: compJ, cut: false });
        addPiece(ch.pts.slice(start, c.i + 1), fromKey, key);
        start = c.i;
        fromKey = key;
      }
      addPiece(ch.pts.slice(start), fromKey, bKey);
    }

    // Pure loops: cut at their corners, or keep as one closed loop.
    const closedLoops = [];
    for (const loop of graph.loops) {
      // A plain ring is one loop, square corners and all. A ring with just
      // two square corners is a bowl joined to a stem (the bowl of D): cut
      // it there so the stem is its own stroke.
      const cs = cornerIndices(loop.pts, true, g);
      if (cs.length !== 2) { closedLoops.push(loop.pts); continue; }
      const n = loop.pts.length;
      const keys = cs.map(function (c) {
        const key = 'k' + (cornerSeq++);
        const px = loop.pts[c.i];
        getNode(key, 'k', px.x, px.y, { turn: c.turn, compJ: false, cut: true });
        return { key: key, i: c.i };
      });
      for (let k = 0; k < keys.length; k++) {
        const from = keys[k], to = keys[(k + 1) % keys.length];
        const arr = [];
        let i = from.i;
        for (let guard = 0; guard <= n; guard++) {
          arr.push(loop.pts[i]);
          if (i === to.i) break;
          i = (i + 1) % n;
        }
        addPiece(arr, from.key, to.key);
      }
    }

    /* ---- 4. Arms at every node, and the pairing that makes pen strokes. ---- */
    for (let si = 0; si < segments.length; si++) {
      const s = segments[si];
      const n = s.pts.length;
      // The arm direction is where the chain comes from, ARM_CELLS cells
      // away from the node. A long look escapes the junction blob, where
      // the skeleton bends for no reason a pen cares about.
      const k = Math.min(ARM_CELLS, n - 1);
      const a = s.pts[0], aFar = s.pts[k];
      let dx = a.x - aFar.x, dy = a.y - aFar.y;
      let l = Math.hypot(dx, dy);
      if (l < EPS) { dx = 0; dy = 0; } else { dx /= l; dy /= l; }
      nodes[s.aNode].arms.push({ id: si * 2, seg: si, side: 0, dx: dx, dy: dy });
      const b = s.pts[n - 1], bFar = s.pts[n - 1 - k];
      dx = b.x - bFar.x;
      dy = b.y - bFar.y;
      l = Math.hypot(dx, dy);
      if (l < EPS) { dx = 0; dy = 0; } else { dx /= l; dy /= l; }
      nodes[s.bNode].arms.push({ id: si * 2 + 1, seg: si, side: 1, dx: dx, dy: dy });
    }
    const mate = new Int32Array(segments.length * 2).fill(-1);
    const pairArms = function (a, b) { mate[a.id] = b.id; mate[b.id] = a.id; };
    for (const node of nodes) {
      const arms = node.arms;
      if (arms.length < 2) continue;
      if (node.type === 'c') {
        const cand = [];
        for (let i = 0; i < arms.length; i++) {
          for (let j = i + 1; j < arms.length; j++) {
            const a = arms[i], b = arms[j];
            const dot = a.dx * b.dx + a.dy * b.dy;
            const ang = Math.acos(Math.max(-1, Math.min(1, dot)));
            if (ang >= MIN_PAIR) cand.push({ a: a, b: b, ang: ang });
          }
        }
        cand.sort(function (p, q) { return q.ang - p.ang || p.a.id - q.a.id || p.b.id - q.b.id; });
        const used = new Set();
        for (const c of cand) {
          if (used.has(c.a.id) || used.has(c.b.id)) continue;
          used.add(c.a.id);
          used.add(c.b.id);
          pairArms(c.a, c.b);
        }
      } else if (node.type === 'k') {
        if (arms.length === 2 && !node.cut && (!node.compJ || (node.turn >= (follow ? FOLLOW_TURN : SHARP_TURN) && node.turn < CROSS_TURN))) {
          pairArms(arms[0], arms[1]);
        }
      }
    }

    // Follow line: at a junction with three arms, a short arm that ends free
    // and leaves opposite to both other arms is a cusp (the middle of 3).
    const cusps = [];
    if (follow) {
      const armAng = function (p, q) {
        return Math.acos(Math.max(-1, Math.min(1, p.dx * q.dx + p.dy * q.dy)));
      };
      for (let ni = 0; ni < nodes.length; ni++) {
        const node = nodes[ni];
        if (node.type !== 'c' || node.arms.length !== 3) continue;
        for (const a of node.arms) {
          const seg = segments[a.seg];
          const other = a.side === 0 ? seg.bNode : seg.aNode;
          if (nodes[other].type !== 'e') continue;
          if (pathLength(seg.pts, false) > cell * CUSP_CELLS) continue;
          const beside = node.arms.filter(function (q) { return q !== a; });
          if (armAng(a, beside[0]) < CUSP_TURN || armAng(a, beside[1]) < CUSP_TURN) continue;
          if (armAng(beside[0], beside[1]) > CUSP_OPEN) continue;
          cusps.push({ node: ni, seg: a.seg, tip: other });
        }
      }
    }

    /* ---- 5. Walk the chains into pen strokes. ---- */
    const used = new Uint8Array(segments.length);
    const rawStrokes = [];
    const walkAll = function () {
      used.fill(0);
      rawStrokes.length = 0;
      const walk = function (startHalf) {
        const seq = [];
        let h = startHalf;
        let closed = false;
        let cornerJoins = 0;
        let repeat = false;
        const seenJ = [];
        const joinedCorners = [];
        let lastJ = -1;
        for (let guard = 0; guard <= segments.length + 2; guard++) {
          const seg = h >> 1, side = h & 1;
          if (used[seg]) break;
          used[seg] = 1;
          const s = segments[seg];
          seq.push({ seg: seg, side: side });
          const exitSide = side ^ 1;
          const exitNode = exitSide === 0 ? s.aNode : s.bNode;
          const other = (seg << 1) | exitSide;
          const nxt = mate[other];
          if (nodes[exitNode].type === 'c') {
            seenJ.push(exitNode);
            lastJ = exitNode;
          }
          if (nxt < 0) break;
          if (nodes[exitNode].type === 'k') {
            cornerJoins++;
            joinedCorners.push(exitNode);
          }
          if (nxt === startHalf) { closed = true; break; }
          h = nxt;
        }
        // A pen stroke that comes back to the same junction is two strokes
        // joined at a corner (the top of a 4). In the follow line the junction
        // where the stroke ends may repeat: the pen closes a loop there (e).
        for (let i = 0; i < seenJ.length && !repeat; i++) {
          for (let j = i + 1; j < seenJ.length; j++) {
            if (seenJ[i] !== seenJ[j]) continue;
            if (follow && seenJ[i] === lastJ) continue;
            repeat = true;
            break;
          }
        }
        const pts = [];
        let freeStart = false, freeEnd = false, cornerEnd = false, juncStart = false, juncEnd = false;
        let entryIdx = -1, exitIdx = -1, firstLen = 0;
        for (let k = 0; k < seq.length; k++) {
          const s = segments[seq[k].seg];
          const arr = seq[k].side === 0 ? s.pts : s.pts.slice().reverse();
          const entryNode = seq[k].side === 0 ? s.aNode : s.bNode;
          const exitNode = seq[k].side === 0 ? s.bNode : s.aNode;
          if (k === 0) {
            freeStart = nodes[entryNode].type === 'e';
            cornerEnd = nodes[entryNode].type === 'k';
            juncStart = nodes[entryNode].type === 'c';
            entryIdx = entryNode;
            firstLen = arr.length;
            for (const p of arr) pts.push(p);
          } else {
            for (let j = 1; j < arr.length; j++) pts.push(arr[j]);
          }
          if (k === seq.length - 1) {
            freeEnd = nodes[exitNode].type === 'e';
            if (nodes[exitNode].type === 'k') cornerEnd = true;
            juncEnd = nodes[exitNode].type === 'c';
            exitIdx = exitNode;
          }
        }
        if (closed && pts.length > 1) pts.pop(); // the last point repeats the first
        // A straight stroke that starts or ends at a corner node is a line
        // that stops at the point where it meets another line (a diagonal
        // of A); like a stroke with a joined corner it starts at its left end.
        let straight = false;
        if (cornerEnd && !closed && pts.length >= 2) {
          const p0 = pts[0], p1 = pts[pts.length - 1];
          const dx = p1.x - p0.x, dy = p1.y - p0.y;
          const len = Math.hypot(dx, dy);
          let dev = 0;
          for (let i = 1; i < pts.length - 1; i++) {
            const d = len < EPS ? Math.hypot(pts[i].x - p0.x, pts[i].y - p0.y) : Math.abs((pts[i].x - p0.x) * dy - (pts[i].y - p0.y) * dx) / len;
            if (d > dev) dev = d;
          }
          straight = dev <= 0.08 * len;
        }
        return { pts: pts, closed: closed, freeStart: freeStart, freeEnd: freeEnd, juncStart: juncStart, juncEnd: juncEnd, angular: cornerJoins > 0 || straight, repeat: repeat, joinedCorners: joinedCorners, fseg: seq[0].seg, entry: entryIdx, exit: exitIdx, firstLen: firstLen, segCount: seq.length };
      };
      // Open strokes: begin at a half-end that nothing pairs with.
      for (let h = 0; h < segments.length * 2; h++) {
        if (used[h >> 1] || mate[h] >= 0) continue;
        rawStrokes.push(walk(h));
      }
      // Closed strokes: a cycle where every half-end is paired.
      for (let h = 0; h < segments.length * 2; h += 2) {
        if (used[h >> 1]) continue;
        rawStrokes.push(walk(h));
      }
    };
    // Follow line: the pen goes out along a cusp and comes back on the same
    // line, then goes on with the stroke that starts at the junction (3).
    const mergeCusps = function () {
      for (const cusp of cusps) {
        let ix = -1, iy = -1;
        for (let i = 0; i < rawStrokes.length; i++) {
          const st = rawStrokes[i];
          if (!st || st.closed || !st.segCount) continue;
          if (st.fseg === cusp.seg && st.entry === cusp.tip && st.segCount > 1 && st.exit !== cusp.node && ix < 0) ix = i;
          else if (st.exit === cusp.node && iy < 0) iy = i;
        }
        if (ix < 0 || iy < 0) continue;
        const X = rawStrokes[ix], Y = rawStrokes[iy];
        const back = Y.pts.slice().reverse();
        // Carry the cusp tip out to the ink edge, as a free end does.
        const tipRaw = X.pts[0];
        const tipExt = X.firstLen >= 3 ? extendEnd(g, tipRaw, X.pts[1]) : tipRaw;
        const merged = {
          pts: X.pts.slice().reverse().concat(X.pts.slice(1, X.firstLen), back.slice(1)),
          closed: false, freeStart: X.freeEnd, freeEnd: Y.freeStart,
          juncStart: false, juncEnd: false,
          angular: !!(X.angular || Y.angular), repeat: false, joinedCorners: [],
          tip: { raw: tipRaw, ext: tipExt }
        };
        rawStrokes[ix] = merged;
        rawStrokes.splice(iy, 1);
      }
    };
    for (let pass = 0; pass < 12; pass++) {
      walkAll();
      if (cusps.length) mergeCusps();
      const bad = rawStrokes.find(function (st) { return st.repeat && st.joinedCorners.length; });
      if (!bad) break;
      // Break the sharpest joined corner of the stroke that crosses itself.
      let worst = bad.joinedCorners[0];
      for (const ci of bad.joinedCorners) {
        if (nodes[ci].turn > nodes[worst].turn) worst = ci;
      }
      const arms = nodes[worst].arms;
      mate[arms[0].id] = -1;
      mate[arms[1].id] = -1;
    }
    for (const pts of closedLoops) rawStrokes.push({ pts: pts, closed: true, freeStart: false, freeEnd: false, angular: false });

    /* ---- 6. Smooth each stroke, set its direction, and sort them. ---- */
    const paths = [];
    const smoothOpen = function (pts, freeStart, freeEnd, juncStart, juncEnd, turn) {
      let work = pts;
      if (work.length === 1) {
        const q = roundPoints(work, false)[0];
        return q ? { points: [q], length: 0, dot: true } : null;
      }
      if (work.length <= 4 || pathLength(work, false) < cell * 1.6) {
        // A tiny skeleton piece is a dot (the dot of i, ! or ?).
        let sx = 0, sy = 0;
        for (const p of work) { sx += p.x; sy += p.y; }
        return { points: [{ x: Math.round(sx / work.length), y: Math.round(sy / work.length) }], length: 0, dot: true };
      }
      // Carry the two raw pen ends out to the edge of the glyph.
      if (freeStart && work.length >= 3) {
        const moved = extendEnd(g, work[0], work[Math.min(3, work.length - 1)]);
        work = [moved].concat(work.slice(1));
      }
      if (freeEnd && work.length >= 3) {
        const moved = extendEnd(g, work[work.length - 1], work[Math.max(0, work.length - 4)]);
        work = work.slice(0, work.length - 1).concat([moved]);
      }
      // Direction: a stroke with a corner starts at its left end; a smooth
      // stroke starts at its top end. A near tie goes to the higher, then
      // the left, end.
      const a = work[0], b = work[work.length - 1];
      const eps = cell * 0.75;
      const flat = cell * 3; // ends this close in height count as level
      let rev = false;
      if (angularStroke && !startHigh) {
        if (b.x < a.x - eps) rev = true;
        else if (Math.abs(b.x - a.x) <= eps && b.y > a.y + eps) rev = true;
      } else if (follow && !startHigh && ((juncStart && freeEnd) || (juncEnd && freeStart))) {
        // Follow line: a stroke that grows out of another stroke starts at
        // the junction end (the shoulder of r), unless its free end is clearly
        // the top end (the arm of K, the left arm of y, the stem of T).
        let top = -Infinity;
        for (const q of work) if (q.y > top) top = q.y;
        const freeY = freeStart ? a.y : b.y;
        const juncY = freeStart ? b.y : a.y;
        // The free end is the top end when it sits in the upper half of the
        // stroke above the junction end (the stem of T, the top of 6).
        const freeIsTop = freeY > juncY + flat && freeY - juncY >= 0.5 * (top - juncY);
        rev = freeStart ? !freeIsTop : freeIsTop;
      } else {
        if (b.y > a.y + flat) rev = true;
        else if (Math.abs(b.y - a.y) <= flat && b.x < a.x - eps) rev = true;
      }
      if (rev) work = work.slice().reverse();
      let out = simplify(work, cell * 0.7, false);
      for (let s = 0; s < CHAIKIN_STEPS; s++) out = chaikin(out, false);
      out = simplify(out, cell * SIMPLIFY, false);
      out = roundPoints(out, false);
      if (out.length < 2) return null;
      // The turn at a cusp tip (the middle of 3) keeps its reach: smoothing
      // pulls the turn in, so put it back out at the edge of the ink.
      if (turn && out.length >= 3) {
        const tx = turn.ext.x - turn.raw.x, ty = turn.ext.y - turn.raw.y;
        const tl = Math.hypot(tx, ty);
        if (tl > EPS) {
          const ux = tx / tl, uy = ty / tl;
          let bi = -1, far = -Infinity;
          for (let i = 1; i < out.length - 1; i++) {
            const dx = out[i].x - turn.raw.x, dy = out[i].y - turn.raw.y;
            const along = dx * ux + dy * uy;
            const across = Math.abs(dy * ux - dx * uy);
            if (across > cell * 3 || along < -cell * 12 || along > tl + cell * 6) continue;
            if (along > far) { far = along; bi = i; }
          }
          if (bi > 0) {
            const before = (out[bi].x - out[bi - 1].x) * ux + (out[bi].y - out[bi - 1].y) * uy;
            const after = (out[bi].x - out[bi + 1].x) * ux + (out[bi].y - out[bi + 1].y) * uy;
            if (before > 0 && after > 0) out[bi] = { x: Math.round(turn.ext.x), y: Math.round(turn.ext.y) };
          }
        }
      }
      const len = pathLength(out, false);
      if (len < Math.max(cell * 1.1, 0.8)) return null;
      const p0 = out[0];
      const p1 = out[Math.min(3, out.length - 1)];
      const down = p1.y < p0.y && -p1.y + p0.y >= Math.abs(p1.x - p0.x);
      return { points: out, length: Math.round(len), dot: false, startX: p0.x, down: down };
    };
    const smoothClosed = function (pts) {
      if (pts.length < 3) return null;
      let work = simplify(pts, cell * 0.7, true);
      for (let s = 0; s < CHAIKIN_STEPS; s++) work = chaikin(work, true);
      work = simplify(work, cell * SIMPLIFY, true);
      let out = roundPoints(work, true);
      if (out.length < 3) return null;
      if (signedArea(out) < 0) out.reverse(); // counter-clockwise, as a pen draws O
      let bi = 0;
      for (let i = 1; i < out.length; i++) {
        if (out[i].y > out[bi].y || (out[i].y === out[bi].y && out[i].x > out[bi].x)) bi = i;
      }
      if (bi) out = out.slice(bi).concat(out.slice(0, bi)); // start at the top
      const len = pathLength(out, true);
      if (len < cell * 4) return null;
      return { points: out, length: Math.round(len), dot: false, startX: out[0].x, down: true };
    };
    let angularStroke = false;
    for (const st of rawStrokes) {
      if (st.closed) {
        const res = smoothClosed(st.pts);
        if (res) paths.push({ closed: true, points: res.points, length: res.length, dot: false, startX: res.startX, down: true });
      } else {
        angularStroke = st.angular;
        const res = smoothOpen(st.pts, st.freeStart, st.freeEnd, st.juncStart, st.juncEnd, st.tip);
        if (res) paths.push({ closed: false, points: res.points, length: res.length, dot: res.dot, startX: res.startX || (res.points[0] && res.points[0].x), down: res.down });
      }
    }
    for (const p of graph.dots) {
      const q = roundPoints([p], false)[0];
      if (q) paths.push({ closed: false, points: [q], length: 0, dot: true, startX: q.x, down: false });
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
        const q = { x: Math.round(g.x0 + sx / n * g.cell), y: Math.round(g.y0 + sy / n * g.cell) };
        paths.push({ closed: false, points: [q], length: 0, dot: true, startX: q.x, down: false });
      }
    }
    // Writing order: dots last, then top to bottom, left to right; a stroke
    // that begins straight down (a stem) goes before one that begins across.
    const topOf = function (p) {
      let t = -Infinity;
      for (const q of p.points) if (q.y > t) t = q.y;
      return t;
    };
    for (const p of paths) p.top = topOf(p);
    const tol = cell * 4; // strokes that start this close in height count as level
    paths.sort(function (a, b) {
      if (a.dot !== b.dot) return a.dot ? 1 : -1;
      if (Math.abs(a.top - b.top) > tol) return b.top - a.top;
      if (Math.abs(a.startX - b.startX) > tol) return a.startX - b.startX;
      if (a.down !== b.down) return a.down ? -1 : 1;
      return b.length - a.length;
    });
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
      strokes: list.length - dots,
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
