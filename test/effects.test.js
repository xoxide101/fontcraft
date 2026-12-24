const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Effects = require('../js/effects.js');
const Sfnt = require('../js/sfnt.js');
const Builtin = require('../js/builtin.js');

const ROOT = path.join(__dirname, '..');

function rect(x0, y0, x1, y1) {
  return [
    { x: x0, y: y0, on: true }, { x: x1, y: y0, on: true },
    { x: x1, y: y1, on: true }, { x: x0, y: y1, on: true }
  ];
}

function allNodes(contours) {
  return contours.reduce(function (list, c) { return list.concat(c); }, []);
}

function bounds(contours) {
  const ns = allNodes(contours);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const n of ns) {
    if (n.x < x0) x0 = n.x;
    if (n.x > x1) x1 = n.x;
    if (n.y < y0) y0 = n.y;
    if (n.y > y1) y1 = n.y;
  }
  return { x0: x0, y0: y0, x1: x1, y1: y1, w: x1 - x0, h: y1 - y0 };
}

function assertWholeUnits(contours) {
  for (const n of allNodes(contours)) {
    assert.equal(Number.isInteger(n.x), true, 'x ' + n.x);
    assert.equal(Number.isInteger(n.y), true, 'y ' + n.y);
    assert.equal(typeof n.on, 'boolean');
  }
}

test('every effect fills its defaults and clamps its values', () => {
  assert.deepEqual(Effects.EFFECTS.map(function (e) { return e.id; }), ['pucker', 'roughen', 'tweak', 'twist', 'zigzag', 'warp']);
  assert.equal(Effects.WARP_STYLES.length, 15);
  assert.equal(Effects.WARP_STYLES[0][0], 'arc');
  assert.equal(Effects.WARP_STYLES[14][0], 'twist');
  assert.deepEqual(Effects.defaults('pucker'), { amount: 40 });
  assert.deepEqual(Effects.defaults('twist'), { angle: 45 });
  assert.deepEqual(Effects.defaults('zigzag'), { size: 30, ridges: 4, points: 'corner' });
  assert.deepEqual(Effects.defaults('roughen'), { size: 20, detail: 20, points: 'corner' });
  assert.deepEqual(Effects.defaults('tweak'), { moveH: 40, moveV: 40 });
  assert.deepEqual(Effects.defaults('warp'), { style: 'arc', bend: 50, horizontal: 0, vertical: 0, orientation: 'horizontal' });
  assert.equal(Effects.cleanOptions('pucker', { amount: 999 }).amount, 200);
  assert.equal(Effects.cleanOptions('pucker', { amount: -999 }).amount, -200);
  assert.equal(Effects.cleanOptions('pucker', { amount: 'x' }).amount, 40);
  assert.equal(Effects.cleanOptions('twist', { angle: 900 }).angle, 360);
  assert.equal(Effects.cleanOptions('zigzag', { size: 999, ridges: 0, points: 'wavy' }).size, 200);
  assert.equal(Effects.cleanOptions('zigzag', { ridges: 0 }).ridges, 1);
  assert.equal(Effects.cleanOptions('zigzag', { points: 'wavy' }).points, 'corner');
  assert.equal(Effects.cleanOptions('roughen', { detail: 0 }).detail, 1);
  assert.equal(Effects.cleanOptions('warp', { style: 'nope' }).style, 'arc');
  assert.equal(Effects.cleanOptions('warp', { style: 'wave', bend: 150 }).bend, 100);
  assert.equal(Effects.cleanOptions('warp', { orientation: 'sideways' }).orientation, 'horizontal');
  assert.equal(Effects.cleanOptions('tweak', { moveH: -999 }).moveH, -300);
  assert.deepEqual(Effects.cleanOptions('unknown', { a: 1 }), {});
  assert.deepEqual(Effects.apply([rect(0, 0, 10, 10)], 'unknown', {}), [rect(0, 0, 10, 10)]);
  assert.deepEqual(Effects.apply(null, 'pucker', { amount: 50 }), []);
});

