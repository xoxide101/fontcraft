/* FontCraft — phrase preview rules (js/phrase.js).
 *
 * Build 39. The Phrase preview dialog lets someone type a phrase or a few
 * lines and see how one font sets it at many sizes. This module holds the
 * pure rules: the phrase text, the size list, kerning on or off, extra letter
 * spacing, extra word spacing, line spacing and alignment. The app draws the
 * rows with the font loaded from the chosen lane and these values in CSS
 * pixels.
 *
 * Units: letter spacing and word spacing are in 1/1000 em (the units of a
 * font: 50 = 0.05 em). One point shows as one CSS pixel in the preview (as
 * in the Tester and the Waterfall). No DOM, no storage.
 *
 * Build 40: character coverage for fonts with only a few characters or
 * speciality fonts: charsOf, coverage, runs, usable, sampleFor and outlined.
 *
 * Browser: window.FontCraftPhrase. Node: require('./js/phrase.js').
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FontCraftPhrase = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_PHRASE = 'The quick brown fox jumps over the lazy dog.';
  const SIZES = [12, 18, 24, 36, 48, 72, 96, 120];
  const MIN_SIZE = 4;
  const MAX_SIZE = 255;
  const MAX_ROWS = 12;
  const MAX_CHARS = 200;
  const MIN_TRACKING = -100;
  const MAX_TRACKING = 300;
  const MIN_WORD = -50;
  const MAX_WORD = 200;
  const MIN_LEADING = 0.8;
  const MAX_LEADING = 2.5;
  const DEFAULT_LEADING = 1.25;
  const ALIGNS = ['left', 'center', 'right'];

  function clampNumber(v, lo, hi, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(lo, Math.min(hi, n));
  }

  function clampInt(v, lo, hi, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(lo, Math.min(hi, Math.round(n)));
  }

  function round2(n) { return Math.round(n * 100) / 100; }

  /* Clean a typed phrase: one space between words, no leading or trailing
   * spaces on a line, no empty lines at the ends, no two empty lines in a
   * row, at most 200 characters. An empty phrase gives DEFAULT_PHRASE. */
  function cleanPhrase(text) {
    const raw = String(text == null ? '' : text).replace(/\r\n?/g, '\n');
    const out = [];
    raw.split('\n').forEach(function (line) {
      const one = line.replace(/[ \t\f\v\u00a0]+/g, ' ').trim();
      if (one === '' && (!out.length || out[out.length - 1] === '')) return;
      out.push(one);
    });
    while (out.length && out[out.length - 1] === '') out.pop();
    let s = out.join('\n').slice(0, MAX_CHARS).replace(/[ \n]+$/, '');
    return s || DEFAULT_PHRASE;
  }

  /* Parse a size list ("12, 18 pt, 24" or an array) into whole points from 4
   * to 255, in order, without repeats, at most 12 rows. An empty or bad list
   * gives SIZES. */
  function cleanSizes(input) {
    const parts = Array.isArray(input) ? input.slice() : String(input == null ? '' : input).split(/[\s,;]+/);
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
    return out.length ? out.slice(0, MAX_ROWS) : SIZES.slice();
  }

  function cleanTracking(v) { return clampInt(v, MIN_TRACKING, MAX_TRACKING, 0); }
  function cleanWordSpace(v) { return clampInt(v, MIN_WORD, MAX_WORD, 0); }
  function cleanLeading(v) {
    const n = clampNumber(v, MIN_LEADING, MAX_LEADING, DEFAULT_LEADING);
    // Snap to steps of 0.05 so 1.249999 does not show.
    return Math.round(n * 20) / 20;
  }
  function cleanAlign(v) { return ALIGNS.indexOf(v) >= 0 ? v : 'left'; }

  /* All phrase preview options with their limits applied. */
  function clean(options) {
    const o = options && typeof options === 'object' ? options : {};
    return {
      phrase: cleanPhrase(o.phrase),
      sizes: cleanSizes(o.sizes),
      kern: o.kern !== false,
      tracking: cleanTracking(o.tracking),
      wordSpacing: cleanWordSpace(o.wordSpacing),
      leading: cleanLeading(o.leading),
      align: cleanAlign(o.align),
      wrap: o.wrap !== false
    };
  }

  /* CSS values for one size row. fontPx = the size in points shown as CSS
   * pixels (1 pt = 1 px, as in the Tester and the Waterfall). */
  function spacing(size, options) {
    const c = clean(options);
    const px = clampInt(size, MIN_SIZE, MAX_SIZE, 36);
    return {
      size: px,
      label: px + ' pt',
      fontPx: px,
      letterSpacingPx: round2(c.tracking * px / 1000),
      wordSpacingPx: round2(c.wordSpacing * px / 1000),
      lineHeightPx: round2(px * c.leading),
      fontKerning: c.kern ? 'normal' : 'none'
    };
  }

  /* Plan the rows of the phrase preview: one row for each size. */
  function plan(options) {
    const c = clean(options);
    const rows = c.sizes.map(function (size) { return spacing(size, c); });
    return { options: c, rows: rows };
  }

  /* ---- Build 40: what a font has ---- */

  function charSet(cps) {
    if (!cps) return new Set();
    if (typeof cps.has === 'function') return cps;
    const s = new Set();
    for (const cp of cps) s.add(cp);
    return s;
  }

  /* The visible characters of a text as code points, in first-seen order:
   * no spaces, tabs or line breaks. */
  function charsOf(text) {
    const out = [];
    const seen = new Set();
    for (const ch of String(text == null ? '' : text)) {
      if (/\s/u.test(ch)) continue;
      const cp = ch.codePointAt(0);
      if (seen.has(cp)) continue;
      seen.add(cp);
      out.push(cp);
    }
    return out;
  }

  /* How many of the visible characters of a text are in a font (cps = the
   * code points of the font, a Set or an array). missing holds the code
   * points the font lacks, in first-seen order. */
  function coverage(text, cps) {
    const set = charSet(cps);
    const chars = charsOf(text);
    const missing = chars.filter(function (cp) { return !set.has(cp); });
    return { total: chars.length, have: chars.length - missing.length, missing: missing };
  }

  /* Split a text into runs for drawing: { ok: true, text } (spaces and line
   * breaks, and characters the font has) and { ok: false, text } (a run with
   * at least one character the font lacks). The text is unchanged. */
  function runs(text, cps) {
    const set = charSet(cps);
    const out = [];
    for (const ch of String(text == null ? '' : text)) {
      const ok = /\s/u.test(ch) || set.has(ch.codePointAt(0));
      const last = out[out.length - 1];
      if (last && last.ok === ok) last.text += ch;
      else out.push({ ok: ok, text: ch });
    }
    return out;
  }

  /* The characters of a font that can be drawn, as code points in code
   * point order: no control characters and no spaces. */
  function usable(cps) {
    const set = charSet(cps);
    const out = [];
    for (const cp of set) {
      if (cp < 0x20 || (cp >= 0x7f && cp < 0xa0)) continue;
      if (/\s/u.test(String.fromCodePoint(cp))) continue;
      out.push(cp);
    }
    out.sort(function (a, b) { return a - b; });
    return out;
  }

  /* A sample built from the characters of a font, for a speciality font or a
   * font with only a few characters that has none of the typed text. Letters
   * and numbers come first; a font of symbols gives its symbols. Up to max
   * characters (default 48, at most 200), joined into words of 6 with a space
   * when the font has a space character (U+0020). Returns '' when the font
   * has no character to draw. */
  function sampleFor(cps, max) {
    const set = charSet(cps);
    const n = Number(max);
    const limit = Number.isFinite(n) && n > 0 ? Math.min(MAX_CHARS, Math.round(n)) : 48;
    const all = usable(set);
    if (!all.length) return '';
    const alpha = all.filter(function (cp) { return /[\p{L}\p{N}]/u.test(String.fromCodePoint(cp)); });
    const pool = alpha.length ? alpha : all;
    const chars = pool.slice(0, limit).map(function (cp) { return String.fromCodePoint(cp); });
    if (!set.has(0x20)) return chars.join('');
    const words = [];
    for (let i = 0; i < chars.length; i += 6) words.push(chars.slice(i, i + 6).join(''));
    return words.join(' ');
  }

  /* Build 40: the code points of a project that a font built from it can
   * draw. A glyph needs an outline of two nodes or more to show in the built
   * font (TTF.buildTTF drops shorter contours): a glyph that only has a code
   * point and an advance gives a blank cell. The Phrase preview and Previews
   * & archive use this for the project lane. */
  function outlined(glyphs) {
    const set = new Set();
    if (!glyphs || typeof glyphs !== 'object') return set;
    Object.keys(glyphs).forEach(function (name) {
      const g = glyphs[name];
      if (!g || !Number.isInteger(g.cp)) return;
      if (Array.isArray(g.contours) && g.contours.some(function (c) { return Array.isArray(c) && c.length > 1; })) set.add(g.cp);
    });
    return set;
  }

  function signed(n) { return n > 0 ? '+' + n : String(n); }

  /* The one-line summary of the spacing settings for the status line. */
  function summary(options) {
    const c = clean(options);
    return 'Kerning ' + (c.kern ? 'on' : 'off') +
      ' \u00b7 letter spacing ' + signed(c.tracking) +
      ' \u00b7 word spacing ' + signed(c.wordSpacing) +
      ' \u00b7 line spacing ' + c.leading.toFixed(2) +
      ' \u00b7 ' + c.sizes.length + ' size' + (c.sizes.length === 1 ? '' : 's');
  }

  /* The default spacing settings (Reset spacing). */
  function defaults() {
    return { kern: true, tracking: 0, wordSpacing: 0, leading: DEFAULT_LEADING, align: 'left', wrap: true };
  }

  return {
    DEFAULT_PHRASE: DEFAULT_PHRASE,
    SIZES: SIZES,
    MIN_SIZE: MIN_SIZE,
    MAX_SIZE: MAX_SIZE,
    MAX_ROWS: MAX_ROWS,
    MAX_CHARS: MAX_CHARS,
    MIN_TRACKING: MIN_TRACKING,
    MAX_TRACKING: MAX_TRACKING,
    MIN_WORD: MIN_WORD,
    MAX_WORD: MAX_WORD,
    MIN_LEADING: MIN_LEADING,
    MAX_LEADING: MAX_LEADING,
    DEFAULT_LEADING: DEFAULT_LEADING,
    ALIGNS: ALIGNS,
    clampInt: clampInt,
    cleanPhrase: cleanPhrase,
    cleanSizes: cleanSizes,
    cleanTracking: cleanTracking,
    cleanWordSpace: cleanWordSpace,
    cleanLeading: cleanLeading,
    cleanAlign: cleanAlign,
    clean: clean,
    spacing: spacing,
    plan: plan,
    summary: summary,
    defaults: defaults,
    charsOf: charsOf,
    coverage: coverage,
    runs: runs,
    usable: usable,
    sampleFor: sampleFor,
    outlined: outlined
  };
});
