'use strict';
/* Build 39: phrase preview rules (js/phrase.js). */
const test = require('node:test');
const assert = require('node:assert/strict');
const Phrase = require('../js/phrase.js');

test('cleanPhrase keeps lines, one space between words, and falls back to the default phrase', () => {
  assert.equal(Phrase.cleanPhrase('  The   quick\tbrown  '), 'The quick brown');
  assert.equal(Phrase.cleanPhrase('Line one\r\nLine two\rLine three'), 'Line one\nLine two\nLine three');
  assert.equal(Phrase.cleanPhrase('\n\n  Top  \n\n\n\n  Bottom  \n\n'), 'Top\n\nBottom');
  assert.equal(Phrase.cleanPhrase(''), Phrase.DEFAULT_PHRASE);
  assert.equal(Phrase.cleanPhrase('   \n  '), Phrase.DEFAULT_PHRASE);
  assert.equal(Phrase.cleanPhrase(null), Phrase.DEFAULT_PHRASE);
  const long = Phrase.cleanPhrase('x'.repeat(260));
  assert.equal(long.length, Phrase.MAX_CHARS);
  assert.equal(Phrase.cleanPhrase('a\u00a0b'), 'a b');
});

test('cleanSizes parses a list, clamps to 4..255, sorts, removes repeats and caps at 12 rows', () => {
  assert.deepEqual(Phrase.SIZES, [12, 18, 24, 36, 48, 72, 96, 120]);
  assert.deepEqual(Phrase.cleanSizes('72, 12, 24 12 300 2'), [4, 12, 24, 72, 255]);
  assert.deepEqual(Phrase.cleanSizes([36, 36, 18]), [18, 36]);
  assert.deepEqual(Phrase.cleanSizes('bad, , -3'), Phrase.SIZES);
  assert.deepEqual(Phrase.cleanSizes(''), Phrase.SIZES);
  const many = Array.from({ length: 20 }, (_, i) => i + 4);
  assert.equal(Phrase.cleanSizes(many).length, Phrase.MAX_ROWS);
  assert.equal(Phrase.cleanSizes(many)[0], 4);
});

test('tracking, word spacing, leading and alignment clamp to their ranges', () => {
  assert.equal(Phrase.cleanTracking(50), 50);
  assert.equal(Phrase.cleanTracking(-500), -100);
  assert.equal(Phrase.cleanTracking(999), 300);
  assert.equal(Phrase.cleanTracking('bad'), 0);
  assert.equal(Phrase.cleanWordSpace(-20), -20);
  assert.equal(Phrase.cleanWordSpace(-999), -50);
  assert.equal(Phrase.cleanWordSpace(999), 200);
  assert.equal(Phrase.cleanWordSpace('bad'), 0);
  assert.equal(Phrase.cleanLeading(1.4), 1.4);
  assert.equal(Phrase.cleanLeading(0.1), 0.8);
  assert.equal(Phrase.cleanLeading(9), 2.5);
  assert.equal(Phrase.cleanLeading('bad'), 1.25);
  assert.equal(Phrase.cleanLeading(1.24), 1.25);
  assert.equal(Phrase.cleanAlign('center'), 'center');
  assert.equal(Phrase.cleanAlign('right'), 'right');
  assert.equal(Phrase.cleanAlign('justify'), 'left');
  const c = Phrase.clean({});
  assert.equal(c.kern, true);
  assert.equal(c.wrap, true);
  assert.equal(c.tracking, 0);
  assert.equal(c.wordSpacing, 0);
  assert.equal(c.leading, 1.25);
  assert.equal(c.align, 'left');
  assert.deepEqual(c.sizes, Phrase.SIZES);
  assert.equal(Phrase.clean({ kern: false, wrap: false }).kern, false);
  assert.equal(Phrase.clean({ kern: false, wrap: false }).wrap, false);
});

