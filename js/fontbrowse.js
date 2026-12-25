/* FontCraft — Font previewer: browse all fonts in tiles or columns (js/fontbrowse.js).
 * Build 44. Like the font folder of Windows: every font is a card with the
 * sample text at one size (28 px to start), a few size samples, and the facts
 * of the font. Tiles show a few fonts per row; Columns packs the same cards
 * tighter. This module holds the rules only (sizes, layout limits, the rows
 * of facts and the status line).
 * UMD: window.FontCraftFontBrowse in the browser, require() in Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FontCraftFontBrowse = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SIZE = 28; // px: the font test
  const MIN_SIZE = 12;
  const MAX_SIZE = 72;
  const SAMPLE = 'Handgloves';
  const MAX_SAMPLE = 120;
  const VIEWS = ['tiles', 'columns'];
  const DEFAULT_VIEW = 'tiles';
  const COLS = [1, 2, 3, 4]; // fonts per row
  const DEFAULT_COLS = 2;
  const SAMPLE_COUNT = 4; // size samples below the font test
  const KINDS = { project: 'This project', source: 'Source font', backup: 'Backup', builtin: 'Default font (built in)', myfont: 'My font (this browser)' };
  const FORMATS = { truetype: 'TrueType', cff: 'OpenType (CFF)' };

  function clampSize(value) {
    if (value === null || value === undefined || value === '' || typeof value === 'boolean') return SIZE;
    const n = Number(value);
    if (!Number.isFinite(n)) return SIZE;
    return Math.max(MIN_SIZE, Math.min(MAX_SIZE, Math.round(n)));
  }

  function cleanView(value) {
    return VIEWS.indexOf(value) >= 0 ? value : DEFAULT_VIEW;
  }

  function cleanCols(value) {
    if (value === null || value === undefined || value === '' || typeof value === 'boolean') return DEFAULT_COLS;
    const n = Number(value);
    if (!Number.isFinite(n)) return DEFAULT_COLS;
    return Math.max(COLS[0], Math.min(COLS[COLS.length - 1], Math.round(n)));
  }

  /* One trimmed line, at most MAX_SAMPLE characters; SAMPLE when it is empty. */
  function cleanSample(text) {
    const s = String(text === null || text === undefined ? '' : text).replace(/[\r\n\t]+/g, ' ').trim().slice(0, MAX_SAMPLE);
    return s || SAMPLE;
  }

  /* The size samples of the font test: half, three quarters, one and a half
   * and twice its size (whole pixels, 11 to 160 px), in order, without a
   * repeat of the font test size. */
  function samples(size) {
    const s = clampSize(size);
    const raw = [Math.max(11, Math.round(s / 2)), Math.max(12, Math.round(s * 0.75)), Math.round(s * 1.5), Math.min(160, s * 2)];
    const out = [];
    raw.forEach(function (n) {
      const v = Math.max(11, Math.min(160, Math.round(n)));
      if (v !== s && out.indexOf(v) < 0) out.push(v);
    });
    return out;
  }

  function fmt(n) {
    const v = Math.round(Number(n) || 0);
    return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function kb(size) {
    const n = Number(size) || 0;
    if (n <= 0) return '';
    if (n >= 1024 * 1024) return (Math.round(n / (1024 * 1024) * 10) / 10) + ' MB';
    return Math.max(1, Math.round(n / 1024)) + ' KB';
  }

  function titleOf(lane) {
    const l = lane && typeof lane === 'object' ? lane : {};
    return l.short || ((l.family || 'Untitled font') + ' ' + (l.style || 'Regular')).trim();
  }

  function kindOf(lane) {
    const l = lane && typeof lane === 'object' ? lane : {};
    return KINDS[l.kind] || 'Font';
  }

  /* The rows of facts of one font. `info` is { upm, glyphs, metrics, format,
   * bytes }: metrics are fractions of the em (Compare.metricsOf); the vertical
   * metrics are in font units. Format and file size show when they are known. */
  function rows(lane, info) {
    const l = lane && typeof lane === 'object' ? lane : {};
    const o = info && typeof info === 'object' ? info : {};
    const upm = Number(o.upm) > 0 ? Math.round(Number(o.upm)) : 1000;
    const m = o.metrics && typeof o.metrics === 'object' ? o.metrics : {};
    const unit = function (v) {
      const n = Math.round(Math.abs(Number(v) || 0) * upm);
      return fmt(n);
    };
    const glyphs = Math.max(0, Math.round(Number(o.glyphs) || 0));
    const desc = Math.round(Math.abs(Number(m.descender) || 0) * upm);
    const out = [
      { label: 'Family', value: l.family || 'Untitled font' },
      { label: 'Style', value: l.style || 'Regular' },
      { label: 'From', value: kindOf(l) },
      { label: 'Glyphs', value: fmt(glyphs) }
    ];
    if (FORMATS[o.format]) out.push({ label: 'Format', value: FORMATS[o.format] });
    if (kb(o.bytes)) out.push({ label: 'File size', value: kb(o.bytes) });
    out.push(
      { label: 'Units per em', value: fmt(upm) },
      { label: 'Ascender', value: unit(m.ascender) },
      { label: 'Cap height', value: unit(m.capHeight) },
      { label: 'x-height', value: unit(m.xHeight) },
      { label: 'Descender', value: desc ? '\u2212' + fmt(desc) : '0' },
      { label: 'Average width', value: unit(m.width) }
    );
    return out;
  }

  /* One line under the samples: 'Hack Regular · Default font (built in) ·
   * 1,549 glyphs · TrueType · 302 KB'. */
  function summary(lane, info) {
    const o = info && typeof info === 'object' ? info : {};
    const glyphs = Math.max(0, Math.round(Number(o.glyphs) || 0));
    const parts = [titleOf(lane), kindOf(lane), fmt(glyphs) + (glyphs === 1 ? ' glyph' : ' glyphs')];
    if (FORMATS[o.format]) parts.push(FORMATS[o.format]);
    if (kb(o.bytes)) parts.push(kb(o.bytes));
    return parts.join(' \u00b7 ');
  }

  /* The status line: 'Font previewer: 9 fonts · Tiles, 2 per row · 28 px.' */
  function status(lanes, opts) {
    const all = (Array.isArray(lanes) ? lanes : []).filter(function (l) { return l && l.id; });
    const o = opts && typeof opts === 'object' ? opts : {};
    const view = cleanView(o.view);
    const cols = cleanCols(o.cols);
    const n = all.length;
    return 'Font previewer: ' + n + (n === 1 ? ' font' : ' fonts') + ' \u00b7 ' + (view === 'tiles' ? 'Tiles' : 'Columns') + ', ' + cols + ' per row \u00b7 ' + clampSize(o.size) + ' px.';
  }

  return {
    SIZE: SIZE,
    MIN_SIZE: MIN_SIZE,
    MAX_SIZE: MAX_SIZE,
    SAMPLE: SAMPLE,
    MAX_SAMPLE: MAX_SAMPLE,
    VIEWS: VIEWS,
    DEFAULT_VIEW: DEFAULT_VIEW,
    COLS: COLS,
    DEFAULT_COLS: DEFAULT_COLS,
    SAMPLE_COUNT: SAMPLE_COUNT,
    KINDS: KINDS,
    FORMATS: FORMATS,
    clampSize: clampSize,
    cleanView: cleanView,
    cleanCols: cleanCols,
    cleanSample: cleanSample,
    samples: samples,
    kb: kb,
    titleOf: titleOf,
    kindOf: kindOf,
    rows: rows,
    summary: summary,
    status: status
  };
});