test('pucker pulls anchors in and control points out; bloat the other way', () => {
  const square = [rect(0, 0, 400, 1000)];
  const same = Effects.puckerBloat(square, { amount: 0 });
  assert.deepEqual(same, square);
  assert.notEqual(same, square);
  assert.notEqual(same[0], square[0]);

  const bloat = Effects.puckerBloat(square, { amount: 100 })[0];
  assertWholeUnits([bloat]);
  assert.equal(bloat.length, 8, 'four corners and four side controls');
  assert.deepEqual(bloat[0], { x: 100, y: 250, on: true });
  assert.deepEqual(bloat[1], { x: 200, y: -250, on: false });
  assert.deepEqual(bloat[4], { x: 300, y: 750, on: true });

  const pucker = Effects.puckerBloat(square, { amount: -100 })[0];
  assertWholeUnits([pucker]);
  assert.deepEqual(pucker[0], { x: -100, y: -250, on: true });
  // Control points move half way to the centre, the other way.
  assert.deepEqual(pucker[1], { x: 200, y: 250, on: false });
  assert.deepEqual(pucker[3], { x: 300, y: 500, on: false });
  assert.deepEqual(pucker[5], { x: 200, y: 750, on: false });
  assert.deepEqual(pucker[7], { x: 100, y: 500, on: false });

  // The square is not changed and a curve keeps its own control points.
  assert.deepEqual(square, [rect(0, 0, 400, 1000)]);
  const curve = [[{ x: 0, y: 0, on: true }, { x: 100, y: -100, on: false }, { x: 400, y: 0, on: true }, { x: 500, y: 100, on: false }, { x: 400, y: 400, on: true }, { x: 300, y: 500, on: false }, { x: 0, y: 400, on: true }, { x: -100, y: 300, on: false }]];
  const bent = Effects.puckerBloat(curve, { amount: 60 })[0];
  assert.equal(bent.length, curve[0].length, 'curved sides get no extra control point');
  assertWholeUnits([bent]);
});

test('twist turns the middle more than the outer edge', () => {
  const outer = rect(0, 0, 400, 400);
  const inner = rect(150, 190, 250, 210);
  const source = [outer, inner];
  const before = JSON.stringify(source);
  const same = Effects.twist(source, { angle: 0 });
  assert.deepEqual(same, source);
  assert.equal(JSON.stringify(source), before, 'input is not changed');

  const out = Effects.twist(source, { angle: 90 });
  assert.equal(out.length, 2);
  assertWholeUnits(out);
  // The corners of the outer square sit on the outer circle: they stay put.
  const anchors = out[0].filter(function (n) { return n.on; });
  for (const c of [[0, 0], [400, 0], [400, 400], [0, 400]]) {
    assert.ok(anchors.some(function (n) { return Math.hypot(n.x - c[0], n.y - c[1]) <= 2; }), 'corner ' + c);
  }
  // The wide inner bar turns into a tall one around the centre (200, 200).
  const ib = bounds([out[1]]);
  assert.ok(ib.h > ib.w * 1.8, 'inner turned: ' + JSON.stringify(ib));
  assert.ok(ib.x0 >= 160 && ib.x1 <= 240, 'inner x ' + ib.x0 + '..' + ib.x1);
  assert.ok(ib.y0 <= 152 && ib.y1 >= 248, 'inner y ' + ib.y0 + '..' + ib.y1);
  // The outer edge bends out into a spiral between the fixed corners.
  const ob = bounds([out[0]]);
  assert.ok(ob.x0 < -10 || ob.x1 > 410, 'outer bends ' + JSON.stringify(ob));
});

test('zig zag adds evenly spaced ridges along each segment', () => {
  const square = [rect(0, 0, 400, 400)];
  const corner = Effects.zigZag(square, { size: 30, ridges: 4, points: 'corner' });
  const ring = corner[0];
  assert.equal(ring.length, 20, '4 sides x (4 ridges + the corner)');
  assertWholeUnits(corner);
  assert.ok(ring.every(function (n) { return n.on; }), 'corner points are on-curve');
  const b = bounds(corner);
  assert.ok(b.x0 <= -29 && b.x0 >= -31, 'left ridges ' + b.x0);
  assert.ok(b.x1 >= 429 && b.x1 <= 431, 'right ridges ' + b.x1);
  assert.equal(Effects.zigZag(square, { size: 30, ridges: 1, points: 'corner' })[0].length, 8);

  const smooth = Effects.zigZag(square, { size: 30, ridges: 4, points: 'smooth' });
  assertWholeUnits(smooth);
  assert.ok(smooth[0].some(function (n) { return !n.on; }), 'smooth peaks have control points');
  assert.ok(smooth[0].length > 20);
  assert.ok(Math.abs(bounds(smooth).x0 - b.x0) <= 4, 'same ridges, smooth joins');

  // Along a single segment the ridges are spaced by length, not bunched.
  const line = [[{ x: 0, y: 0, on: true }, { x: 400, y: 0, on: true }, { x: 400, y: 400, on: true }, { x: 0, y: 400, on: true }]];
  const one = Effects.zigZag(line, { size: 20, ridges: 3, points: 'corner' })[0];
  const top = one.filter(function (n) { return n.x > 50 && n.x < 350 && Math.abs(n.y) <= 25; })
    .map(function (n) { return [n.x, n.y]; })
    .sort(function (a, c) { return a[0] - c[0]; });
  assert.deepEqual(top, [[100, -20], [200, 20], [300, -20]], 'even ridges, in and out');
  assert.deepEqual(Effects.zigZag(square, { size: 0, ridges: 4 }), square);
});