test('spacing turns the em units into CSS pixels for one size', () => {
  const row = Phrase.spacing(48, { tracking: 50, wordSpacing: -20, leading: 1.5, kern: true });
  assert.equal(row.size, 48);
  assert.equal(row.label, '48 pt');
  assert.equal(row.fontPx, 48);
  assert.equal(row.letterSpacingPx, 2.4);
  assert.equal(row.wordSpacingPx, -0.96);
  assert.equal(row.lineHeightPx, 72);
  assert.equal(row.fontKerning, 'normal');
  const off = Phrase.spacing(12, { kern: false, tracking: 300, wordSpacing: 200, leading: 2 });
  assert.equal(off.fontKerning, 'none');
  assert.equal(off.letterSpacingPx, 3.6);
  assert.equal(off.wordSpacingPx, 2.4);
  assert.equal(off.lineHeightPx, 24);
  const big = Phrase.spacing(999, {});
  assert.equal(big.size, 255);
  assert.equal(big.fontPx, 255);
  const small = Phrase.spacing(1, {});
  assert.equal(small.size, 4);
  assert.equal(small.letterSpacingPx, 0);
  assert.equal(small.lineHeightPx, 5);
});

test('plan makes one row for each size and keeps the cleaned options', () => {
  const p = Phrase.plan({ phrase: 'Hello  world', sizes: '72, 12, 24', kern: false, tracking: 30, leading: '1.4', align: 'center' });
  assert.equal(p.options.phrase, 'Hello world');
  assert.equal(p.options.align, 'center');
  assert.equal(p.options.kern, false);
  assert.deepEqual(p.rows.map((r) => r.size), [12, 24, 72]);
  assert.deepEqual(p.rows.map((r) => r.label), ['12 pt', '24 pt', '72 pt']);
  p.rows.forEach((row) => {
    assert.equal(row.fontKerning, 'none');
    assert.equal(row.letterSpacingPx, Math.round(30 * row.size / 1000 * 100) / 100);
    assert.equal(row.lineHeightPx, Math.round(row.size * 1.4 * 100) / 100);
  });
  assert.equal(Phrase.plan({ sizes: '10, 20' }).rows.length, 2);
});

test('summary and defaults describe the spacing settings', () => {
  const s = Phrase.summary({ kern: true, tracking: 50, wordSpacing: -10, leading: 1.25, sizes: '12, 36, 72, 120' });
  assert.equal(s, 'Kerning on \u00b7 letter spacing +50 \u00b7 word spacing -10 \u00b7 line spacing 1.25 \u00b7 4 sizes');
  const off = Phrase.summary({ kern: false, sizes: '12' });
  assert.ok(off.startsWith('Kerning off \u00b7 letter spacing 0 \u00b7 word spacing 0 \u00b7 line spacing 1.25 \u00b7 1 size'));
  assert.deepEqual(Phrase.defaults(), { kern: true, tracking: 0, wordSpacing: 0, leading: 1.25, align: 'left', wrap: true });
});

test('charsOf and coverage count the visible characters of a text against a font', () => {
  assert.deepEqual(Phrase.charsOf('A B\nA\tC'), [65, 66, 67]);
  assert.deepEqual(Phrase.charsOf(''), []);
  assert.deepEqual(Phrase.charsOf(null), []);
  const font = new Set([65, 66, 0x2701]);
  assert.deepEqual(Phrase.coverage('AB BA\nC', font), { total: 3, have: 2, missing: [67] });
  assert.deepEqual(Phrase.coverage('✁✂', font), { total: 2, have: 1, missing: [0x2702] });
  assert.deepEqual(Phrase.coverage('✄✆', font), { total: 2, have: 0, missing: [0x2704, 0x2706] });
  assert.deepEqual(Phrase.coverage('  \n ', font), { total: 0, have: 0, missing: [] });
  // an array works as well as a Set, and a missing set counts as empty
  assert.deepEqual(Phrase.coverage('AB', [65, 66]), { total: 2, have: 2, missing: [] });
  assert.equal(Phrase.coverage('A', null).have, 0);
});

