const test = require('node:test');
const assert = require('node:assert/strict');
const Brush = require('../js/brush.js');
const Stroke = require('../js/stroke.js');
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

/* Width of a ribbon at a horizontal line y: the largest and smallest x of
 * the edges near that height (only for a vertical stroke). */
function widthAtY(ribbon, y, tol) {
  const xs = ribbon.points.filter(function (p) { return Math.abs(p.y - y) <= tol; }).map(function (p) { return p.x; });
  return xs.length ? Math.max.apply(null, xs) - Math.min.apply(null, xs) : 0;
}

function vertical(y0, y1) {
  return { closed: false, points: [{ x: 0, y: y0 }, { x: 0, y: y1 }] };
}

test('cleanOptions fills the defaults and clamps bad values', () => {
  assert.deepEqual(Brush.DEFAULTS, { nib: 30, width: 70, thin: 0.2 });
  assert.deepEqual(Brush.cleanOptions(), { nib: 30, width: 70, thin: 0.2 });
  assert.deepEqual(Brush.cleanOptions({ nib: 400, width: -5, thin: 9 }), { nib: 180, width: 10, thin: 0.8 });
  assert.deepEqual(Brush.cleanOptions({ nib: 'x', width: 'y', thin: 'z' }), { nib: 30, width: 70, thin: 0.2 });
});

test('a downstroke is wide and an upstroke is thin; along the nib it is thinnest', () => {
  const opt = { nib: 30, width: 100, thin: 0.2 };
  const down = Brush.ribbon([vertical(1000, 0)], opt);
  const up = Brush.ribbon([vertical(0, 1000)], opt);
  assert.equal(down.length, 1);
  assert.equal(up.length, 1);
  // Vertical downstroke: nib across the path 0.866, pressure 1 -> 0.2 + 0.8 * 0.866 = 0.893.
  const wDown = widthAtY(down[0], 500, 12);
  assert.ok(wDown > 84 && wDown < 94, 'downstroke width ' + wDown);
  // Vertical upstroke: pressure 0 -> 0.2 + 0.8 * 0.866 * 0.35 = 0.4425.
  const wUp = widthAtY(up[0], 500, 12);
  assert.ok(wUp > 40 && wUp < 48, 'upstroke width ' + wUp);
  assert.ok(wDown > wUp * 1.8);
  // A path along the nib edge (30 degrees) is the thinnest: 0.2 * width = 20.
  const diag = { closed: false, points: [{ x: 0, y: 0 }, { x: 692.8, y: 400 }] };
  const along = Brush.ribbon([diag], opt);
  const mid = along[0].points.filter(function (p) { return Math.abs(p.x - 346.4) < 14 && Math.abs(p.y - 200) < 10; });
  assert.ok(mid.length >= 2);
  const span = Math.max.apply(null, mid.map(function (p) { return p.x; })) - Math.min.apply(null, mid.map(function (p) { return p.x; }));
  assert.ok(span > 18 && span < 30, 'along the nib ' + span);
});

test('open strokes taper at both ends and close into one filled ribbon', () => {
  const up = Brush.ribbon([vertical(0, 1000)], { nib: 30, width: 100, thin: 0.2 })[0];
  assert.equal(up.closed, true);
  assert.equal(up.fill, true);
  assert.ok(up.points.length > 100 && up.points.length <= 722);
  for (const p of up.points) {
    assert.equal(Number.isInteger(p.x), true);
    assert.equal(Number.isInteger(p.y), true);
  }
  const first = up.points[0];
  const last = up.points[up.points.length - 1];
  assert.notDeepEqual(first, last);
  // The first and last points are the two edges at the start of the path.
  const tipWidth = Math.abs(first.x - last.x);
  const mid = widthAtY(up, 500, 6);
  assert.ok(tipWidth < 8, 'tip width ' + tipWidth);
  assert.ok(tipWidth < mid * 0.25);
  assert.ok(Math.abs(area(up.points)) > 20000);
});

test('a closed stroke becomes two loops with opposite winding (outer edge and hole)', () => {
  const loop = { closed: true, points: [] };
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    loop.points.push({ x: 500 + Math.cos(a) * 400, y: 700 + Math.sin(a) * 400 });
  }
  const out = Brush.ribbon([loop], { nib: 30, width: 80, thin: 0.2 });
  assert.equal(out.length, 2);
  assert.equal(out[0].closed, true);
  assert.equal(out[0].fill, true);
  assert.equal(out[1].closed, true);
  assert.equal(out[1].fill, true);
  const a0 = area(out[0].points);
  const a1 = area(out[1].points);
  assert.ok(a0 * a1 < 0, 'winding must be opposite: ' + a0 + ' / ' + a1);
  const big = Math.max(Math.abs(a0), Math.abs(a1));
  const small = Math.min(Math.abs(a0), Math.abs(a1));
  assert.ok(small < big * 0.85, 'the hole is smaller than the outer edge');
  assert.ok(big > Math.PI * 400 * 400 && big < Math.PI * 470 * 470);
  for (const p of out[0].points.concat(out[1].points)) {
    assert.ok(Math.hypot(p.x - 500, p.y - 700) < 440);
  }
});

test('a dot becomes one round dab', () => {
  const out = Brush.ribbon([{ closed: false, points: [{ x: 300, y: 400 }] }], { nib: 30, width: 100, thin: 0.2 });
  assert.equal(out.length, 1);
  assert.equal(out[0].closed, true);
  assert.equal(out[0].fill, true);
  assert.equal(out[0].points.length, 14);
  let cx = 0;
  let cy = 0;
  for (const p of out[0].points) {
    cx += p.x;
    cy += p.y;
    assert.ok(Math.abs(Math.hypot(p.x - 300, p.y - 400) - 36) < 1.5);
  }
  assert.ok(Math.abs(cx / 14 - 300) < 1.5);
  assert.ok(Math.abs(cy / 14 - 400) < 1.5);
});

test('the brush handles the Hack letters and bad input', () => {
  assert.deepEqual(Brush.ribbon([]), []);
  assert.deepEqual(Brush.ribbon(null), []);
  assert.deepEqual(Brush.ribbon([{ points: [] }, null, { closed: true, points: [{ x: 1, y: 1 }] }]), []);
  const sfnt = Sfnt.parse(Builtin.loadSync('hack-regular'));
  const want = { A: 3, e: 1, '3': 1, O: 2, '8': 2, a: 2 };
  for (const ch of Object.keys(want)) {
    const contours = sfnt.contours(sfnt.gidForCp(ch.codePointAt(0)));
    const follow = Stroke.skeleton(contours, { char: ch, line: 'follow' });
    const out = Brush.ribbon(follow, Brush.DEFAULTS);
    assert.equal(out.length, want[ch], ch);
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
  // A straight stem with the same brush: thick down, thin up.
  const stem = Stroke.skeleton([[{ x: 200, y: 1000, on: true }, { x: 300, y: 1000, on: true }, { x: 300, y: 0, on: true }, { x: 200, y: 0, on: true }]], { char: 'I' });
  assert.equal(stem.length, 1);
  const one = Brush.ribbon(stem, Brush.DEFAULTS);
  assert.equal(one.length, 1);
  assert.equal(one[0].closed, true);
  assert.equal(one[0].fill, true);
});
