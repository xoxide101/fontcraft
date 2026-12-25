/* FontCraft — one letter as an SVG file (js/glyphsvg.js).
 *
 * Build 38. Turns the vector outlines of one glyph (and its art layer) into a
 * clean SVG document for use in other apps: a book initial, a logo, a web
 * page. The outlines stay vector paths (M/L/Q/Z), the art layer keeps its
 * colour, and an optional paper colour fills the background. Font units go
 * up; SVG units go down, so y becomes -y.
 *
 *   cleanColor(value, fallback) -> '#rrggbb' or the fallback
 *   bounds(contours) -> { xMin, yMin, xMax, yMax } in font units, or null
 *   pathData(contours, dx, dy) -> SVG path text (TrueType quadratic nodes)
 *   artPaths(art) -> SVG path elements for the art layer strokes
 *   svg({ contours, art, color, artColor, paper, padding, title }) -> SVG text ('' when there is nothing to draw)
 *   letterName(cp) -> 'A.svg', 'U+1F600.svg'
 *
 * No DOM. Browser: window.FontCraftGlyphSVG. Node: require('./js/glyphsvg.js').
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FontCraftGlyphSVG = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const INK = '#111111';
  const ART = '#2f6fed';
  const PAD = 40;

  function cleanColor(value, fallback) {
    const s = String(value == null ? '' : value).trim();
    let m = s.match(/^#([0-9a-f]{3})$/i);
    if (m) { const h = m[1].toLowerCase(); return '#' + h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; }
    m = s.match(/^#([0-9a-f]{6})$/i);
    if (m) return '#' + m[1].toLowerCase();
    return fallback === undefined ? INK : fallback;
  }

  function esc(text) {
    return String(text == null ? '' : text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmt(n) {
    const r = Math.round(n * 100) / 100;
    return Object.is(r, -0) ? '0' : String(r);
  }

  function round1(n) { return Math.round(n * 10) / 10; }

  /* Bounds of outline nodes, control points included. */
  function bounds(contours) {
    if (!Array.isArray(contours) || !contours.length) return null;
    let xMin = Infinity;
    let yMin = Infinity;
    let xMax = -Infinity;
    let yMax = -Infinity;
    contours.forEach(function (nodes) {
      if (!Array.isArray(nodes)) return;
      nodes.forEach(function (n) {
        if (!n || !Number.isFinite(n.x) || !Number.isFinite(n.y)) return;
        if (n.x < xMin) xMin = n.x;
        if (n.x > xMax) xMax = n.x;
        if (n.y < yMin) yMin = n.y;
        if (n.y > yMax) yMax = n.y;
      });
    });
    if (!Number.isFinite(xMin)) return null;
    return { xMin: xMin, yMin: yMin, xMax: xMax, yMax: yMax };
  }

  /* One contour as an SVG path in SVG space (y down): M/L/Q/Z. */
  function contourPath(nodes, dx, dy) {
    if (!Array.isArray(nodes) || !nodes.length) return '';
    const P = function (n) { return { x: round1(n.x + dx), y: round1(-n.y + dy) }; };
    const parts = [];
    let start = 0;
    for (let i = 0; i < nodes.length; i++) { if (nodes[i].on) { start = i; break; } }
    let cur;
    if (nodes[start] && nodes[start].on) {
      cur = P(nodes[start]);
      parts.push('M' + fmt(cur.x) + ' ' + fmt(cur.y));
    } else {
      // No on-curve point: start at the middle of the last and first points.
      const a = P(nodes[nodes.length - 1]);
      const b = P(nodes[0]);
      cur = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      parts.push('M' + fmt(cur.x) + ' ' + fmt(cur.y));
      start = 0;
    }
    const n = nodes.length;
    let i = 1;
    let guard = 0;
    while (i < n && guard < n + 4) {
      guard++;
      const node = nodes[(start + i) % n];
      if (node.on) {
        const p = P(node);
        parts.push('L' + fmt(p.x) + ' ' + fmt(p.y));
        i++;
      } else {
        const next = nodes[(start + i + 1) % n];
        if (next && next.on) {
          const c = P(node);
          const p = P(next);
          parts.push('Q' + fmt(c.x) + ' ' + fmt(c.y) + ' ' + fmt(p.x) + ' ' + fmt(p.y));
          i += 2;
        } else {
          // Two control points in a row: the on-curve point is their middle.
          const c = P(node);
          const nn = P(next || nodes[(start + 1) % n]);
          const mid = { x: (c.x + nn.x) / 2, y: (c.y + nn.y) / 2 };
          parts.push('Q' + fmt(c.x) + ' ' + fmt(c.y) + ' ' + fmt(mid.x) + ' ' + fmt(mid.y));
          i++;
        }
      }
    }
    if (parts.length < 2) return '';
    parts.push('Z');
    return parts.join('');
  }

  /* path text of all outlines. dx and dy are added to every point in SVG
   * space (dy is applied after the y flip), so the viewBox can start anywhere. */
  function pathData(contours, dx, dy) {
    if (!Array.isArray(contours)) return '';
    const ox = Number.isFinite(dx) ? dx : 0;
    const oy = Number.isFinite(dy) ? dy : 0;
    return contours.map(function (nodes) { return contourPath(nodes, ox, oy); }).filter(Boolean).join('');
  }

  /* The art layer paths (filled brush ribbons, cards, lines). `art` is the
   * glyphArt() result: { strokes: [{ paths: [{ fill, closed, points }] }] }
   * or a plain array of such paths. Returns { fills, lines } path strings in
   * SVG space with the same dx, dy shift. */
  function artParts(art, dx, dy) {
    const ox = Number.isFinite(dx) ? dx : 0;
    const oy = Number.isFinite(dy) ? dy : 0;
    const fills = [];
    const lines = [];
    const paths = [];
    if (Array.isArray(art)) {
      art.forEach(function (p) { if (p && Array.isArray(p.points)) paths.push(p); });
    } else if (art && Array.isArray(art.strokes)) {
      art.strokes.forEach(function (s) {
        if (!s) return;
        if (Array.isArray(s.paths)) s.paths.forEach(function (p) { if (p && Array.isArray(p.points)) paths.push(p); });
        else if (Array.isArray(s.points)) paths.push(s);
      });
    }
    paths.forEach(function (path) {
      if (path.points.length < 2) return;
      const pts = path.points.map(function (p) { return fmt(round1(p.x + ox)) + ' ' + fmt(round1(-p.y + oy)); });
      const d = 'M' + pts[0] + 'L' + pts.slice(1).join('L') + (path.closed ? 'Z' : '');
      if (path.fill && path.closed && path.points.length >= 3) fills.push(d);
      else lines.push(d);
    });
    return { fills: fills, lines: lines, paths: paths };
  }

  function boundsOfArt(art) {
    const parts = artParts(art, 0, 0);
    let xMin = Infinity;
    let yMin = Infinity;
    let xMax = -Infinity;
    let yMax = -Infinity;
    parts.paths.forEach(function (p) {
      p.points.forEach(function (q) {
        if (!q || !Number.isFinite(q.x) || !Number.isFinite(q.y)) return;
        if (q.x < xMin) xMin = q.x;
        if (q.x > xMax) xMax = q.x;
        const y = -q.y;
        if (y < yMin) yMin = y;
        if (y > yMax) yMax = y;
      });
    });
    if (!Number.isFinite(xMin)) return null;
    return { xMin: xMin, yMin: yMin, xMax: xMax, yMax: yMax };
  }

  /* Complete SVG file text. Returns '' when there is no outline and no art. */
  function svg(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const b = bounds(o.contours);
    const ab = boundsOfArt(o.art);
    if (!b && !ab) return '';
    let xMin = Infinity;
    let yMin = Infinity;
    let xMax = -Infinity;
    let yMax = -Infinity;
    function take(box) {
      if (!box) return;
      xMin = Math.min(xMin, box.xMin);
      yMin = Math.min(yMin, box.yMin);
      xMax = Math.max(xMax, box.xMax);
      yMax = Math.max(yMax, box.yMax);
    }
    if (b) take({ xMin: b.xMin, yMin: -b.yMax, xMax: b.xMax, yMax: -b.yMin });
    take(ab);
    const pad = Number.isFinite(o.padding) && o.padding >= 0 ? o.padding : PAD;
    const vx = xMin - pad;
    const vy = yMin - pad;
    const vw = Math.max(1, xMax - xMin + 2 * pad);
    const vh = Math.max(1, yMax - yMin + 2 * pad);
    const dx = -vx;
    const dy = -vy;
    const ink = cleanColor(o.color, INK);
    const artColor = cleanColor(o.artColor, ART);
    const d = pathData(o.contours, dx, dy);
    const art = artParts(o.art, dx, dy);
    const out = [];
    out.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + fmt(vx) + ' ' + fmt(vy) + ' ' + fmt(vw) + ' ' + fmt(vh) + '" width="' + Math.ceil(vw) + '" height="' + Math.ceil(vh) + '">');
    if (o.title) out.push('  <title>' + esc(o.title) + '</title>');
    if (o.paper) out.push('  <rect x="' + fmt(vx) + '" y="' + fmt(vy) + '" width="' + fmt(vw) + '" height="' + fmt(vh) + '" fill="' + cleanColor(o.paper, '#ffffff') + '"/>');
    out.push('  <g id="art">');
    art.fills.forEach(function (p) { out.push('    <path d="' + p + '" fill="' + artColor + '" fill-rule="nonzero"/>'); });
    const lw = Math.max(2, Math.round(Math.max(vw, vh) * 0.012));
    art.lines.forEach(function (p) { out.push('    <path d="' + p + '" fill="none" stroke="' + artColor + '" stroke-width="' + lw + '" stroke-linecap="round" stroke-linejoin="round"/>'); });
    out.push('  </g>');
    out.push('  <g id="outlines">');
    if (d) out.push('    <path d="' + d + '" fill="' + ink + '" fill-rule="nonzero"/>');
    out.push('  </g>');
    out.push('</svg>');
    return out.join('\n') + '\n';
  }

  function letterName(cp) {
    if (cp === null || cp === undefined || cp === '') return 'letter.svg';
    const n = Number(cp);
    if (Number.isInteger(n) && n > 32 && n < 127) {
      const ch = String.fromCharCode(n);
      if (/[A-Za-z0-9]/.test(ch)) return ch + '.svg';
      return 'U+' + n.toString(16).toUpperCase().padStart(4, '0') + '.svg';
    }
    if (Number.isInteger(n) && n >= 0) return 'U+' + n.toString(16).toUpperCase().padStart(4, '0') + '.svg';
    return 'letter.svg';
  }

  return {
    INK: INK,
    ART: ART,
    cleanColor: cleanColor,
    bounds: bounds,
    pathData: pathData,
    artParts: artParts,
    svg: svg,
    letterName: letterName
  };
});