test('runs splits a text into runs the font has and runs with characters it lacks', () => {
  const font = new Set([65, 66, 32, 10]);
  assert.deepEqual(Phrase.runs('AB AB', font), [{ ok: true, text: 'AB AB' }]);
  assert.deepEqual(Phrase.runs('A B\n', font), [{ ok: true, text: 'A B\n' }]);
  assert.deepEqual(Phrase.runs('AxB', font), [{ ok: true, text: 'A' }, { ok: false, text: 'x' }, { ok: true, text: 'B' }]);
  assert.deepEqual(Phrase.runs('x y', font), [{ ok: false, text: 'x' }, { ok: true, text: ' ' }, { ok: false, text: 'y' }]);
  assert.deepEqual(Phrase.runs('', font), []);
  // a run never changes the text
  const text = 'A✁B C✂';
  assert.equal(Phrase.runs(text, new Set([65, 66, 67, 32])).map((r) => r.text).join(''), text);
});

test('usable lists drawable characters and sampleFor builds a sample from them', () => {
  assert.deepEqual(Phrase.usable(new Set([0x2702, 0x0a, 0x41, 0x20, 0x42, 0x07, 0xa0, 0x2701])), [0x41, 0x42, 0x2701, 0x2702]);
  assert.deepEqual(Phrase.usable([]), []);
  // letters and numbers first, words of 6 with a space when the font has U+0020
  assert.equal(Phrase.sampleFor(new Set([32, ...'ABCDEFGHIJ'.split('').map((c) => c.codePointAt(0))]), 12), 'ABCDEF GHIJ');
  // a font of symbols gives its symbols; no space in the font: one run
  assert.equal(Phrase.sampleFor(new Set([0x2701, 0x2702, 0x2703]), 48), '✁✂✃');
  assert.equal(Phrase.sampleFor(new Set([32, 0x2701, 0x2702, 0x2703, 0x2704, 0x2705, 0x2706, 0x2707]), 48), '✁✂✃✄✅✆ ✇');
  // digits count as letters or numbers; default limit 48; at most 200
  assert.equal(Phrase.sampleFor(new Set([48, 49, 50])), '012');
  const many = new Set();
  for (let cp = 65; cp < 65 + 300; cp++) many.add(cp);
  many.add(32);
  assert.equal(Phrase.coverage(Phrase.sampleFor(many), many).total, 48);
  assert.equal(Phrase.coverage(Phrase.sampleFor(many, 999), many).total, 200);
  assert.equal(Phrase.coverage(Phrase.sampleFor(new Set([65, 66, 67]), 10), new Set([65, 66, 67])).total, 3);
  // a font with only spaces or control characters has nothing to draw
  assert.equal(Phrase.sampleFor(new Set([32, 10, 9]), 48), '');
  assert.equal(Phrase.sampleFor(null, 48), '');
});

test('outlined lists the code points of project glyphs that have an outline to draw', () => {
  const glyphs = {
    notdef: { name: 'notdef', cp: null, advance: 500, contours: [[{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }]] },
    A: { name: 'A', cp: 65, advance: 600, contours: [[{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }]] },
    uni2776: { name: 'uni2776', cp: 10102, advance: 600, contours: [] },
    dot: { name: 'dot', cp: 46, advance: 200, contours: [[{ x: 0, y: 0 }]] },
    space: { name: 'space', cp: 32, advance: 250, contours: [[{ x: 0, y: 0 }, { x: 250, y: 0 }]] },
    broken: { name: 'broken', cp: 66, advance: 600, contours: null }
  };
  assert.deepEqual(Array.from(Phrase.outlined(glyphs)).sort((a, b) => a - b), [32, 65]);
  assert.equal(Phrase.outlined(null).size, 0);
  assert.equal(Phrase.outlined({}).size, 0);
  // only the outlined characters can be drawn: the sample uses them
  assert.equal(Phrase.sampleFor(Phrase.outlined(glyphs), 48), 'A');
});
