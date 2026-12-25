'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../js/fillmiss.js');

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
  return { unitsPerEm: 1000, xHeight: 500, capHeight: 700, ascender: 800, descender: -200, glyphs: glyphs };
}
function boxOf(contours) {
  let xMin = Infinity, yMin = Infinity, xMax = -Infinity, yMax = -Infinity;
  contours.forEach(function (c) { c.forEach(function (n) {
    xMin = Math.min(xMin, n.x); xMax = Math.max(xMax, n.x);
    yMin = Math.min(yMin, n.y); yMax = Math.max(yMax, n.y);
  }); });
  return { xMin: xMin, yMin: yMin, xMax: xMax, yMax: yMax };
}
/* A font with the letters the punctuation rule uses: l (stem 80), i with a
 * dot, o, a, S, c, Y. No punctuation at all. */
function plainFont(dotted) {
  const i = dotted === false
    ? [box(110, 0, 190, 500)]
    : [box(110, 0, 190, 500), box(115, 620, 185, 720)];
  return font([
    glyph(0x61, 'a', 520, [box(40, 0, 480, 500)]),
    glyph(0x63, 'c', 480, [box(40, 0, 440, 500)]),
    glyph(0x69, 'i', 300, i),
    glyph(0x6c, 'l', 300, [box(110, 0, 190, 720)]),
    glyph(0x6f, 'o', 540, [box(50, 0, 490, 500)]),
    glyph(0x53, 'S', 600, [box(60, 0, 540, 700)]),
    glyph(0x59, 'Y', 600, [box(40, 0, 560, 700)])
  ]);
}

test('PUNCT: one set of 69 marks and symbols, counted in coverage', function () {
  assert.equal(F.PUNCT.length, 69);
  assert.equal(F.SETS[0].id, 'punct');
  assert.equal(F.SETS[0].label, 'Punctuation and symbols');
  assert.deepEqual(F.SETS[0].cps, F.PUNCT);
  assert.deepEqual(F.PUNCT, F.PUNCT.slice().sort(function (a, b) { return a - b; }));
  [0x21, 0x2e, 0x2c, 0x3a, 0x3b, 0x3f, 0x40, 0x5e, 0x7e, 0xa1, 0xbf, 0x2013, 0x2014, 0x201c, 0x2026, 0x2212].forEach(function (cp) {
    assert.ok(F.isPunct(cp), 'U+' + cp.toString(16));
  });
  assert.equal(F.isPunct(0x41), false); // A is a letter
  assert.equal(F.isPunct(0x26), false); // & has no rule
  assert.equal(F.isPunct(0x30), false); // 0 is a digit
  const f = plainFont();
  assert.deepEqual(F.coverage(f, ['punct']), [{ id: 'punct', label: 'Punctuation and symbols', total: 69, missing: 69 }]);
  const plan = F.plan(f, ['punct']);
  assert.equal(plan.missing, 69);
  assert.equal(plan.made, 69);
  assert.equal(plan.drafts.length, 69);
  assert.equal(plan.leftOut, 0);
  assert.deepEqual(plan.drafts.map(function (d) { return d.cp; }), F.PUNCT);
  plan.drafts.forEach(function (d) {
    assert.equal(d.method, 'punct');
    assert.ok(d.contours.length >= 1, d.ch + ' has an outline');
    assert.ok(d.advance > 0, d.ch + ' has an advance');
    assert.ok(/^Built from .*\. Check the shape\.$/.test(d.note), d.ch + ' note: ' + d.note);
    assert.ok(d.base && d.base.contours.length, d.ch + ' has a base letter to compare');
    const b = boxOf(d.contours);
    assert.ok(b.xMin < d.advance && b.xMax > 0, d.ch + ' sits inside its advance');
  });
});

test('PUNCT: a font that already has punctuation gives no drafts for it', function () {
  const f = plainFont();
  f.glyphs.period = glyph(0x2e, 'period', 260, [box(90, 0, 170, 80)]);
  f.glyphs.caret = glyph(0x5e, 'asciicircum', 540, [box(100, 300, 440, 700)]);
  f.glyphs.empty = glyph(0x3a, 'colon', 260, []); // a glyph without an outline is not missing
  assert.equal(F.coverage(f, ['punct'])[0].missing, 66);
  const cps = F.missing(f, ['punct']);
  assert.equal(cps.indexOf(0x2e), -1);
  assert.equal(cps.indexOf(0x3a), -1);
  assert.equal(cps.indexOf(0x5e), -1);
  const plan = F.plan(f, ['punct']);
  assert.equal(plan.missing, 66);
  assert.equal(plan.made, 66);
  assert.ok(plan.drafts.every(function (d) { return d.cp !== 0x2e && d.cp !== 0x5e; }));
});

