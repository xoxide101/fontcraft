const test = require('node:test');
const assert = require('node:assert/strict');
const Card = require('../js/card.js');
const Model = require('../js/model.js');
const Sfnt = require('../js/sfnt.js');
const Builtin = require('../js/builtin.js');

function area(loop) {
  let s = 0;
  for (let i = 0; i < loop.length; i++) {
    const p = loop[i];
    const q = loop[(i + 1) % loop.length];
    s += p.x * q.y - q.x * p.y;
  }
  return s / 2;
}

function bounds(loop) {
  const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (const p of loop) {
    if (p.x < b.x0) b.x0 = p.x;
    if (p.x > b.x1) b.x1 = p.x;
    if (p.y < b.y0) b.y0 = p.y;
    if (p.y > b.y1) b.y1 = p.y;
  }
  return b;
}

function inside(p, r) {
  return p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1;
}

const BOX = { x0: 0, y0: 0, x1: 400, y1: 700 };

test('cleanOptions fills the defaults and clamps bad values', () => {
  assert.deepEqual(Card.DEFAULTS, { pad: 80, radius: 60, border: 24, pattern: 'stripes' });
  assert.deepEqual(Card.PATTERNS, ['none', 'stripes', 'dots', 'checks']);
  assert.deepEqual(Card.cleanOptions(), { pad: 80, radius: 60, border: 24, pattern: 'stripes' });
  assert.deepEqual(Card.cleanOptions({ pad: 999, radius: -20, border: 500, pattern: 'stars' }),
    { pad: 300, radius: 0, border: 80, pattern: 'stripes' });
  assert.deepEqual(Card.cleanOptions({ pad: 'x', radius: 'x', border: 'y', pattern: 3 }),
    { pad: 80, radius: 60, border: 24, pattern: 'stripes' });
  assert.deepEqual(Card.cleanOptions({ pad: 12.6, radius: 5.4, border: 7.5, pattern: 'dots' }),
    { pad: 13, radius: 5, border: 8, pattern: 'dots' });
  assert.equal(Card.cleanOptions({ pattern: 'none' }).pattern, 'none');
  assert.equal(Card.cleanOptions(null).pattern, 'stripes');
});

test('the frame is a ring around the padded outlines', () => {
  const out = Card.card(BOX, { pattern: 'none' });
  assert.equal(out.length, 1);
  const ring = out[0];
  assert.equal(ring.closed, true);
  assert.equal(ring.fill, true);
  // outer = box + pad 80 + border 24; inner = box + pad 80 (rounded, 24 smaller radius).
  const b = bounds(ring.points);
  assert.deepEqual(b, { x0: -104, x1: 504, y0: -104, y1: 804 });
  for (const p of ring.points) {
    assert.equal(Number.isInteger(p.x), true);
    assert.equal(Number.isInteger(p.y), true);
  }
  // 4 rounded corners, 6 points each, outer and hole: 40 points or fewer.
  assert.ok(ring.points.length > 30 && ring.points.length <= 48, 'points ' + ring.points.length);
  // The hole takes area away: the ring covers less than the outer rectangle.
  const outerArea = (504 + 104) * (804 + 104);
  const a = Math.abs(area(ring.points));
  assert.ok(a > 0.05 * outerArea && a < 0.2 * outerArea, 'ring area ' + a + ' of ' + outerArea);
  // A square corner gives four points per loop.
  const square = Card.card(BOX, { pattern: 'none', radius: 0 });
  assert.equal(square[0].points.length, 8);
  assert.deepEqual(bounds(square[0].points), b);
});