test('roughen jitters the outline the same way every time', () => {
  const square = [rect(0, 0, 400, 400)];
  const a = Effects.roughen(square, { size: 20, detail: 20, points: 'corner' });
  const b = Effects.roughen(square, { size: 20, detail: 20, points: 'corner' });
  assert.deepEqual(a, b, 'deterministic');
  assertWholeUnits(a);
  assert.notDeepEqual(a, square);
  const bb = bounds(a);
  assert.ok(bb.x0 >= -20 && bb.x1 <= 420 && bb.y0 >= -20 && bb.y1 <= 420, 'within the size ' + JSON.stringify(bb));
  assert.ok(bb.x0 < 0 || bb.x1 > 400 || bb.y0 < 0 || bb.y1 > 400, 'the outline moves');
  assert.ok(a[0].length >= 20 && a[0].length <= 240);
  for (const n of a[0]) {
    // Each corner mode point is near the old square: at most 20 + rounding out.
    const d = Math.min(Math.abs(n.x), Math.abs(n.x - 400), Math.abs(n.y), Math.abs(n.y - 400));
    assert.ok(d <= 21, 'near the square: ' + n.x + ',' + n.y);
  }
  const smooth = Effects.roughen(square, { size: 20, detail: 20, points: 'smooth' });
  assertWholeUnits(smooth);
  assert.ok(smooth[0].some(function (n) { return !n.on; }), 'smooth points are curves');
  const fine = Effects.roughen(square, { size: 20, detail: 80, points: 'corner' });
  assert.ok(fine[0].length > a[0].length, 'more detail gives more points');
  assert.deepEqual(Effects.roughen(square, { size: 0, detail: 20 }), square);
  const big = Effects.roughen(square, { size: 120, detail: 20, points: 'corner' });
  const bigB = bounds(big);
  assert.ok(bigB.x0 < -40 || bigB.x1 > 440, 'a bigger size moves the outline more');
});

test('tweak moves the points apart in H and V', () => {
  const square = [rect(0, 0, 400, 400)];
  const a = Effects.tweak(square, { moveH: 40, moveV: 40 });
  const b = Effects.tweak(square, { moveH: 40, moveV: 40 });
  assert.deepEqual(a, b, 'deterministic');
  assertWholeUnits(a);
  assert.notDeepEqual(a, square);
  const bb = bounds(a);
  assert.ok(bb.x0 >= -42 && bb.x1 <= 442 && bb.y0 >= -42 && bb.y1 <= 442, 'bounded by the move ' + JSON.stringify(bb));
  assert.ok(bb.x0 < 0 || bb.x1 > 400, 'H moves the outline');
  assert.ok(bb.y0 < 0 || bb.y1 > 400, 'V moves the outline');
  const hOnly = bounds(Effects.tweak(square, { moveH: 60, moveV: 0 }));
  assert.ok(hOnly.x0 >= -60 && hOnly.x1 <= 460);
  assert.ok(hOnly.y0 >= -10 && hOnly.y1 <= 410, 'no V move keeps the height: ' + JSON.stringify(hOnly));
  assert.deepEqual(Effects.tweak(square, { moveH: 0, moveV: 0 }), square);
  const clamped = Effects.tweak(square, { moveH: 9999, moveV: 0 });
  assert.ok(bounds(clamped).x1 <= 1020, 'clamped to 300 units');
});