test('PUNCT: the dot marks follow the dot of i', function () {
  const f = plainFont();
  const p = F.draft(f, 0x2e);
  // The dot of i is 70 wide and 100 tall: the period is that dot on the
  // baseline, centred in its advance (x 115..185 moved to 77..147).
  assert.deepEqual(p.contours, [box(77, 0, 147, 100)]);
  assert.equal(p.advance, 224);
  assert.equal(p.base.cp, 0x69);
  assert.equal(p.note, 'Built from the dot of i. Check the shape.');
  // Colon: two dots, one on the baseline and one at the x-height.
  const c = F.draft(f, 0x3a);
  assert.equal(c.contours.length, 2);
  assert.equal(c.note, 'Built from the dot of i, twice. Check the shape.');
  const cb = boxOf([c.contours[0]]);
  const ct = boxOf([c.contours[1]]);
  assert.equal(cb.yMin, 0);
  assert.equal(ct.yMax, 500);
  // Comma and semicolon add a tail below the baseline.
  const comma = F.draft(f, 0x2c);
  assert.equal(comma.contours.length, 2);
  assert.ok(boxOf(comma.contours).yMin < -100);
  assert.equal(comma.base.cp, 0x69);
  assert.equal(F.draft(f, 0x3b).contours.length, 3);
  // Middot sits at the math axis; the ellipsis is three dots.
  const mid = boxOf(F.draft(f, 0xb7).contours);
  assert.ok(mid.yMin > 100 && mid.yMax < 500);
  assert.equal(F.draft(f, 0x2026).contours.length, 3);
  // No dotted i or j: a drawn round dot, still on the baseline.
  const g = F.draft(plainFont(false), 0x2e);
  assert.equal(g.contours.length, 1);
  assert.equal(g.contours[0].length, 24);
  assert.equal(g.note, 'Built from a drawn dot. Check the shape.');
  assert.equal(g.base, null);
});

test('PUNCT: the caret, the exclamation mark, the question mark and the turned marks', function () {
  const f = plainFont();
  // The character from the report: ^ U+005E.
  const caret = F.draft(f, 0x5e);
  assert.ok(caret);
  const cb = boxOf(caret.contours);
  assert.ok(cb.yMax >= 700 && cb.yMin < 500, 'the caret sits high, from cap height down');
  assert.ok(cb.xMax - cb.xMin > 300, 'the caret is wider than the stem');
  // ! is a tapered bar and a dot.
  const ex = F.draft(f, 0x21);
  assert.equal(ex.contours.length, 2);
  assert.equal(boxOf(ex.contours).yMax, 700);
  assert.equal(boxOf([ex.contours[1]]).yMin, 0);
  // ¡ is ! turned 180 degrees inside the same box.
  const inv = F.draft(f, 0xa1);
  assert.equal(inv.contours.length, 2);
  assert.equal(boxOf(inv.contours).yMin, 0);
  assert.equal(boxOf([inv.contours[1]]).yMax, 700);
  assert.equal(inv.note, 'Built from the stem of l and the dot of i. Check the shape.');
  // ? is one outline for the hook and the stem, and a dot.
  const q = F.draft(f, 0x3f);
  assert.equal(q.contours.length, 2);
  assert.equal(boxOf(q.contours).yMax >= 700, true);
  const qi = F.draft(f, 0xbf);
  assert.equal(qi.contours.length, 2);
  assert.ok(boxOf(qi.contours).yMin < 0);
});

test('PUNCT: letters carry their bar, ring or inner letter', function () {
  const f = plainFont();
  // $ is the S of this font plus the stem as a bar; the advance is S's.
  const dollar = F.draft(f, 0x24);
  assert.equal(dollar.advance, 600);
  assert.equal(dollar.base.cp, 0x53);
  assert.equal(dollar.contours.length, 2);
  assert.deepEqual(dollar.contours[0], box(60, 0, 540, 700));
  assert.equal(dollar.note, 'Built from the letter S and the stem of l for the bar. Check the shape.');
  // ¢ is c plus a bar; ¥ is Y plus two bars.
  const cent = F.draft(f, 0xa2);
  assert.equal(cent.advance, 480);
  assert.equal(cent.contours.length, 2);
  const yen = F.draft(f, 0xa5);
  assert.equal(yen.advance, 600);
  assert.equal(yen.contours.length, 3);
  // @ is the o around the a.
  const at = F.draft(f, 0x40);
  assert.equal(at.contours.length, 2);
  assert.equal(at.base.cp, 0x6f);
  assert.ok(boxOf(at.contours).yMax >= 700);
  // ° is the o scaled down.
  const deg = F.draft(f, 0xb0);
  assert.equal(deg.note, 'Built from the letter o, scaled down. Check the shape.');
  assert.ok(boxOf(deg.contours).yMax === 700);
  // A font without S, o, a, c or Y: those marks have no draft, the rest do.
  const bare = font([glyph(0x6c, 'l', 300, [box(110, 0, 190, 720)])]);
  [0x24, 0x40, 0xa2, 0xa5].forEach(function (cp) { assert.equal(F.draft(bare, cp), null); });
  const plan = F.plan(bare, ['punct']);
  assert.equal(plan.made, 65);
  assert.equal(plan.drafts.length, 65);
  // % and ° fall back to drawn rings when o is missing.
  assert.equal(F.draft(bare, 0xb0).note, 'Built from a drawn ring, the width of the stem. Check the shape.');
  assert.equal(F.draft(bare, 0x25).contours.length, 5); // two drawn rings (outer and hole each) and the slash
});