test('border 0 and pattern none make a card with no shape', () => {
  assert.deepEqual(Card.card(BOX, { border: 0, pattern: 'none' }), []);
  assert.deepEqual(Card.card(BOX, { border: 0, pattern: 'stripes' }).length > 0, true);
  // Without a frame the pattern sits in the padded rectangle itself, cut to
  // the rounded corners: the bars span the full width in the straight part.
  const bars = Card.card(BOX, { border: 0, pattern: 'stripes' });
  const xs = bars.reduce(function (acc, one) {
    const b = bounds(one.points);
    return { x0: Math.min(acc.x0, b.x0), x1: Math.max(acc.x1, b.x1), y0: Math.min(acc.y0, b.y0), y1: Math.max(acc.y1, b.y1) };
  }, { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  assert.deepEqual(xs, { x0: -80, x1: 480, y0: -80, y1: 760 });
  const firstBand = bounds(bars[0].points);
  assert.equal(firstBand.y0, -80);
  assert.ok(firstBand.x0 > -80, 'the first band is cut by the corner: ' + firstBand.x0);
  // One layer smaller: no frame, no pattern, no paths.
  assert.deepEqual(Card.card(null), []);
  assert.deepEqual(Card.card({}), []);
  assert.deepEqual(Card.card({ x0: 0, y0: 0, x1: 0, y1: 500 }), []);
  assert.deepEqual(Card.card('box'), []);
});

test('stripes, dots and checks stay inside the frame', () => {
  const inner = { x0: -80, y0: -80, x1: 480, y1: 780 };
  const sets = { stripes: 6, dots: 20, checks: 10 };
  for (const pattern of Object.keys(sets)) {
    const out = Card.card(BOX, { pattern: pattern });
    assert.equal(out[0].closed, true);
    const shapes = out.slice(1);
    assert.ok(shapes.length >= sets[pattern], pattern + ' shapes ' + shapes.length);
    assert.ok(out.length <= 128, pattern + ' paths ' + out.length);
    for (const one of shapes) {
      assert.equal(one.closed, true);
      assert.equal(one.fill, true);
      assert.ok(one.points.length >= 3 && one.points.length <= 24, pattern + ' points ' + one.points.length);
      for (const p of one.points) {
        assert.equal(inside(p, inner), true, pattern + ' ' + p.x + ',' + p.y);
        assert.equal(Number.isInteger(p.x) && Number.isInteger(p.y), true);
      }
      assert.ok(Math.abs(area(one.points)) > 2);
    }
  }
  // Stripes are bars across the card, one bar in two of a cell; dots are round.
  const stripes = Card.card(BOX, { pattern: 'stripes' }).slice(1);
  for (const one of stripes) {
    const b = bounds(one.points);
    assert.ok(b.x1 - b.x0 > 400, 'bar width ' + (b.x1 - b.x0));
    assert.ok(b.y1 - b.y0 < 60, 'bar height ' + (b.y1 - b.y0));
  }
  const dots = Card.card(BOX, { pattern: 'dots' }).slice(1);
  for (const one of dots) {
    const b = bounds(one.points);
    assert.ok(Math.abs((b.x1 - b.x0) - (b.y1 - b.y0)) <= 2, 'dot round');
  }
  const checks = Card.card(BOX, { pattern: 'checks' }).slice(1);
  for (const one of checks) {
    const b = bounds(one.points);
    assert.equal(one.points.length, 4);
    assert.ok(Math.abs((b.x1 - b.x0) - (b.y1 - b.y0)) <= 12, 'square check');
  }
  // A row card on the longest side keeps under the stroke limit.
  const wide = Card.card({ x0: 0, y0: 0, x1: 2000, y1: 200 }, { pattern: 'dots' });
  assert.ok(wide.length <= 128, 'wide dots ' + wide.length);
  const tall = Card.card({ x0: 0, y0: 0, x1: 200, y1: 2000 }, { pattern: 'dots' });
  assert.ok(tall.length <= 128, 'tall dots ' + tall.length);
});

test('rounded corners cut the corners of the frame', () => {
  const sharp = Card.card(BOX, { pattern: 'none', radius: 0 })[0].points;
  const round = Card.card(BOX, { pattern: 'none', radius: 120 })[0].points;
  assert.equal(sharp.length, 8);
  assert.ok(round.length > 30, 'round points ' + round.length);
  // The sharp corners (-104, -104) and so on are gone; the top of the frame stays.
  assert.equal(sharp.some(function (p) { return p.x === -104 && p.y === -104; }), true);
  assert.equal(round.some(function (p) { return p.x === -104 && p.y === -104; }), false);
  assert.deepEqual(bounds(round), bounds(sharp));
  // A radius past half of the card is cut to half.
  const pill = Card.card(BOX, { pattern: 'none', radius: 240 });
  assert.deepEqual(bounds(pill[0].points), bounds(sharp));
  const thin = Card.card({ x0: 0, y0: 0, x1: 40, y1: 20 }, { pattern: 'none', radius: 240 });
  assert.deepEqual(bounds(thin[0].points), { x0: -104, x1: 144, y0: -104, y1: 124 });
});

test('the card handles the Hack letters and bad input', () => {
  const sfnt = Sfnt.parse(Builtin.loadSync('hack-regular'));
  const sets = [
    Card.DEFAULTS,
    { pattern: 'dots', pad: 20, radius: 0, border: 40 },
    { pattern: 'checks', pad: 300, radius: 240, border: 0 },
    { pattern: 'none', border: 80 }
  ];
  for (const ch of ['A', 'e', '3', 'O', '8', 'a']) {
    const contours = sfnt.contours(sfnt.gidForCp(ch.codePointAt(0)));
    let font = Model.createFont();
    Model.glyphFor(font, ch.codePointAt(0)).contours = contours;
    const g = Model.glyphBounds(Model.glyphFor(font, ch.codePointAt(0)));
    const box = { x0: g.xMin, y0: g.yMin, x1: g.xMax, y1: g.yMax };
    for (const set of sets) {
      const out = Card.card(box, set);
      const spec = Card.cleanOptions(set);
      if (spec.border === 0 && spec.pattern === 'none') {
        assert.deepEqual(out, [], ch + ' ' + JSON.stringify(set));
        continue;
      }
      assert.ok(out.length >= 1 && out.length <= 128, ch + ' ' + JSON.stringify(set) + ' paths ' + out.length);
      // The frame covers the letter with the pad and the border outside it.
      if (spec.border > 0) {
        const b = bounds(out[0].points);
        assert.equal(b.x0, g.xMin - spec.pad - spec.border, ch + ' x0');
        assert.equal(b.x1, g.xMax + spec.pad + spec.border, ch + ' x1');
        assert.equal(b.y0, g.yMin - spec.pad - spec.border, ch + ' y0');
        assert.equal(b.y1, g.yMax + spec.pad + spec.border, ch + ' y1');
      }
      for (const one of out) {
        assert.equal(one.closed, true);
        assert.equal(one.fill, true);
        assert.ok(one.points.length >= 3 && one.points.length <= 2048, ch + ' points ' + one.points.length);
        for (const p of one.points) {
          assert.equal(Number.isInteger(p.x), true);
          assert.equal(Number.isInteger(p.y), true);
          assert.ok(Math.abs(p.x) <= 16384 && Math.abs(p.y) <= 16384);
        }
      }
    }
  }
  // A card with no outlines is still a card of the frame around the box.
  assert.equal(Card.card({ x0: 100, y0: 200, x1: 700, y1: 900 }, { pattern: 'none' }).length, 1);
});
