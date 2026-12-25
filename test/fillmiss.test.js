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

test('FILLMISS: two sets, coverage counts the missing characters', function () {
  assert.deepEqual(F.SETS.map(function (s) { return s.id; }), ['latin1', 'latinExtA']);
  assert.deepEqual(F.SETS.map(function (s) { return s.label; }), ['Latin-1 Supplement', 'Latin Extended-A']);
  const f = baseFont();
  const cov = F.coverage(f, ['latin1', 'latinExtA']);
  assert.deepEqual(cov[0], { id: 'latin1', label: 'Latin-1 Supplement', total: 96, missing: 96 });
  assert.deepEqual(cov[1], { id: 'latinExtA', label: 'Latin Extended-A', total: 128, missing: 128 });
  // ¬ (U+00AC) has a glyph without an outline: it is not missing, and no rule drafts it.
  f.glyphs.not = glyph(0xac, 'not', 500, []);
  assert.equal(F.coverage(f, ['latin1'])[0].missing, 95);
  assert.equal(F.missing(f, ['latin1']).indexOf(0xac), -1);
  assert.deepEqual(F.coverage(f), F.coverage(f, ['latin1', 'latinExtA']));
  assert.deepEqual(F.coverage(f, ['nope']), []);
  assert.deepEqual(F.coverage(f, []), []);
  assert.equal(F.coverage(null, ['latin1'])[0].missing, 96);
  assert.equal(F.missing(f, ['latin1']).length, 95);
  assert.equal(F.missing(f, ['latin1'])[0], 0xa0);
  assert.equal(F.missing(f, ['latin1']).pop(), 0xff);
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
  [0xa1, 0xa9, 0xb5, 0xbf, 0xd7, 0xdf, 0xf0, 0xf7, 0xfe, 0x17f].forEach(function (cp) {
    assert.equal(cps.indexOf(cp), -1, 'no draft for U+' + cp.toString(16));
  });
  const names = all.drafts.map(function (d) { return d.name; });
  assert.equal(new Set(names).size, names.length, 'draft names are unique');
  all.drafts.forEach(function (d) {
    assert.equal(d.name, Model.glyphName(d.cp));
    assert.equal(d.ch, String.fromCodePoint(d.cp));
    assert.ok(Number.isInteger(d.advance) && d.advance >= 0 && d.advance <= 16384);
    assert.ok(d.contours.length > 0 && d.contours.length <= 128);
    assert.ok(typeof d.note === 'string' && d.note.length > 10);
    assert.ok(['composed', 'dotless', 'similar'].indexOf(d.method) >= 0);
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
  assert.equal(F.plan(null).missing, 224);
  assert.equal(F.plan(null).made, 0);
  assert.equal(F.plan({ glyphs: {} }, ['latin1']).drafts.length, 0);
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
  [0x41, 0x61, 0x69, 0x49, 0x6c, 0x60, 0xb4, 0xb8, 0x2da, 0xa0, 0xff, 0x100, 0x131, 0x17f, 0xd8, 0x152].forEach(function (cp) {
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
