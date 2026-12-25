/* FontCraft — preview page layout for any font (js/sheets.js).
 *
 * Build 38. Lays out the preview pages that the Previews & archive dialog
 * draws for any font FontCraft lists (this project, source font, backups,
 * default fonts, My fonts): size sheet pages (sample text at sizes from 4 pt
 * to 255 pt) and character map pages (every character of the font, 64 per
 * page). Positions are in points on a US Letter page (612 x 792 pt); the app
 * multiplies them by dpi / 72 to draw pixels.
 *
 * Controls:
 *   sizes: editable list, 4 to 255 pt   DPI: 36 to 1200 (presets 72/96/150/300/600)
 *   res:   preview resolution 4 to 255 px/em (the resolution proof in the dialog)
 *
 * Browser: window.FontCraftSheets. Node: require('./js/sheets.js').
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FontCraftSheets = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MIN_SIZE = 4;
  const MAX_SIZE = 255;
  const SIZES = [4, 5, 6, 8, 10, 12, 16, 24, 36, 48, 72, 96, 120, 144, 180, 216, 255];
  const MAX_SIZES = 40;
  const DPIS = [72, 96, 150, 300, 600];
  const MIN_DPI = 36;
  const MAX_DPI = 1200;
  const DEFAULT_DPI = 150;
  const MIN_RES = 4;
  const MAX_RES = 255;
  const DEFAULT_RES = 96;
  const SAMPLE = 'Handgloves 0123';
  const MAX_SAMPLE = 80;
  const PAGE_IN = { w: 8.5, h: 11 }; // US Letter, inches
  const PAGE_PT = { w: 612, h: 792 };
  const MARGIN = 36;      // left, right, top and bottom margin, points
  const HEADER = 30;      // header block at the top of each page, points
  const LABEL_PT = 7.5;   // small row label, points
  const ROW_LABEL = 10;   // label line above each sample, points
  const ROW_TAIL = 8;     // space below each sample, points
  const MAP_COLS = 8;
  const MAP_ROWS = 8;     // 64 characters per map page
  const MAX_MAP_PAGES = 8; // at most 512 characters in the map pages
  const MAP_GLYPH_PT = 44; // glyph size in a map cell, points
  const MAP_LABEL_PT = 6.5;

  function clampInt(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n)));
  }

  /* Parse a size list ("4, 8, 12 pt" or an array) into whole points from 4 to
   * 255, in order, without repeats. An empty or bad list gives SIZES. */
  function cleanSizes(input) {
    let parts;
    if (Array.isArray(input)) parts = input.slice();
    else parts = String(input == null ? '' : input).split(/[\s,;]+/);
    const seen = {};
    const out = [];
    parts.forEach(function (part) {
      const m = String(part == null ? '' : part).trim().match(/^(\d+(?:\.\d+)?)$/);
      if (!m) return;
      const n = clampInt(m[1], MIN_SIZE, MAX_SIZE, 0);
      if (!n || seen[n]) return;
      seen[n] = true;
      out.push(n);
    });
    out.sort(function (a, b) { return a - b; });
    return out.length ? out.slice(0, MAX_SIZES) : SIZES.slice();
  }

  function cleanDpi(value) {
    return clampInt(value, MIN_DPI, MAX_DPI, DEFAULT_DPI);
  }

  function cleanRes(value) {
    return clampInt(value, MIN_RES, MAX_RES, DEFAULT_RES);
  }

  function cleanSample(text) {
    const s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    return (s || SAMPLE).slice(0, MAX_SAMPLE);
  }

  /* Working pixel size of a picture before tracing. pct is the resolution
   * percent (1 to 255: 100 keeps the own pixels, up to 255 enlarges a small
   * picture, values under 5 still work); the long side never passes max.
   * Without a pct the picture only shrinks (the old picture guide rule). */
  function workSize(width, height, pct, max) {
    const w = Number(width);
    const h = Number(height);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null;
    const long = Math.max(w, h);
    const cap = Number.isFinite(max) && max > 0 ? max : 2048;
    const p = Number(pct);
    const k = Number.isFinite(p) && p > 0 ? Math.min(p / 100, cap / long) : Math.min(1, cap / long);
    return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)), k: k };
  }

  /* Pixel size of one page at dpi. */
  function pagePx(dpi) {
    const d = cleanDpi(dpi);
    return { w: Math.round(PAGE_IN.w * d), h: Math.round(PAGE_IN.h * d) };
  }

  function labelOf(size) { return size + ' pt'; }

  /* Height of one sample row at size, in points. */
  function rowHeight(size) {
    return ROW_LABEL + size * 1.15 + ROW_TAIL;
  }

  /* The cell of one character on a map page: col 0..7, row 0..7, x/y of the
   * cell's top-left corner and baseline positions, all in points. */
  function mapCell(col, row, number) {
    const cw = (PAGE_PT.w - 2 * MARGIN) / MAP_COLS;
    const ch = (PAGE_PT.h - 2 * MARGIN - HEADER) / MAP_ROWS;
    const x = MARGIN + col * cw;
    const y = MARGIN + HEADER + row * ch;
    // The glyph baseline sits 24 pt above the cell bottom, so tails and
    // descenders stay clear of the code label line under the glyph.
    const cell = { x: x, y: y, w: cw, h: ch, glyphSize: MAP_GLYPH_PT, labelSize: MAP_LABEL_PT, cx: x + cw / 2, base: y + ch - 24, labelY: y + ch - 4 };
    if (number !== undefined) cell.number = number;
    return cell;
  }

  /* Plan the preview pages. opts: { family, style, sample, sizes, dpi, res,
   * cps, include: { sizes, map }, meta }. Returns { family, style, sample,
   * sizes, dpi, res, pages, mapTotal, mapShown }. Pages:
   *   { kind: 'sizes', number, count, title, rows: [{ size, top, height, baseline, labelY, text }] }
   *   { kind: 'map', number, count, title, cells: [{ cp, ch, col, row, x, y, w, h, cx, base, labelY, glyphSize, labelSize }] }
   * Positions are points from the top-left corner of the page. */
  function plan(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const family = String(o.family == null ? '' : o.family).trim() || 'Untitled font';
    const style = String(o.style == null ? '' : o.style).trim() || 'Regular';
    const title = family + ' ' + style;
    const sample = cleanSample(o.sample);
    const sizes = cleanSizes(o.sizes);
    const dpi = cleanDpi(o.dpi);
    const res = cleanRes(o.res);
    const inc = o.include && typeof o.include === 'object' ? o.include : {};
    const includeSizes = inc.sizes !== false;
    const includeMap = inc.map !== false;
    const cpsAll = [];
    if (o.cps && typeof o.cps[Symbol.iterator] === 'function') {
      for (const cp of o.cps) {
        if (Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff) cpsAll.push(cp);
      }
    }
    cpsAll.sort(function (a, b) { return a - b; });
    const pages = [];

    if (includeSizes) {
      const top0 = MARGIN + HEADER;
      const bottom = PAGE_PT.h - MARGIN;
      let rows = [];
      let y = top0;
      sizes.forEach(function (size) {
        const h = rowHeight(size);
        if (rows.length && y + h > bottom) {
          pages.push({ kind: 'sizes', rows: rows });
          rows = [];
          y = top0;
        }
        rows.push({
          size: size,
          top: y,
          height: h,
          baseline: y + ROW_LABEL + size * 0.82,
          labelY: y + LABEL_PT,
          text: sample
        });
        y += h;
      });
      if (rows.length) pages.push({ kind: 'sizes', rows: rows });
    }

    const mapTotal = cpsAll.length;
    let mapShown = 0;
    if (includeMap && cpsAll.length) {
      const perPage = MAP_COLS * MAP_ROWS;
      const maxCells = Math.min(cpsAll.length, perPage * MAX_MAP_PAGES);
      for (let start = 0; start < maxCells; start += perPage) {
        const cells = [];
        for (let i = start; i < Math.min(maxCells, start + perPage); i++) {
          const cp = cpsAll[i];
          const idx = i - start;
          const col = idx % MAP_COLS;
          const row = Math.floor(idx / MAP_COLS);
          const cell = mapCell(col, row);
          cell.cp = cp;
          cell.ch = String.fromCodePoint(cp);
          cell.col = col;
          cell.row = row;
          cells.push(cell);
          mapShown++;
        }
        pages.push({ kind: 'map', cells: cells });
      }
    }

    pages.forEach(function (page, i) {
      page.number = i + 1;
      page.title = page.kind === 'sizes' ? title + ' · sizes' : title + ' · character map';
    });
    pages.forEach(function (page) { page.count = pages.length; });

    return {
      family: family,
      style: style,
      title: title,
      sample: sample,
      sizes: sizes,
      dpi: dpi,
      res: res,
      pages: pages,
      mapTotal: mapTotal,
      mapShown: mapShown
    };
  }

  /* The one-line summary under the preview controls. */
  function summary(p, glyphs, upm) {
    const parts = [];
    if (glyphs) parts.push(glyphs + ' glyphs');
    if (upm) parts.push(upm + ' units per em');
    parts.push(p.sizes.length + ' size' + (p.sizes.length === 1 ? '' : 's') + ' (' + p.sizes[0] + '–' + p.sizes[p.sizes.length - 1] + ' pt)');
    parts.push(p.dpi + ' DPI');
    parts.push('preview ' + p.res + ' px/em');
    parts.push(p.pages.length + ' page' + (p.pages.length === 1 ? '' : 's'));
    if (p.mapShown > 0 && p.mapTotal > p.mapShown) parts.push('map: first ' + p.mapShown + ' of ' + p.mapTotal + ' characters');
    return parts.join(' \u00b7 ');
  }

  function mapLabel(cp) {
    let hex = cp.toString(16).toUpperCase();
    while (hex.length < 4) hex = '0' + hex;
    return 'U+' + hex;
  }

  return {
    MIN_SIZE: MIN_SIZE,
    MAX_SIZE: MAX_SIZE,
    SIZES: SIZES,
    MAX_SIZES: MAX_SIZES,
    DPIS: DPIS,
    MIN_DPI: MIN_DPI,
    MAX_DPI: MAX_DPI,
    DEFAULT_DPI: DEFAULT_DPI,
    MIN_RES: MIN_RES,
    MAX_RES: MAX_RES,
    DEFAULT_RES: DEFAULT_RES,
    SAMPLE: SAMPLE,
    PAGE_PT: PAGE_PT,
    MARGIN: MARGIN,
    HEADER: HEADER,
    MAP_COLS: MAP_COLS,
    MAP_ROWS: MAP_ROWS,
    MAX_MAP_PAGES: MAX_MAP_PAGES,
    clampInt: clampInt,
    cleanSizes: cleanSizes,
    cleanDpi: cleanDpi,
    cleanRes: cleanRes,
    cleanSample: cleanSample,
    pagePx: pagePx,
    workSize: workSize,
    labelOf: labelOf,
    rowHeight: rowHeight,
    mapCell: mapCell,
    plan: plan,
    summary: summary,
    mapLabel: mapLabel
  };
});
