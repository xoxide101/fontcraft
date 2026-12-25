'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../js/fillmiss.js');
const Model = require('../js/model.js');

/* A box outline, clockwise in y up (FontCraft's outer direction). */
function box(x0, y0, x1, y1) {
  return [
    { x: x0, y: y0, on: true }, { x: x0, y: y1, on: true },
    { x: x1, y: y1, on: true }, { x: x1, y: y0, on: true }
  ];
}
function glyph(cp, name, advance, contours) {
  return { name: name, cp: cp, advance: advance, contours: contours };
}
function font(list) {
  const glyphs = {};
  list.forEach(function (g) { glyphs[g.name] = g; });
  return { unitsPerEm: 1000, glyphs: glyphs };
}
function ringArea(contour) {
  let sum = 0;
  for (let i = 0; i < contour.length; i++) {
    const a = contour[i];
    const b = contour[(i + 1) % contour.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum / 2;
}
function boxOf(contours) {
  let xMin = Infinity, yMin = Infinity, xMax = -Infinity, yMax = -Infinity;
  contours.forEach(function (c) { c.forEach(function (n) {
    xMin = Math.min(xMin, n.x); xMax = Math.max(xMax, n.x);
    yMin = Math.min(yMin, n.y); yMax = Math.max(yMax, n.y);
  }); });
  return { xMin: xMin, yMin: yMin, xMax: xMax, yMax: yMax };
}
function baseFont() {
  return font([
    glyph(0x41, 'A', 640, [box(40, 0, 600, 700)]),
    glyph(0x61, 'a', 520, [box(40, 0, 480, 500)]),
    glyph(0x43, 'C', 660, [box(60, 0, 600, 700)]),
    glyph(0x44, 'D', 700, [box(70, 0, 630, 700)]),
    glyph(0x64, 'd', 560, [box(40, 0, 520, 720)]),
    glyph(0x45, 'E', 600, [box(60, 0, 540, 700)]),
    glyph(0x65, 'e', 520, [box(50, 0, 470, 500)]),
    glyph(0x48, 'H', 720, [box(50, 0, 670, 700)]),
    glyph(0x68, 'h', 540, [box(40, 0, 500, 720)]),
    glyph(0x49, 'I', 300, [box(110, 0, 190, 700)]),
    glyph(0x69, 'i', 300, [box(110, 0, 190, 500), box(110, 620, 190, 720)]),
    glyph(0x4c, 'L', 580, [box(60, 0, 540, 700)]),
    glyph(0x6c, 'l', 300, [box(110, 0, 190, 720)]),
    glyph(0x4f, 'O', 700, [box(60, 0, 640, 700)]),
    glyph(0x6f, 'o', 540, [box(50, 0, 490, 500)]),
    glyph(0x54, 'T', 600, [box(20, 0, 580, 700)]),
    glyph(0x74, 't', 360, [box(30, 0, 330, 720)]),
    glyph(0x75, 'u', 540, [box(50, 0, 490, 500)]),
    glyph(0x79, 'y', 520, [box(40, 0, 480, 500)])
  ]);
}

test('FILLMISS: thirteen sets, coverage counts the missing characters', function () {
  assert.deepEqual(F.SETS.map(function (s) { return s.id; }), ['punct', 'latin1', 'latinExtA', 'latinExtB', 'latinExtAdd', 'latinExtC', 'latinExtD', 'latinExtE', 'latinExtF', 'greek', 'greekExt', 'cyrillic', 'cyrSupp']);
  assert.deepEqual(F.SETS.map(function (s) { return s.label; }), ['Punctuation and symbols', 'Latin-1 Supplement', 'Latin Extended-A', 'Latin Extended-B', 'Latin Extended Additional', 'Latin Extended-C', 'Latin Extended-D', 'Latin Extended-E', 'Latin Extended-F', 'Greek and Coptic', 'Greek Extended', 'Cyrillic', 'Cyrillic Supplement']);
  const f = baseFont();
  const cov = F.coverage(f, ['latin1', 'latinExtA']);
  assert.deepEqual(cov[0], { id: 'latin1', label: 'Latin-1 Supplement', total: 96, missing: 96 });
  assert.deepEqual(cov[1], { id: 'latinExtA', label: 'Latin Extended-A', total: 128, missing: 128 });
  assert.deepEqual(F.coverage(f).map(function (c) { return [c.id, c.total, c.missing]; }), [
    ['punct', 69, 69],
    ['latin1', 96, 96], ['latinExtA', 128, 128], ['latinExtB', 208, 208],
    ['latinExtAdd', 256, 256], ['latinExtC', 32, 32], ['latinExtD', 224, 224],
    ['latinExtE', 64, 64], ['latinExtF', 64, 64], ['greek', 144, 144],
    ['greekExt', 256, 256], ['cyrillic', 256, 256], ['cyrSupp', 48, 48]
  ]);
  // ¬ (U+00AC) has a glyph without an outline: it is not missing, and no rule drafts it.
  f.glyphs.not = glyph(0xac, 'not', 500, []);
  assert.equal(F.coverage(f, ['latin1'])[0].missing, 95);
  assert.equal(F.missing(f, ['latin1']).indexOf(0xac), -1);
  assert.equal(F.coverage(f).length, 13);
  assert.deepEqual(F.coverage(f, ['nope']), []);
  assert.deepEqual(F.coverage(f, []), []);
  assert.equal(F.coverage(null, ['latin1'])[0].missing, 96);
  assert.equal(F.missing(f, ['latin1']).length, 95);
  assert.equal(F.missing(f, ['latin1'])[0], 0xa0);
  assert.equal(F.missing(f, ['latin1']).pop(), 0xff);
  // The punct set has 69 code points; with the twelve ranges: 1,845 in all.
  // ¬ has a glyph here (no outline): 68 of the 69 are missing.
  assert.equal(F.missing(f, ['punct']).length, 68);
  // 16 marks are in Latin-1 and in punct (¡ ¢ ¥ ¦ ¨ « ¯ ° ± ´ · ¸ » ¿ × ÷):
  // each counts once when both sets are chosen. ¬ has a glyph, so it is in
  // neither missing list.
  assert.equal(F.missing(f, ['latin1', 'punct']).length, 95 + 68 - 16);
  assert.equal(F.coverage(f).reduce(function (s, c) { return s + c.total; }, 0), 1845);
  // 17 marks are in both punct and latin1: 1,828 different characters in all.
  assert.equal(F.missing(null).length, 1828);
  assert.equal(F.missing(f, ['latinExtAdd'])[0], 0x1e00);
  assert.equal(F.missing(f, ['greek']).pop(), 0x3ff);
  assert.equal(F.missing(f, ['cyrillic']).pop(), 0x4ff);
  assert.equal(F.missing(f, ['latinExtB'])[0], 0x180);
  // The six sets of Build 43.
  assert.deepEqual([F.missing(f, ['latinExtC'])[0], F.missing(f, ['latinExtC']).pop()], [0x2c60, 0x2c7f]);
  assert.deepEqual([F.missing(f, ['latinExtD'])[0], F.missing(f, ['latinExtD']).pop()], [0xa720, 0xa7ff]);
  assert.deepEqual([F.missing(f, ['latinExtE'])[0], F.missing(f, ['latinExtE']).pop()], [0xab30, 0xab6f]);
  assert.deepEqual([F.missing(f, ['latinExtF'])[0], F.missing(f, ['latinExtF']).pop()], [0x10780, 0x107bf]);
  assert.deepEqual([F.missing(f, ['greekExt'])[0], F.missing(f, ['greekExt']).pop()], [0x1f00, 0x1fff]);
  assert.deepEqual([F.missing(f, ['cyrSupp'])[0], F.missing(f, ['cyrSupp']).pop()], [0x500, 0x52f]);
});

test('FILLMISS: an accented letter uses the mark outline in the font', function () {
  const f = baseFont();
  f.glyphs.acute = glyph(0xb4, 'acute', 300, [box(100, 600, 300, 680)]);
  const d = F.draft(f, 0xe9);
  assert.equal(d.cp, 0xe9);
  assert.equal(d.ch, 'é');
  assert.equal(d.name, 'uni00E9');
  assert.equal(d.method, 'composed');
  assert.equal(d.advance, 520);
  assert.equal(d.note, 'Built from e and the mark ´ (U+00B4) in this font. Check the mark position.');
  assert.equal(d.contours.length, 2);
  // The mark is the acute outline, moved above the e and centred on it.
  assert.equal(ringArea(d.contours[1]), ringArea([{ x: 100, y: 600, on: true }, { x: 100, y: 680, on: true }, { x: 300, y: 680, on: true }, { x: 300, y: 600, on: true }]));
  const mb = boxOf([d.contours[1]]);
  assert.equal(mb.yMin, 530); // 500 + gap 30
  assert.ok(Math.abs((mb.xMin + mb.xMax) / 2 - 260) <= 1);
});

test('FILLMISS: a drawn mark when the font has none, above the base', function () {
  const f = baseFont();
  const d = F.draft(f, 0xe9);
  assert.equal(d.method, 'composed');
  assert.equal(d.note, 'Built from e and a drawn acute mark. Check the mark position.');
  assert.equal(d.contours.length, 2);
  const base = boxOf([d.contours[0]]);
  const mark = boxOf([d.contours[1]]);
  assert.ok(mark.yMin > base.yMax && mark.yMin <= base.yMax + 40);
  assert.ok(ringArea(d.contours[1]) < 0, 'the drawn mark is clockwise');
  assert.equal(d.contours[1].length, 4);
  assert.ok(d.contours[1].every(function (n) { return n.on === true; }));
  // The mark is narrower than the base and stays over it.
  assert.ok(mark.xMax - mark.xMin < base.xMax - base.xMin);
  assert.ok(mark.xMin >= base.xMin - 1 && mark.xMax <= base.xMax + 1);
});

test('FILLMISS: below marks go under the base (cedilla, ogonek)', function () {
  const f = baseFont();
  const d = F.draft(f, 0xc7); // C + cedilla
  assert.equal(d.method, 'composed');
  assert.equal(d.ch, 'Ç');
  assert.equal(d.note, 'Built from C and a drawn cedilla mark. Check the mark position.');
  assert.equal(d.contours.length, 3); // base + two drawn bars
  d.contours.slice(1).forEach(function (c) {
    assert.ok(boxOf([c]).yMax < 0, 'the drawn mark is under the base');
    assert.ok(boxOf([c]).yMax >= -160, 'and just under it');
  });
  // With a cedilla in the font, its outline is used.
  f.glyphs.cedilla = glyph(0xb8, 'cedilla', 300, [box(100, -220, 220, -80)]);
  const d2 = F.draft(f, 0xc7);
  assert.equal(d2.note, 'Built from C and the mark ¸ (U+00B8) in this font. Check the mark position.');
  assert.equal(d2.contours.length, 2);
  assert.equal(boxOf([d2.contours[1]]).yMax, -30);
  // Ogonek (ą = a + U+0328) also goes under the base.
  const d3 = F.draft(f, 0x105);
  assert.equal(d3.method, 'composed');
  d3.contours.slice(1).forEach(function (c) { assert.ok(boxOf([c]).yMax < 0); });
});

test('FILLMISS: dotless i is made from i without its dot', function () {
  const f = baseFont();
  const d = F.draft(f, 0x131);
  assert.equal(d.method, 'dotless');
  assert.equal(d.ch, 'ı');
  assert.equal(d.name, 'uni0131');
  assert.equal(d.advance, 300);
  assert.equal(d.note, 'Made from i by removing its dot.');
  assert.equal(d.contours.length, 1);
  assert.equal(boxOf(d.contours).yMax, 500);
  // No dot outline: no draft.
  const g = baseFont();
  g.glyphs.i.contours = [box(110, 0, 190, 500)];
  assert.equal(F.draft(g, 0x131), null);
  // No i: no draft.
  const h = baseFont();
  delete h.glyphs.i;
  assert.equal(F.draft(h, 0x131), null);
});

test('FILLMISS: similar letters are copied, Ø and ø get a slash', function () {
  const f = baseFont();
  const d = F.draft(f, 0xd8);
  assert.equal(d.method, 'similar');
  assert.equal(d.note, 'Copied from O, a similar letter. Check the shape.');
  assert.equal(d.advance, 700);
  assert.equal(d.contours.length, 2);
  assert.deepEqual(d.contours[0], f.glyphs.O.contours[0]);
  const bar = boxOf([d.contours[1]]);
  assert.ok(bar.xMin < 60 && bar.xMax > 640 && bar.yMin < 0 && bar.yMax > 700);
  assert.ok(ringArea(d.contours[1]) < 0, 'the slash is clockwise, like the O outline');
  const oe = F.draft(f, 0xf8);
  assert.equal(oe.contours.length, 2);
  const ae = F.draft(f, 0xe6);
  assert.equal(ae.note, 'Copied from a, a similar letter. Check the shape.');
  assert.equal(ae.advance, 520);
  assert.equal(ae.contours.length, 1);
  const AE = F.draft(f, 0xc6);
  assert.equal(AE.note, 'Copied from A, a similar letter. Check the shape.');
  const eth = F.draft(f, 0xd0);
  assert.equal(eth.note, 'Copied from D, a similar letter. Check the shape.');
  // No rule and no base letter: null.
  assert.equal(F.draft(f, 0xdf), null); // ß
  assert.equal(F.draft(f, 0xf1), null); // ñ needs n, not in this font
  const g = baseFont();
  delete g.glyphs.O;
  assert.equal(F.draft(g, 0xd8), null);
});

test('FILLMISS: every drawn mark makes a valid clockwise shape', function () {
  const f = baseFont();
  // Accented letters with drawn marks: à á â ã ä å, ç, è é ê ë, ă, ą, ę.
  const cps = [0xe0, 0xe1, 0xe2, 0xe3, 0xe4, 0xe5, 0xc7, 0xe8, 0xe9, 0xea, 0xeb, 0x103, 0x105, 0x119];
  cps.forEach(function (cp) {
    const d = F.draft(f, cp);
    assert.ok(d, 'draft for U+' + cp.toString(16));
    assert.equal(d.method, 'composed');
    d.contours.forEach(function (c) {
      c.forEach(function (n) {
        assert.ok(Number.isInteger(n.x) && Number.isInteger(n.y), 'whole units');
        assert.ok(n.on === true, 'drawn outlines use on-curve points only');
        assert.ok(Math.abs(n.x) <= 16384 && Math.abs(n.y) <= 16384, 'inside the model limits');
      });
    });
    // Ring above (å): base, outer ring clockwise, inner ring counter-clockwise.
    if (cp === 0xe5) {
      assert.equal(d.contours.length, 3);
      assert.ok(ringArea(d.contours[1]) < 0);
      assert.ok(ringArea(d.contours[2]) > 0);
      assert.equal(d.contours[1].length, 24);
    }
  });
  assert.equal(F.draft(f, 0xe1).note, 'Built from a and a drawn acute mark. Check the mark position.');
  assert.equal(F.draft(f, 0xe2).note, 'Built from a and a drawn circumflex mark. Check the mark position.');
  assert.equal(F.draft(f, 0xe3).note, 'Built from a and a drawn tilde mark. Check the mark position.');
  assert.equal(F.draft(f, 0xe4).note, 'Built from a and a drawn diaeresis mark. Check the mark position.');
  assert.equal(F.draft(f, 0xe5).note, 'Built from a and a drawn ring above mark. Check the mark position.');
  assert.equal(F.draft(f, 0x103).note, 'Built from a and a drawn breve mark. Check the mark position.');
  assert.equal(F.draft(f, 0x105).note, 'Built from a and a drawn ogonek mark. Check the mark position.');
  assert.equal(F.draft(f, 0x119).note, 'Built from e and a drawn ogonek mark. Check the mark position.');
});

test('FILLMISS: the plan drafts only missing characters and respects the limit', function () {
  const f = baseFont();
  const all = F.plan(f, ['latin1', 'latinExtA']);
  assert.equal(all.missing, 224);
  assert.equal(all.drafts.length, all.made);
  assert.equal(all.leftOut, 0);
  const cps = all.drafts.map(function (d) { return d.cp; });
  assert.equal(new Set(cps).size, cps.length, 'one draft for each character');
  // Nothing the font has, everything is in the two sets.
  cps.forEach(function (cp) {
    assert.ok(cp >= 0xa0 && cp <= 0x17f, 'U+' + cp.toString(16));
    assert.equal(Object.values(f.glyphs).some(function (g) { return g.cp === cp; }), false);
  });
  // Known drafts, one for each rule.
  [0x131, 0x110, 0x111, 0x126, 0x127, 0x141, 0x142, 0x152, 0x153, 0x166, 0x167].forEach(function (cp) {
    assert.ok(cps.indexOf(cp) >= 0, 'draft for U+' + cp.toString(16));
  });
  [0xd8, 0xf8, 0xc6, 0xe6, 0xd0, 0xc7, 0xe9, 0xe0, 0xe8, 0xec, 0xf2, 0xc0, 0xcc, 0xd2].forEach(function (cp) {
    assert.ok(cps.indexOf(cp) >= 0, 'draft for U+' + cp.toString(16));
  });
  // No rule for these: not drafted.
  [0xa9, 0xb5, 0xdf, 0xf0, 0xfe, 0x17f].forEach(function (cp) {
    assert.equal(cps.indexOf(cp), -1, 'no draft for U+' + cp.toString(16));
  });
  // Build 45: the punctuation rule drafts the signs of Latin-1 too (¡ ¿ × ÷).
  [0xa1, 0xbf, 0xd7, 0xf7].forEach(function (cp) {
    const d = all.drafts.find(function (x) { return x.cp === cp; });
    assert.ok(d, 'draft for U+' + cp.toString(16));
    assert.equal(d.method, 'punct');
  });
  const names = all.drafts.map(function (d) { return d.name; });
  assert.equal(new Set(names).size, names.length, 'draft names are unique');
  all.drafts.forEach(function (d) {
    assert.equal(d.name, Model.glyphName(d.cp));
    assert.equal(d.ch, String.fromCodePoint(d.cp));
    assert.ok(Number.isInteger(d.advance) && d.advance >= 0 && d.advance <= 16384);
    assert.ok(d.contours.length > 0 && d.contours.length <= 128);
    assert.ok(typeof d.note === 'string' && d.note.length > 10);
    assert.ok(['composed', 'dotless', 'similar', 'punct'].indexOf(d.method) >= 0);
  });
  // Limit: five drafts, the rest counted and left out.
  const five = F.plan(f, ['latin1', 'latinExtA'], { limit: 5 });
  assert.equal(five.drafts.length, 5);
  assert.equal(five.made, all.made);
  assert.equal(five.leftOut, all.made - 5);
  assert.deepEqual(five.drafts.map(function (d) { return d.cp; }), cps.slice(0, 5));
  const none = F.plan(f, ['latin1'], { limit: 0 });
  assert.equal(none.drafts.length, 0);
  assert.equal(none.leftOut, none.made);
  assert.ok(none.made > 0);
  // Only one set: the other set is not touched.
  const l1 = F.plan(f, ['latin1']);
  assert.equal(l1.missing, 96);
  assert.ok(l1.drafts.every(function (d) { return d.cp <= 0xff; }));
});

test('FILLMISS: characters already in the font are not drafted', function () {
  const f = baseFont();
  f.glyphs['uni00E9'] = glyph(0xe9, 'uni00E9', 520, [box(50, 0, 470, 520)]);
  f.glyphs['uni0131'] = glyph(0x131, 'uni0131', 300, [box(110, 0, 190, 500)]);
  const p = F.plan(f, ['latin1', 'latinExtA']);
  const cps = p.drafts.map(function (d) { return d.cp; });
  assert.equal(cps.indexOf(0xe9), -1);
  assert.equal(cps.indexOf(0x131), -1);
  assert.equal(p.missing, 222);
  assert.equal(F.coverage(f, ['latin1'])[0].missing, 95);
});

test('FILLMISS: a complete set gives no drafts; bad input is safe', function () {
  const f = baseFont();
  const counts = F.plan(f, ['latin1'], { limit: 0 });
  assert.ok(counts.made > 0);
  assert.equal(F.plan(null).drafts.length, 0);
  assert.equal(F.plan(null).missing, 1828);
  assert.equal(F.plan(null).made, 0);
  // An empty font has no letters: only the 15 signs of Latin-1 that need no
  // letter are drafted, from a drawn dot and the default stem width.
  const bare = F.plan({ glyphs: {} }, ['latin1']);
  assert.equal(bare.drafts.length, 15);
  assert.equal(bare.made, 15);
  assert.ok(bare.drafts.every(function (d) { return d.method === 'punct'; }));
  assert.equal(F.plan({ glyphs: {} }, ['latinExtA']).drafts.length, 0);
  assert.equal(F.plan({ glyphs: {} }, ['latin1']).missing, 96);
  assert.equal(F.draft(null, 0xe9), null);
  assert.deepEqual(F.draft(f, 0xe9), F.draft(f, 0xe9));
  assert.equal(F.draft(f, 0x41), null); // A has no rule
  assert.equal(F.draft(f, 0x1f600), null);
  assert.equal(F.draft(f, NaN), null);
  assert.equal(F.draft(f, 'x'), null);
  // A list of glyphs works too.
  const list = { unitsPerEm: 1000, glyphs: [glyph(0x65, 'e', 520, [box(50, 0, 470, 500)])] };
  assert.equal(F.draft(list, 0xe9).method, 'composed');
});

test('FILLMISS: sizes follow the font scale (units per em 2048)', function () {
  const f = font([glyph(0x65, 'e', 1060, [box(100, 0, 940, 1024)])]);
  f.unitsPerEm = 2048;
  const d = F.draft(f, 0xe9);
  assert.equal(d.advance, 1060);
  const base = boxOf([d.contours[0]]);
  const mark = boxOf([d.contours[1]]);
  assert.equal(mark.yMin, 1024 + Math.round(2048 * 0.03)); // gap 61
  assert.ok(mark.yMax > mark.yMin);
  // The drawn mark is bigger on a bigger em.
  const small = F.draft(baseFont(), 0xe9);
  assert.ok((mark.yMax - mark.yMin) > boxOf([small.contours[1]]).yMax - boxOf([small.contours[1]]).yMin);
});

test('FILLMISS: SOURCE_CPS lists the sets and the letters and marks a draft needs', function () {
  const cps = F.SOURCE_CPS;
  assert.equal(new Set(cps).size, cps.length);
  for (let i = 1; i < cps.length; i++) assert.ok(cps[i] > cps[i - 1], 'sorted, no repeats');
  [0x41, 0x61, 0x69, 0x49, 0x6c, 0x60, 0xb4, 0xb8, 0x2da, 0xa0, 0xff, 0x100, 0x131, 0x17f, 0xd8, 0x152,
    0x1a0, 0x1cd, 0x1e00, 0x1ea4, 0x1eff, 0x31b, 0x323, 0x313, 0x342, 0x345, 0x391, 0x386, 0x3ff, 0x400, 0x415, 0x4ff,
    0x500, 0x52f, 0x2c60, 0x2c7f, 0xa720, 0xa7ff, 0xab30, 0xab6f, 0x1f00, 0x1fff, 0x10780, 0x107bf].forEach(function (cp) {
    assert.ok(cps.indexOf(cp) >= 0, 'U+' + cp.toString(16));
  });
  assert.equal(cps.indexOf(0x2701), -1);
  assert.equal(cps.indexOf(0x1f600), -1);
  // Every base letter and mark the drafts of a small font used is in the list.
  const f = baseFont();
  F.plan(f, ['latin1', 'latinExtA']).drafts.forEach(function (d) {
    assert.ok(cps.indexOf(d.cp) >= 0, 'draft U+' + cpText(d.cp));
  });
  function cpText(cp) { return cp.toString(16); }
});

/* A font with Latin and Greek and Cyrillic base letters for the new sets. */
function widerFont() {
  return font([
    glyph(0x41, 'A', 640, [box(40, 0, 600, 700)]),
    glyph(0x61, 'a', 520, [box(40, 0, 480, 500)]),
    glyph(0x45, 'E', 600, [box(60, 0, 540, 700)]),
    glyph(0x4f, 'O', 700, [box(60, 0, 640, 700)]),
    glyph(0x53, 'S', 600, [box(60, 0, 540, 700)]),
    glyph(0x55, 'U', 660, [box(60, 0, 620, 700)]),
    glyph(0x59, 'Y', 640, [box(40, 0, 600, 700)]),
    glyph(0x391, 'Alpha', 700, [box(70, 0, 630, 700)]),
    glyph(0x399, 'Iota', 300, [box(110, 0, 190, 700)]),
    glyph(0x3b9, 'iota', 300, [box(110, 0, 190, 500)]),
    glyph(0x415, 'IE', 600, [box(60, 0, 540, 700)]),
    glyph(0x418, 'ISHORT', 600, [box(60, 0, 540, 700)]),
    glyph(0x423, 'US', 600, [box(60, 0, 540, 700)])
  ]);
}

function allInside(d) {
  d.contours.forEach(function (c) {
    c.forEach(function (n) {
      assert.ok(Number.isInteger(n.x) && Number.isInteger(n.y), 'whole units');
      assert.ok(Math.abs(n.x) <= 16384 && Math.abs(n.y) <= 16384, 'inside the model limits');
      assert.equal(typeof n.on, 'boolean');
    });
  });
}

test('FILLMISS: a letter with two marks stacks them (above, or above and below)', function () {
  const f = widerFont();
  // Ấ (U+1EA4) = A + circumflex + acute: both above, acute over circumflex.
  const a1 = F.draft(f, 0x1ea4);
  assert.equal(a1.method, 'composed');
  assert.equal(a1.note, 'Built from A and a drawn circumflex mark and a drawn acute mark. Check the mark positions.');
  assert.equal(a1.contours.length, 4); // A + 2 bars of the circumflex + 1 bar of the acute
  const base = boxOf([a1.contours[0]]);
  const circ = boxOf(a1.contours.slice(1, 3));
  const acute = boxOf([a1.contours[3]]);
  assert.equal(circ.yMin, base.yMax + 30);
  assert.ok(acute.yMin > circ.yMax, 'the acute sits above the circumflex');
  assert.ok(Math.abs((circ.xMin + circ.xMax) / 2 - 320) <= 1);
  assert.ok(Math.abs((acute.xMin + acute.xMax) / 2 - 320) <= 6);
  allInside(a1);
  // Ặ (U+1EB6) = A + dot below + breve (NFD order): one mark under, one over.
  const a2 = F.draft(f, 0x1eb6);
  assert.equal(a2.note, 'Built from A and a drawn dot below mark and a drawn breve mark. Check the mark positions.');
  assert.equal(a2.contours.length, 5); // A + dot + 3 bars of the breve
  assert.ok(boxOf([a2.contours[1]]).yMax < 0, 'the dot below sits under the base');
  a2.contours.slice(2).forEach(function (c) { assert.ok(boxOf([c]).yMin > base.yMax); });
  allInside(a2);
  // Ǖ (U+1D5) = U + diaeresis + macron: U, two dots, one bar.
  const u = F.draft(f, 0x1d5);
  assert.equal(u.note, 'Built from U and a drawn diaeresis mark and a drawn macron mark. Check the mark positions.');
  assert.equal(u.contours.length, 4);
  const uBase = boxOf([u.contours[0]]);
  const dots = boxOf(u.contours.slice(1, 3));
  const bar = boxOf([u.contours[3]]);
  assert.equal(dots.yMin, uBase.yMax + 30);
  assert.ok(bar.yMin > dots.yMax);
  allInside(u);
  // Ǻ (U+1FA) = A + ring above (outer and hole) + acute.
  const ring = F.draft(f, 0x1fa);
  assert.equal(ring.contours.length, 4); // A + ring (outer and hole) + acute
  assert.ok(ringArea(ring.contours[1]) < 0 && ringArea(ring.contours[2]) > 0);
  assert.ok(boxOf([ring.contours[3]]).yMin > boxOf(ring.contours.slice(1, 3)).yMax);
  // The compose rule takes at most two marks; the sets have no letter with three.
  assert.equal(F.draft(f, 0x1f0), null); // ǰ = j + caron, no j in this font
});

test('FILLMISS: Latin Extended-B, Greek and Cyrillic letters', function () {
  const f = widerFont();
  // Ǎ (U+01CD) = A + caron: two bars above.
  const caron = F.draft(f, 0x1cd);
  assert.equal(caron.note, 'Built from A and a drawn caron mark. Check the mark position.');
  assert.equal(caron.contours.length, 3);
  assert.ok(boxOf(caron.contours.slice(1)).yMin > 700);
  // Ș (U+0218) = S + comma below: one small bar under the base.
  const comma = F.draft(f, 0x218);
  assert.equal(comma.note, 'Built from S and a drawn comma below mark. Check the mark position.');
  assert.ok(boxOf([comma.contours[1]]).yMax < 0);
  // Ȳ (U+0232) = Y + macron: one bar above.
  const yBar = F.draft(f, 0x232);
  assert.equal(yBar.note, 'Built from Y and a drawn macron mark. Check the mark position.');
  assert.equal(yBar.contours[1].length, 4);
  // Ά (U+0386) = Α + acute (tonos).
  const alpha = F.draft(f, 0x386);
  assert.equal(alpha.ch, 'Ά');
  assert.equal(alpha.name, 'uni0386');
  assert.equal(alpha.note, 'Built from Α and a drawn acute mark. Check the mark position.');
  assert.equal(alpha.advance, 700);
  assert.ok(boxOf([alpha.contours[1]]).yMin > 700);
  // ΐ (U+0390) = ι + diaeresis + acute: two dots and one bar.
  const iota = F.draft(f, 0x390);
  assert.equal(iota.note, 'Built from ι and a drawn diaeresis mark and a drawn acute mark. Check the mark positions.');
  assert.equal(iota.contours.length, 4);
  // Ϊ (U+03AA) = Ι + diaeresis.
  const iotaDia = F.draft(f, 0x3aa);
  assert.equal(iotaDia.contours.length, 3);
  assert.equal(iotaDia.advance, 300);
  // Ё (U+0401) = Е + diaeresis; Й (U+0419) = И + breve; Ў (U+040E) = У + breve.
  const yo = F.draft(f, 0x401);
  assert.equal(yo.ch, 'Ё');
  assert.equal(yo.note, 'Built from Е and a drawn diaeresis mark. Check the mark position.');
  assert.equal(yo.contours.length, 3);
  const ishort = F.draft(f, 0x419);
  assert.equal(ishort.ch, 'Й');
  assert.equal(ishort.contours.length, 4);
  assert.equal(ishort.advance, 600);
  assert.equal(F.draft(f, 0x40e).contours.length, 4);
  // ё (U+0451) needs е, which this font does not have: no draft.
  assert.equal(F.draft(f, 0x451), null);
  [caron, comma, yBar, alpha, iota, iotaDia, yo, ishort].forEach(allInside);
});

test('FILLMISS: the horn sits at the right side near the top (Ơ, Ư)', function () {
  const f = widerFont();
  const o = F.draft(f, 0x1a0);
  assert.equal(o.ch, 'Ơ');
  assert.equal(o.method, 'composed');
  assert.equal(o.note, 'Built from O and a drawn horn mark. Check the mark position.');
  assert.equal(o.contours.length, 2);
  const base = boxOf([o.contours[0]]);
  const horn = boxOf([o.contours[1]]);
  assert.ok(horn.xMin >= base.xMax - 30, 'the horn starts at the right edge of the letter');
  assert.ok(horn.xMax > base.xMax, 'and reaches past it');
  assert.ok(horn.yMin > base.yMin + (base.yMax - base.yMin) * 0.6, 'near the top');
  assert.ok(horn.yMax <= base.yMax + 40, 'not above the top');
  allInside(o);
  const u = F.draft(f, 0x1af); // Ư
  assert.equal(u.note, 'Built from U and a drawn horn mark. Check the mark position.');
  assert.ok(boxOf([u.contours[1]]).xMax > 620);
});

test('FILLMISS: the draft cap covers every set; more sets in the plan', function () {
  assert.ok(F.MAX_DRAFTS >= 1845, 'the cap never trims a full list');
  const f = widerFont();
  const all = F.plan(f);
  assert.equal(all.missing, 1828 - 6); // Α, Ι, ι, Е, И, У are in the sets and in the font
  assert.equal(all.drafts.length, all.made);
  assert.equal(all.leftOut, 0);
  const cps = all.drafts.map(function (d) { return d.cp; });
  [0x1ea4, 0x1eb6, 0x1d5, 0x1fa, 0x1a0, 0x1cd, 0x218, 0x232, 0x386, 0x390, 0x401, 0x419, 0x40e].forEach(function (cp) {
    assert.ok(cps.indexOf(cp) >= 0, 'draft for U+' + cp.toString(16));
  });
  const names = all.drafts.map(function (d) { return d.name; });
  assert.equal(new Set(names).size, names.length, 'draft names are unique');
  all.drafts.forEach(function (d) { assert.ok(d.cp >= 0x21, 'U+' + d.cp.toString(16)); });
  // ẞ (U+1E9E) and the micro sign have no rule.
  assert.equal(cps.indexOf(0x1e9e), -1);
  assert.equal(cps.indexOf(0xb5), -1);
  // A limit works with the new sets too.
  const three = F.plan(f, ['latinExtAdd'], { limit: 3 });
  assert.equal(three.drafts.length, 3);
  assert.equal(three.leftOut, three.made - 3);
  assert.ok(three.drafts.every(function (d) { return d.cp >= 0x1e00 && d.cp <= 0x1eff; }));
});

function tri(a, b, c) {
  return [{ x: a[0], y: a[1], on: true }, { x: b[0], y: b[1], on: true }, { x: c[0], y: c[1], on: true }];
}

test('FILLMISS: Greek Extended letters with two and three marks', function () {
  const f = font([
    glyph(0x3b1, 'alpha', 560, [box(40, 0, 520, 500)]),
    glyph(0x3c9, 'omega', 620, [box(40, 0, 580, 500)]),
    glyph(0x3c5, 'upsilon', 560, [box(40, 0, 520, 500)]),
    glyph(0x6c, 'l', 300, [box(110, 0, 190, 720)])
  ]);
  // ἅ (U+1F05) = α + dasia + acute: two marks above, in NFD order.
  const das = F.draft(f, 0x1f05);
  assert.equal(das.method, 'composed');
  assert.equal(das.note, 'Built from α and a drawn dasia mark and a drawn acute mark. Check the mark positions.');
  assert.equal(das.contours.length, 4); // α + 2 bars of the dasia + 1 bar of the acute
  const dBase = boxOf([das.contours[0]]);
  const dasia = boxOf(das.contours.slice(1, 3));
  const acute = boxOf([das.contours[3]]);
  assert.equal(dasia.yMin, dBase.yMax + 30);
  assert.ok(acute.yMin > dasia.yMax);
  allInside(das);
  // ἁ (U+1F01) = α + dasia only; ἀ (U+1F00) = α + psili: different drawn marks.
  const rough = F.draft(f, 0x1f01);
  assert.equal(rough.note, 'Built from α and a drawn dasia mark. Check the mark position.');
  assert.equal(rough.contours.length, 3);
  const smooth = F.draft(f, 0x1f00);
  assert.equal(smooth.note, 'Built from α and a drawn psili mark. Check the mark position.');
  assert.equal(boxOf(smooth.contours.slice(1)).yMin, 530);
  assert.equal(boxOf(rough.contours.slice(1)).yMin, 530);
  assert.notDeepEqual(smooth.contours.slice(1, 3), rough.contours.slice(1, 3), 'psili and dasia curl the other way');
  // ᾧ (U+1FA7) = ω + dasia + perispomeni + iota subscript: three marks, the
  // iota subscript under the letter.
  const three = F.draft(f, 0x1fa7);
  assert.equal(three.note, 'Built from ω and a drawn dasia mark, a drawn perispomeni mark and a drawn iota subscript mark. Check the mark positions.');
  assert.equal(three.contours.length, 6); // ω + 2 + 2 + 1
  const wBase = boxOf([three.contours[0]]);
  const ps = boxOf(three.contours.slice(1, 3));
  const peri = boxOf(three.contours.slice(3, 5));
  const under = boxOf([three.contours[5]]);
  assert.equal(ps.yMin, wBase.yMax + 30);
  assert.ok(peri.yMin > ps.yMax, 'the perispomeni goes over the dasia');
  assert.ok(under.yMax < 0, 'the iota subscript sits under the base');
  allInside(three);
  // ᾇ (U+1F87) = α + psili + perispomeni + iota subscript; ῇ (U+1FC7) needs η.
  assert.equal(F.draft(f, 0x1f87).contours.length, 6);
  assert.equal(F.draft(f, 0x1fc7), null);
  // Greek Extended υ + diaeresis + grave (U+1F52: no grave here, drawn acute stays covered above).
  assert.equal(F.draft(f, 0x1fd2), null); // ΐ with grave needs ι
  const ups = F.draft(f, 0x1f52); // ὒ = υ + psili + grave
  assert.equal(ups.note, 'Built from υ and a drawn psili mark and a drawn grave mark. Check the mark positions.');
  allInside(ups);
});

test('FILLMISS: make or redo one character from a template and a direction', function () {
  const f = widerFont();
  f.glyphs.L = glyph(0x4c, 'L', 580, [tri([100, 0], [100, 700], [500, 0])]);
  f.glyphs.hyphen = glyph(0x2d, 'hyphen', 300, [box(40, 320, 260, 380)]);
  // The automatic base letter (defaultTemplate): NFD base, i, or the similar letter.
  assert.equal(F.defaultTemplate(f, 0x1ea4), 0x41);
  assert.equal(F.defaultTemplate(f, 0x141), 0x4c);
  assert.equal(F.defaultTemplate(f, 0x131), 0x69);
  assert.equal(F.defaultTemplate(f, 0x41), null);
  assert.equal(F.defaultTemplate(null, 0x41), null);
  // A template letter in place of the base: Ấ built on E.
  const onE = F.custom(f, { cp: 0x1ea4, template: 0x45 });
  assert.equal(onE.method, 'composed');
  assert.equal(onE.note, 'Built from E (template) and a drawn circumflex mark and a drawn acute mark. Check the mark positions.');
  assert.equal(onE.advance, 600);
  assert.equal(onE.base.cp, 0x45);
  assert.deepEqual(boxOf([onE.contours[0]]), { xMin: 60, yMin: 0, xMax: 540, yMax: 700 });
  assert.equal(boxOf(onE.contours.slice(1, 3)).yMin, 730);
  allInside(onE);
  // Auto with no template gives the same draft as the automatic rule.
  const auto = F.custom(f, { cp: 0x1ea4 });
  assert.equal(auto.note, 'Built from A and a drawn circumflex mark and a drawn acute mark. Check the mark positions.');
  assert.deepEqual(auto.contours, F.draft(f, 0x1ea4).contours);
  assert.deepEqual(auto.base, F.draft(f, 0x1ea4).base);
  // A character with no marks is a copy of the template; the direction
  // mirrors or turns the copy and keeps the outer direction clockwise.
  const plain = F.custom(f, { cp: 0x41, template: 0x4c });
  assert.equal(plain.note, 'Copied from L (template). Check the shape.');
  assert.equal(plain.advance, 580);
  assert.equal(plain.contours.length, 1);
  const pts = function (d) { return d.contours[0].map(function (n) { return [n.x, n.y]; }); };
  assert.deepEqual(pts(plain), [[100, 0], [100, 700], [500, 0]]);
  assert.ok(ringArea(plain.contours[0]) < 0);
  const flipped = F.custom(f, { cp: 0x41, template: 0x4c, direction: 'flipH' });
  assert.equal(flipped.note, 'Copied from L (template) mirrored left-right. Check the shape.');
  assert.deepEqual(pts(flipped), [[100, 0], [500, 700], [500, 0]]);
  assert.ok(ringArea(flipped.contours[0]) < 0, 'still clockwise');
  const upside = F.custom(f, { cp: 0x41, template: 0x4c, direction: 'flipV' });
  assert.deepEqual(pts(upside), [[500, 700], [100, 0], [100, 700]]);
  assert.ok(ringArea(upside.contours[0]) < 0);
  const turned = F.custom(f, { cp: 0x41, template: 0x4c, direction: 'rot180' });
  assert.equal(turned.note, 'Copied from L (template) turned 180°. Check the shape.');
  assert.deepEqual(pts(turned), [[500, 700], [500, 0], [100, 700]]);
  assert.ok(ringArea(turned.contours[0]) < 0);
  // A direction on an accented letter: the base is mirrored, the marks stay over it.
  const dirAcc = F.custom(f, { cp: 0x100, template: 0x4c, direction: 'flipH' });
  assert.equal(dirAcc.note, 'Built from L (template) mirrored left-right and a drawn macron mark. Check the mark position.');
  assert.deepEqual(pts(dirAcc), [[100, 0], [500, 700], [500, 0]]);
  assert.equal(boxOf([dirAcc.contours[1]]).yMin, 730);
  // A mark template: the drawn macron copies the hyphen outline, stretched
  // into the same box as the drawn macron.
  const bar = F.custom(f, { cp: 0x100, markTemplate: 0x2d });
  assert.equal(bar.note, 'Built from A and a macron mark copied from - (template). Check the mark position.');
  assert.equal(bar.contours.length, 2);
  assert.equal(bar.contours[1].length, 4);
  assert.deepEqual(boxOf([bar.contours[1]]), boxOf([F.draft(f, 0x100).contours[1]]));
  // Redo a character that is already in the font: custom() still drafts it.
  f.glyphs.E2 = glyph(0xe9, 'uni00E9', 520, [box(50, 0, 470, 520)]);
  assert.ok(F.custom(f, { cp: 0xc9 })); // É: already in the font, E is the base
  // No base and no template: null. Empty glyphs are not templates.
  assert.equal(F.custom(f, { cp: 0x2701 }), null);
  assert.equal(F.custom(f, { cp: null }), null);
  assert.equal(F.custom(null, { cp: 0x41 }), null);
  f.glyphs.empty = glyph(0x2018, 'quoteleft', 300, []);
  assert.equal(F.custom(f, { cp: 0x41, template: 0x2018 }), null);
  // templates(font): the letters with an outline, sorted by code point.
  const list = F.templates(f);
  const tcps = list.map(function (t) { return t.cp; });
  for (let i = 1; i < tcps.length; i++) assert.ok(tcps[i] > tcps[i - 1]);
  [0x2d, 0x41, 0x45, 0x4c, 0x61, 0x391].forEach(function (cp) { assert.ok(tcps.indexOf(cp) >= 0, 'template U+' + cp.toString(16)); });
  assert.equal(tcps.indexOf(0x2018), -1);
  assert.ok(list.every(function (t) { return t.ch === String.fromCodePoint(t.cp) && t.name === Model.glyphName(t.cp); }));
});

test('FILLMISS: mark gap and mark size settings', function () {
  const f = widerFont();
  const def = F.draft(f, 0x100); // Ā: drawn macron over A (yMax 700, width 560)
  assert.equal(boxOf([def.contours[1]]).yMin, 730);
  const wide = F.draft(f, 0x100, { gapPct: 6 });
  assert.equal(boxOf([wide.contours[1]]).yMin, 760);
  assert.equal(boxOf([wide.contours[1]]).xMin, boxOf([def.contours[1]]).xMin, 'gap does not move the mark sideways');
  const tight = F.draft(f, 0x100, { gapPct: 0 });
  assert.equal(boxOf([tight.contours[1]]).yMin, 701, 'at least one unit');
  const big = F.draft(f, 0x100, { scalePct: 150 });
  const bd = boxOf([def.contours[1]]);
  const bb = boxOf([big.contours[1]]);
  assert.ok(bb.xMax - bb.xMin > bd.xMax - bd.xMin, 'bigger mark');
  assert.equal(bb.yMin, 730, 'the mark still starts at the gap');
  assert.ok(Math.abs((bb.xMin + bb.xMax) / 2 - 320) <= 1, 'still centred');
  const small = boxOf([F.draft(f, 0x100, { scalePct: 60 }).contours[1]]);
  assert.ok(small.xMax - small.xMin < bd.xMax - bd.xMin);
  // The gap moves stacked marks and marks below too (Ặ = A + dot below + breve).
  const a2 = F.draft(f, 0x1eb6, { gapPct: 6 });
  assert.equal(boxOf([a2.contours[1]]).yMax, -60, 'dot below 60 under the base');
  assert.equal(boxOf(a2.contours.slice(2)).yMin, 760);
  // Bad settings fall back to the defaults; out-of-range settings are clamped;
  // plan() passes them on.
  assert.deepEqual(F.draft(f, 0x100, { gapPct: 'x', scalePct: null }).contours, def.contours);
  assert.deepEqual(F.draft(f, 0x100, { gapPct: 50, scalePct: 900 }).contours, F.draft(f, 0x100, { gapPct: 15, scalePct: 200 }).contours);
  const planA = F.plan(f, ['latinExtAdd'], { limit: 2, gapPct: 6 });
  const planB = F.plan(f, ['latinExtAdd'], { limit: 2 });
  assert.deepEqual(planA.drafts[0].contours, F.draft(f, planA.drafts[0].cp, { gapPct: 6 }).contours);
  assert.notDeepEqual(planA.drafts[0].contours, planB.drafts[0].contours);
});

test('FILLMISS: glyphs far outside the limits are clamped to whole units', function () {
  const f = font([glyph(0x65, 'e', 99999, [box(-40000, -40000, 40000, 40000)])]);
  const d = F.draft(f, 0xe9);
  assert.equal(d.advance, 16384);
  d.contours.forEach(function (c) {
    c.forEach(function (n) {
      assert.ok(Math.abs(n.x) <= 16384 && Math.abs(n.y) <= 16384);
    });
  });
});