test('warp bends the sides of a shape with the 15 GeoCraft styles', () => {
  // No bend and no distortion leaves the outlines as they are.
  const wide = [rect(0, 500, 400, 700)];
  assert.deepEqual(Effects.warp(wide, { style: 'arc', bend: 0 }), wide);
  assert.deepEqual(Effects.warp(wide, { style: 'wave', bend: 0, horizontal: 0, vertical: 0 }), wide);
  assert.deepEqual(Effects.warpPoint('arc', 0, 0, 0, 0.5, 0.3, -0.4), [0.3, -0.4]);

  // Arch lifts the middle of the top edge from 700 to 750 units.
  const arch = Effects.warp(wide, { style: 'arch', bend: 50 });
  assertWholeUnits(arch);
  const topMid = arch[0].filter(function (n) { return Math.abs(n.x - 200) <= 12; });
  assert.ok(topMid.some(function (n) { return n.y >= 747; }), 'top centre lifted: ' + JSON.stringify(topMid));
  assert.equal(bounds(arch).y0, 500, 'the bottom corners stay');

  // Horizontal and vertical distortion narrow one side or one end.
  const hd = bounds(Effects.warp(wide, { style: 'arch', bend: 0, horizontal: 50 }));
  assert.ok(Math.abs(hd.h - 200) > 10, 'horizontal distortion changes the height: ' + JSON.stringify(hd));
  const vd = bounds(Effects.warp(wide, { style: 'arch', bend: 0, vertical: 50 }));
  assert.ok(vd.x0 < 0 && vd.x1 > 400, 'vertical distortion slants the sides: ' + JSON.stringify(vd));

  // Vertical orientation bends the other way round.
  const vert = Effects.warp(wide, { style: 'arc', bend: 50, orientation: 'vertical' });
  assertWholeUnits(vert);
  assert.notDeepEqual(vert, Effects.warp(wide, { style: 'arc', bend: 50 }));

  // Each of the 15 styles changes a shape that has an inside as well as an edge.
  const two = [rect(0, 0, 400, 400), rect(150, 150, 250, 250)];
  for (const s of Effects.WARP_STYLES) {
    const out = Effects.warp(two, { style: s[0], bend: 60 });
    assert.notDeepEqual(out, two, s[0] + ' changes the shape');
    assertWholeUnits(out);
    const bb = bounds(out);
    assert.ok(bb.w > 40 && bb.h > 40 && bb.w < 2000 && bb.h < 2000, s[0] + ' bounds ' + JSON.stringify(bb));
  }
  // Fisheye pushes the inside out while the outer corners stay.
  const fish = Effects.warp(two, { style: 'fisheye', bend: 60 });
  const innerBefore = rect(150, 150, 250, 250);
  const innerAfter = fish[1];
  assert.ok(bounds([innerBefore]).w < bounds([innerAfter]).w, 'fisheye widens the inside: ' + JSON.stringify(bounds([innerAfter])));
});

test('the Hack letters take every effect inside the model limits', () => {
  const sfnt = Sfnt.parse(Builtin.loadSync('hack-regular'));
  const chars = ['A', 'e', '3', 'O', '8', 'a'];
  const sets = [
    ['pucker', { amount: 60 }], ['pucker', { amount: -80 }],
    ['twist', { angle: 90 }],
    ['zigzag', { size: 30, ridges: 4, points: 'corner' }], ['zigzag', { size: 20, ridges: 6, points: 'smooth' }],
    ['roughen', { size: 20, detail: 20, points: 'corner' }], ['roughen', { size: 20, detail: 20, points: 'smooth' }],
    ['tweak', { moveH: 40, moveV: 40 }]
  ];
  for (const s of Effects.WARP_STYLES) sets.push(['warp', { style: s[0], bend: 40, horizontal: 10, vertical: -10 }]);
  for (const ch of chars) {
    const src = sfnt.contours(sfnt.gidForCp(ch.codePointAt(0)));
    const before = JSON.stringify(src);
    for (const set of sets) {
      const out = Effects.apply(src, set[0], set[1]);
      assert.equal(out.length, src.length, ch + ' ' + set[0] + ' outlines');
      assert.ok(out.length > 0);
      assertWholeUnits(out);
      for (const c of out) {
        assert.ok(c.length > 0 && c.length <= 2048, ch + ' ' + set[0] + ' nodes ' + c.length);
      }
      for (const n of allNodes(out)) {
        assert.ok(Math.abs(n.x) <= 16384 && Math.abs(n.y) <= 16384, ch + ' ' + set[0] + ' range');
      }
    }
    assert.equal(JSON.stringify(src), before, ch + ' source is not changed');
  }
});

test('index.html has the Effects dialog and loads effects.js before app.js', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const id of ['effects-dialog', 'fx-kind', 'fx-target', 'fx-fields', 'fx-status', 'fx-apply', 'fx-close', 'effects-btn']) {
    assert.ok(html.indexOf('id="' + id + '"') > 0, id + ' is in index.html');
  }
  assert.ok(/id="effects-btn"[^>]*data-ico="effect"/.test(html), 'Effects ribbon button has an icon');
  assert.ok(/id="effects-btn"[^>]*title="[^"]*GeoCraft/.test(html), 'Effects button has hover details');
  const fxAt = html.indexOf('<script src="js/effects.js?v=2"></script>');
  const appAt = html.indexOf('<script src="js/app.js?');
  assert.ok(fxAt > 0 && appAt > 0 && fxAt < appAt, 'effects.js loads before app.js');
  assert.ok(html.indexOf('js/icons.js?v=2') > 0, 'icons.js mark is ?v=2');
});
