'use strict';
/* Build 44: Font previewer rules (js/fontbrowse.js) — browse all fonts. */
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../js/fontbrowse.js');

const LANES = [
  { id: 'project', family: 'B44 Sans', style: 'Regular', kind: 'project', short: 'B44 Sans Regular' },
  { id: 'builtin:hack-regular', family: 'Hack', style: 'Regular', kind: 'builtin', short: 'Hack Regular' },
  { id: 'myfont:k1', family: 'Mine', style: 'Bold', kind: 'myfont', short: 'Mine Bold' }
];
const METRICS = { ascender: 0.8, capHeight: 0.7, xHeight: 0.5, descender: -0.2, width: 0.5 };

test('fontbrowse: the defaults and limits', function () {
  assert.equal(B.SIZE, 28);
  assert.ok(B.MIN_SIZE < B.SIZE && B.SIZE < B.MAX_SIZE);
  assert.equal(B.MIN_SIZE, 12);
  assert.equal(B.MAX_SIZE, 72);
  assert.equal(B.SAMPLE, 'Handgloves');
  assert.equal(B.MAX_SAMPLE, 120);
  assert.deepEqual(B.VIEWS, ['tiles', 'columns']);
  assert.equal(B.DEFAULT_VIEW, 'tiles');
  assert.deepEqual(B.COLS, [1, 2, 3, 4]);
  assert.equal(B.DEFAULT_COLS, 2);
  assert.equal(B.SAMPLE_COUNT, 4);
  assert.deepEqual(B.KINDS, { project: 'This project', source: 'Source font', backup: 'Backup', builtin: 'Default font (built in)', myfont: 'My font (this browser)' });
  assert.deepEqual(B.FORMATS, { truetype: 'TrueType', cff: 'OpenType (CFF)' });
});

test('clampSize: 12 to 72 px, whole pixels, 28 for a bad value', function () {
  assert.equal(B.clampSize(28), 28);
  assert.equal(B.clampSize(4), B.MIN_SIZE);
  assert.equal(B.clampSize(400), B.MAX_SIZE);
  assert.equal(B.clampSize('31.6'), 32);
  assert.equal(B.clampSize('abc'), B.SIZE);
  assert.equal(B.clampSize(null), B.SIZE);
  assert.equal(B.clampSize(''), B.SIZE);
  assert.equal(B.clampSize(undefined), B.SIZE);
  assert.equal(B.clampSize(true), B.SIZE);
  assert.equal(B.clampSize(Infinity), B.SIZE);
});

test('cleanView and cleanCols: tiles or columns, 1 to 4 fonts per row', function () {
  assert.equal(B.cleanView('tiles'), 'tiles');
  assert.equal(B.cleanView('columns'), 'columns');
  assert.equal(B.cleanView('grid'), 'tiles');
  assert.equal(B.cleanView(null), 'tiles');
  assert.equal(B.cleanCols(1), 1);
  assert.equal(B.cleanCols(3), 3);
  assert.equal(B.cleanCols('4'), 4);
  assert.equal(B.cleanCols(2.6), 3);
  assert.equal(B.cleanCols(0), 1);
  assert.equal(B.cleanCols(9), 4);
  assert.equal(B.cleanCols('x'), 2);
  assert.equal(B.cleanCols(null), 2);
  assert.equal(B.cleanCols(''), 2);
  assert.equal(B.cleanCols(true), 2);
});

test('cleanSample: one trimmed line, SAMPLE when empty, at most 120 characters', function () {
  assert.equal(B.cleanSample('Hello'), 'Hello');
  assert.equal(B.cleanSample('  Hello\n\tworld  '), 'Hello world');
  assert.equal(B.cleanSample(''), B.SAMPLE);
  assert.equal(B.cleanSample('   '), B.SAMPLE);
  assert.equal(B.cleanSample(null), B.SAMPLE);
  assert.equal(B.cleanSample(undefined), B.SAMPLE);
  assert.equal(B.cleanSample('x'.repeat(300)).length, B.MAX_SAMPLE);
});

test('samples: half, three quarters, one and a half and twice the font test size', function () {
  assert.deepEqual(B.samples(28), [14, 21, 42, 56]);
  assert.deepEqual(B.samples(40), [20, 30, 60, 80]);
  assert.deepEqual(B.samples(72), [36, 54, 108, 144]);
  assert.deepEqual(B.samples(12), [11, 18, 24]); // 12 would repeat the font test size
  assert.deepEqual(B.samples('x'), [14, 21, 42, 56]); // the default size
  assert.deepEqual(B.samples(96), [36, 54, 108, 144]); // 96 clamps to the largest font test size, 72
  [12, 20, 28, 33, 48, 72].forEach(function (s) {
    const list = B.samples(s);
    assert.ok(list.length >= 3 && list.length <= B.SAMPLE_COUNT, 'a few size samples for ' + s);
    for (let i = 0; i < list.length; i++) {
      assert.ok(list[i] >= 11 && list[i] <= 160, 'in range');
      assert.notEqual(list[i], s, 'not the font test size');
      if (i) assert.ok(list[i] > list[i - 1], 'in order, no repeats');
    }
  });
});

test('kb: KB and MB', function () {
  assert.equal(B.kb(309408), '302 KB');
  assert.equal(B.kb(196432), '192 KB');
  assert.equal(B.kb(500), '1 KB');
  assert.equal(B.kb(1572864), '1.5 MB');
  assert.equal(B.kb(0), '');
  assert.equal(B.kb(null), '');
});