test('PUNCT: bars, brackets and quotes keep the stem width and the heights', function () {
  const f = plainFont();
  // Hyphen, en dash, em dash: one bar, thicker by the stem, wider by the rule.
  const hy = boxOf(F.draft(f, 0x2d).contours);
  const en = boxOf(F.draft(f, 0x2013).contours);
  const em = boxOf(F.draft(f, 0x2014).contours);
  assert.equal(hy.yMax - hy.yMin, 64); // the stem 80 * 0.8
  assert.equal(en.yMax, hy.yMax);
  assert.ok(Math.abs((en.xMax - en.xMin) - 500) <= 1);
  assert.equal(F.draft(f, 0x2014).advance, 1000);
  assert.ok(em.xMax - em.xMin >= 900);
  // Underscore sits under the baseline; the macron above the cap height.
  assert.ok(boxOf(F.draft(f, 0x5f).contours).yMax < 0);
  assert.ok(boxOf(F.draft(f, 0xaf).contours).yMin >= 650);
  // Brackets reach the cap height and the descender; braces are one outline.
  const br = boxOf(F.draft(f, 0x5b).contours);
  assert.ok(br.yMax >= 700 && br.yMin < 0);
  assert.equal(F.draft(f, 0x7b).contours.length, 1);
  // Parentheses: one outline, bulging left for ( and right for ).
  const lp = boxOf(F.draft(f, 0x28).contours);
  const rp = boxOf(F.draft(f, 0x29).contours);
  assert.ok((lp.xMin + lp.xMax) < (rp.xMin + rp.xMax));
  // Quotes: ’ at the cap height, ‘ is its turn, “ ” are two each.
  const rs = boxOf(F.draft(f, 0x2019).contours);
  assert.ok(rs.yMin >= 500);
  assert.ok(boxOf(F.draft(f, 0x2018).contours).xMin > rs.xMin);
  assert.equal(F.draft(f, 0x201c).contours.length, 2);
  assert.equal(F.draft(f, 0x201d).contours.length, 2);
  assert.equal(F.draft(f, 0x201d).contours[0].length, 4);
});

test('PUNCT: make or redo one character builds a mark, or copies a template', function () {
  const f = plainFont();
  // Auto (no template): the punctuation rule, with the direction applied.
  const dot = F.custom(f, { cp: 0x2e });
  assert.equal(dot.method, 'punct');
  assert.equal(dot.base.cp, 0x69);
  assert.equal(dot.note, 'Built from the dot of i. Check the shape.');
  const colon = F.custom(f, { cp: 0x3a, direction: 'rot180' });
  assert.equal(colon.note, 'Built from the dot of i, twice turned 180°. Check the shape.');
  const q = F.draft(f, 0x3f);
  const turned = F.custom(f, { cp: 0x3f, direction: 'rot180' });
  assert.equal(turned.note, 'Built from the stem of l and the dot of i turned 180°. Check the shape.');
  const qb = boxOf(q.contours);
  const tb = boxOf(turned.contours);
  assert.ok(Math.abs((qb.yMin + qb.yMax) - (tb.yMin + tb.yMax)) <= 1);
  // A template letter still copies: redo ^ from the shape of the letter A.
  f.glyphs.A = glyph(0x41, 'A', 640, [box(40, 0, 600, 700)]);
  const copy = F.custom(f, { cp: 0x5e, template: 0x41 });
  assert.equal(copy.method, 'custom');
  assert.equal(copy.advance, 640);
  assert.deepEqual(copy.contours, [box(40, 0, 600, 700)]);
  // A letter with no base letter and no rule still gives null.
  assert.equal(F.custom(f, { cp: 0x3b1 }), null);
  // A mark the font cannot build gives null too, and names what it needs.
  const bare = font([glyph(0x6c, 'l', 300, [box(110, 0, 190, 720)])]);
  assert.equal(F.custom(bare, { cp: 0x24 }), null);
  // Mark size scales the drawn shapes.
  const big = F.draft(f, 0x2e, { scalePct: 200 });
  const small = F.draft(f, 0x2e, { scalePct: 50 });
  assert.equal(boxOf(big.contours).yMax, 200);
  assert.equal(boxOf(small.contours).yMax, 50);
});