test('rows: the facts of a font, family to average width', function () {
  const list = B.rows(LANES[1], { upm: 1000, glyphs: 1549, metrics: METRICS, format: 'truetype', bytes: 309408 });
  assert.deepEqual(list.map(function (r) { return r.label; }), ['Family', 'Style', 'From', 'Glyphs', 'Format', 'File size', 'Units per em', 'Ascender', 'Cap height', 'x-height', 'Descender', 'Average width']);
  const val = function (label) { return list.filter(function (r) { return r.label === label; })[0].value; };
  assert.equal(val('Family'), 'Hack');
  assert.equal(val('Style'), 'Regular');
  assert.equal(val('From'), 'Default font (built in)');
  assert.equal(val('Glyphs'), '1,549');
  assert.equal(val('Format'), 'TrueType');
  assert.equal(val('File size'), '302 KB');
  assert.equal(val('Units per em'), '1,000');
  assert.equal(val('Ascender'), '800');
  assert.equal(val('Cap height'), '700');
  assert.equal(val('x-height'), '500');
  assert.equal(val('Descender'), '\u2212200');
  assert.equal(val('Average width'), '500');
  // With 2,048 units per em and no descender.
  const big = B.rows(LANES[0], { upm: 2048, glyphs: 3, metrics: { ascender: 0.9, capHeight: 0.7, xHeight: 0.5, descender: 0, width: 0.5 } });
  const v2 = function (label) { return big.filter(function (r) { return r.label === label; })[0].value; };
  assert.equal(v2('Glyphs'), '3');
  assert.equal(v2('Units per em'), '2,048');
  assert.equal(v2('Ascender'), '1,843');
  assert.equal(v2('Descender'), '0');
  // Format and file size stay out when they are not known.
  const bare = B.rows(LANES[2], { glyphs: 0, format: 'cff', bytes: 1572864 });
  const labels = bare.map(function (r) { return r.label; });
  assert.ok(labels.indexOf('Format') >= 0 && labels.indexOf('File size') >= 0);
  assert.equal(bare.filter(function (r) { return r.label === 'Format'; })[0].value, 'OpenType (CFF)');
  assert.equal(bare.filter(function (r) { return r.label === 'File size'; })[0].value, '1.5 MB');
  const none = B.rows({ family: 'No info', kind: 'source' }, null);
  assert.ok(none.every(function (r) { return r.label !== 'Format' && r.label !== 'File size'; }));
  assert.equal(none.filter(function (r) { return r.label === 'From'; })[0].value, 'Source font');
  assert.equal(none.filter(function (r) { return r.label === 'Glyphs'; })[0].value, '0');
  assert.equal(none.filter(function (r) { return r.label === 'Units per em'; })[0].value, '1,000');
  assert.equal(none.filter(function (r) { return r.label === 'Family'; })[0].value, 'No info');
  assert.equal(none.filter(function (r) { return r.label === 'Style'; })[0].value, 'Regular');
  // Odd input never throws.
  assert.equal(B.rows(null, null).length, 10); // no format and no file size
  assert.equal(B.rows(LANES[0], { upm: -5, glyphs: -9, metrics: 'x' }).filter(function (r) { return r.label === 'Units per em'; })[0].value, '1,000');
});

test('summary: title, where it comes from, glyphs, format and size', function () {
  assert.equal(B.summary(LANES[1], { glyphs: 1549, format: 'truetype', bytes: 309408 }), 'Hack Regular \u00b7 Default font (built in) \u00b7 1,549 glyphs \u00b7 TrueType \u00b7 302 KB');
  assert.equal(B.summary(LANES[0], { glyphs: 1 }), 'B44 Sans Regular \u00b7 This project \u00b7 1 glyph');
  assert.equal(B.summary(LANES[2], { glyphs: 26, format: 'cff', bytes: 1572864 }), 'Mine Bold \u00b7 My font (this browser) \u00b7 26 glyphs \u00b7 OpenType (CFF) \u00b7 1.5 MB');
  assert.equal(B.summary({ family: 'No short', style: 'Light', kind: 'weird' }, {}), 'No short Light \u00b7 Font \u00b7 0 glyphs');
  assert.equal(B.summary(null, null), 'Untitled font Regular \u00b7 Font \u00b7 0 glyphs');
});

test('status: the count, the view, the fonts per row and the font test size', function () {
  assert.equal(B.status(LANES, { view: 'tiles', cols: 2, size: 28 }), 'Font previewer: 3 fonts \u00b7 Tiles, 2 per row \u00b7 28 px.');
  assert.equal(B.status(LANES, { view: 'columns', cols: 4, size: 36 }), 'Font previewer: 3 fonts \u00b7 Columns, 4 per row \u00b7 36 px.');
  assert.equal(B.status([LANES[0]], { view: 'tiles', cols: 1 }), 'Font previewer: 1 font \u00b7 Tiles, 1 per row \u00b7 28 px.');
  assert.equal(B.status(LANES, null), 'Font previewer: 3 fonts \u00b7 Tiles, 2 per row \u00b7 28 px.');
  assert.equal(B.status([null, { family: 'x' }, LANES[1]], { cols: 9, size: 900 }), 'Font previewer: 1 font \u00b7 Tiles, 4 per row \u00b7 72 px.');
  assert.equal(B.status([], {}), 'Font previewer: 0 fonts \u00b7 Tiles, 2 per row \u00b7 28 px.');
  assert.equal(B.status(null, { view: 'zzz' }), 'Font previewer: 0 fonts \u00b7 Tiles, 2 per row \u00b7 28 px.');
});
