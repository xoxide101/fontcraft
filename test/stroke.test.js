'use strict';
/* Build 27: the center stroke line of a glyph (js/stroke.js). */
const test = require('node:test');
const assert = require('node:assert/strict');
const Stroke = require('../js/stroke.js');
const Builtin = require('../js/builtin.js');
const Sfnt = require('../js/sfnt.js');

// A rectangle outline. TrueType outer outlines run clockwise in font units
// (y up); holes run counter-clockwise.
function rect(x0, y0, x1, y1, cw) {
  const pts = cw
    ? [[x0, y0], [x0, y1], [x1, y1], [x1, y0]]
    : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  return pts.map(function (p) { return { x: p[0], y: p[1], on: true }; });
}

function near(a, b, tol, what) {
  assert.ok(Math.abs(a - b) <= tol, (what || 'value') + ': ' + a + ' is not within ' + tol + ' of ' + b);
}

function bounds(paths) {
  let xMin = Infinity, yMin = Infinity, xMax = -Infinity, yMax = -Infinity;
  for (const p of paths) {
    for (const q of p.points) {
      xMin = Math.min(xMin, q.x);
      xMax = Math.max(xMax, q.x);
      yMin = Math.min(yMin, q.y);
      yMax = Math.max(yMax, q.y);
    }
  }
  return { xMin: xMin, yMin: yMin, xMax: xMax, yMax: yMax };
}

function endpoints(paths) {
  const out = [];
  for (const p of paths) {
    if (p.closed) continue;
    out.push(p.points[0]);
    out.push(p.points[p.points.length - 1]);
  }
  return out;
}

function hasEndpoint(paths, x, y, tol) {
  const t = tol === undefined ? 12 : tol;
  return endpoints(paths).some(function (q) { return Math.abs(q.x - x) <= t && Math.abs(q.y - y) <= t; });
}

function checkShape(paths, label) {
  assert.ok(Array.isArray(paths), label + ': paths array');
  for (const p of paths) {
    assert.equal(typeof p.closed, 'boolean', label + ': closed flag');
    assert.ok(Array.isArray(p.points) && p.points.length >= 1, label + ': points');
    if (p.closed) assert.ok(p.points.length >= 3, label + ': a closed loop has 3 or more points');
    for (const q of p.points) {
      assert.ok(Number.isInteger(q.x) && Number.isInteger(q.y), label + ': whole font units');
    }
  }
}

test('no outline or a flat outline gives no center stroke', () => {
  assert.deepEqual(Stroke.skeleton([]), []);
  assert.deepEqual(Stroke.skeleton(null), []);
  assert.deepEqual(Stroke.skeleton([[]]), []);
  assert.deepEqual(Stroke.skeleton([[{ x: 0, y: 0, on: true }, { x: 500, y: 0, on: true }]]), []);
  assert.deepEqual(Stroke.stats([]), { paths: 0, lines: 0, dots: 0, closed: 0, open: 0, points: 0, length: 0 });
});

test('a vertical stem gives one line down its middle, end to end', () => {
  const paths = Stroke.skeleton([rect(450, 0, 550, 700, true)]);
  checkShape(paths, 'stem');
  assert.equal(paths.length, 1);
  assert.equal(paths[0].closed, false);
  for (const q of paths[0].points) near(q.x, 500, 4, 'stem x');
  near(paths[0].points[0].y, 0, 8, 'stem bottom');
  near(paths[0].points[paths[0].points.length - 1].y, 700, 8, 'stem top');
  const st = Stroke.stats(paths);
  assert.equal(st.open, 1);
  assert.equal(st.closed, 0);
  near(st.length, 700, 15, 'stem length');
  near(Stroke.pathLength(paths[0].points, false), st.length, 1.5, 'stats length');
});

test('a horizontal bar gives one line across its middle', () => {
  const paths = Stroke.skeleton([rect(50, 300, 550, 400, true)]);
  checkShape(paths, 'bar');
  assert.equal(paths.length, 1);
  for (const q of paths[0].points) near(q.y, 350, 4, 'bar y');
  assert.ok(hasEndpoint(paths, 50, 350, 6), 'left end');
  assert.ok(hasEndpoint(paths, 550, 350,6), 'right end');
  near(Stroke.pathLength(paths[0].points, false), 500, 12, 'bar length');
});

test('two separate stems give two separate lines', () => {
  const paths = Stroke.skeleton([rect(100, 0, 200, 700, true), rect(400, 0, 500, 700, true)]);
  checkShape(paths, 'two stems');
  assert.equal(paths.length, 2);
  const xs = paths.map(function (p) { return p.points[0].x; }).sort(function (a, b) { return a - b; });
  near(xs[0], 150, 4, 'left stem');
  near(xs[1], 450, 4, 'right stem');
});

test('a ring (an O with a counter) gives one smooth closed loop in the middle of the band', () => {
  const paths = Stroke.skeleton([rect(50, 0, 550, 700, true), rect(150, 100, 450, 600, false)]);
  checkShape(paths, 'ring');
  assert.equal(paths.length, 1);
  assert.equal(paths[0].closed, true);
  for (const q of paths[0].points) {
    // Inside the outer edge (30 units in) and outside the counter (30 units out).
    assert.ok(q.x > 70 && q.x < 530 && q.y > 20 && q.y < 680, 'point outside the ring: ' + q.x + ',' + q.y);
    const inCounter = q.x > 170 && q.x < 430 && q.y > 120 && q.y < 580;
    assert.ok(!inCounter, 'point inside the counter: ' + q.x + ',' + q.y);
  }
  // The mid-square of the ring is 400 x 600: about 2,000 units round.
  near(Stroke.stats(paths).length, 1900, 160, 'ring length');
});

test('a ring drawn the other way round (winding flipped) gives the same loop', () => {
  const paths = Stroke.skeleton([rect(50, 0, 550, 700, false), rect(150, 100, 450, 600, true)]);
  assert.equal(paths.length, 1);
  assert.equal(paths[0].closed, true);
  near(Stroke.stats(paths).length, 1900, 160, 'ring length');
});

test('a T gives three lines that meet at the middle of the top bar', () => {
  const paths = Stroke.skeleton([rect(250, 0, 350, 600, true), rect(50, 550, 550, 650, true)]);
  checkShape(paths, 'T');
  assert.equal(paths.length, 3);
  assert.ok(paths.every(function (p) { return !p.closed; }));
  assert.ok(hasEndpoint(paths, 300, 0, 8), 'stem bottom');
  assert.ok(hasEndpoint(paths, 50, 600, 8), 'left arm');
  assert.ok(hasEndpoint(paths, 550, 600, 8), 'right arm');
  // Every line touches the junction near (300, 600).
  for (const p of paths) {
    const hit = p.points.some(function (q) { return Math.abs(q.x - 300) <= 10 && Math.abs(q.y - 600) <= 10; });
    assert.ok(hit, 'a line misses the junction');
  }
  near(Stroke.stats(paths).length, 600 + 250 + 250, 45, 'T total length');
});

test('a plus gives four lines that meet in the centre', () => {
  const paths = Stroke.skeleton([rect(250, 0, 350, 700, true), rect(50, 300, 550, 400, true)]);
  checkShape(paths, 'plus');
  assert.equal(paths.length, 4);
  assert.ok(paths.every(function (p) { return !p.closed && p.points.length === 2; }));
  for (const p of paths) {
    const d = Math.min(
      Math.hypot(p.points[0].x - 300, p.points[0].y - 350),
      Math.hypot(p.points[p.points.length - 1].x - 300, p.points[p.points.length - 1].y - 350)
    );
    near(d, 0, 8, 'centre');
  }
  assert.ok(hasEndpoint(paths, 50, 350, 6));
  assert.ok(hasEndpoint(paths, 550, 350, 6));
  assert.ok(hasEndpoint(paths, 300, 0, 8));
  assert.ok(hasEndpoint(paths, 300, 700, 8));
});

test('an L gives one line that turns at the corner', () => {
  const paths = Stroke.skeleton([rect(50, 0, 150, 650, true), rect(50, 0, 450, 100, true)]);
  checkShape(paths, 'L');
  assert.equal(paths.length, 1);
  assert.ok(hasEndpoint(paths, 450, 50, 8), 'right end of the foot');
  assert.ok(hasEndpoint(paths, 100, 650, 8), 'top of the stem');
  // The turn sits in the middle of the corner square (50..150, 0..100); every
  // point is on the middle of the foot (y about 50) or the middle of the stem
  // (x about 100).
  for (const q of paths[0].points) {
    const onFoot = Math.abs(q.y - 50) <= 6;
    const onStem = Math.abs(q.x - 100) <= 6;
    assert.ok(onFoot || onStem, 'L point off the middle: ' + q.x + ',' + q.y);
  }
  assert.ok(paths[0].points.some(function (q) { return Math.abs(q.x - 100) <= 6 && Math.abs(q.y - 50) <= 10; }), 'corner turn');
  near(Stroke.stats(paths).length, 350 + 600, 40, 'L length');
});

test('an O with curves gives a smooth loop at the middle of the ring', () => {
  function ellipse(cx, cy, rx, ry, cw) {
    const dir = cw ? 1 : -1;
    const pts = [];
    const n = 8;
    const f = 1 / Math.cos(Math.PI / n);
    for (let i = 0; i < n; i++) {
      const a = dir * (i / n) * Math.PI * 2;
      pts.push({ x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a), on: true });
      const a2 = dir * ((i + 0.5) / n) * Math.PI * 2;
      pts.push({ x: cx + rx * f * Math.cos(a2), y: cy + ry * f * Math.sin(a2), on: false });
    }
    return pts;
  }
  const paths = Stroke.skeleton([ellipse(300, 350, 280, 350, true), ellipse(300, 350, 170, 240, false)]);
  checkShape(paths, 'ellipse ring');
  assert.equal(paths.length, 1);
  assert.equal(paths[0].closed, true);
  for (const q of paths[0].points) {
    const dx = (q.x - 300) / 225;
    const dy = (q.y - 350) / 295;
    const d = Math.hypot(dx, dy);
    assert.ok(d > 0.86 && d < 1.14, 'point away from the middle of the ring: ' + q.x + ',' + q.y + ' (' + d.toFixed(2) + ')');
  }
  // Perimeter of the middle ellipse (225 x 295) is about 1,640.
  near(Stroke.stats(paths).length, 1640, 90, 'ellipse loop length');
});

test('a dot gives one point in its middle', () => {
  const paths = Stroke.skeleton([rect(250, 300, 350, 400, true)]);
  checkShape(paths, 'dot');
  assert.equal(paths.length, 1);
  assert.equal(paths[0].closed, false);
  assert.equal(paths[0].points.length, 1);
  near(paths[0].points[0].x, 300, 4, 'dot x');
  near(paths[0].points[0].y, 350, 4, 'dot y');
  assert.equal(Stroke.stats(paths).points, 1);
  assert.equal(Stroke.stats(paths).length, 0);
});

test('the resolution option changes the detail and keeps the shape', () => {
  const ring = [rect(50, 0, 550, 700, true), rect(150, 100, 450, 600, false)];
  const coarse = Stroke.skeleton(ring, { resolution: 60 });
  const fine = Stroke.skeleton(ring);
  checkShape(coarse, 'coarse ring');
  assert.equal(coarse.length, 1);
  assert.equal(coarse[0].closed, true);
  assert.ok(coarse[0].points.length >= 4 && coarse[0].points.length <= fine[0].points.length + 4);
  near(Stroke.stats(coarse).length, Stroke.stats(fine).length, 160, 'loop length at both sizes');
  assert.deepEqual(Stroke.skeleton([rect(450, 0, 550, 700, true)], { resolution: 24 }).length, 1);
});

test('pathLength measures an open line once and a closed loop with its closing edge once', () => {
  const square = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];
  assert.equal(Stroke.pathLength(square, false), 300);
  assert.equal(Stroke.pathLength(square, true), 400);
  assert.equal(Stroke.pathLength([{ x: 7, y: 9 }], true), 0);
  assert.equal(Stroke.pathLength([{ x: 1, y: 2 }, { x: 4, y: 6 }], false), 5);
});

test('stats counts lines, dots and closed loops apart', () => {
  assert.deepEqual(Stroke.stats([]), { paths: 0, lines: 0, dots: 0, closed: 0, open: 0, points: 0, length: 0 });
  const paths = [
    { closed: false, points: [{ x: 0, y: 0 }] },                          // a dot: no length
    { closed: false, points: [{ x: 0, y: 0 }, { x: 30, y: 40 }] },        // a line, 50 long
    { closed: true, points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }] } // a loop, 400 round
  ];
  const st = Stroke.stats(paths);
  assert.equal(st.paths, 3);
  assert.equal(st.lines, 2);
  assert.equal(st.dots, 1);
  assert.equal(st.closed, 1);
  assert.equal(st.open, 2);
  assert.equal(st.points, 7);
  assert.equal(st.length, 450);
  // A filled disc has no stroke to follow: it gives one dot and no line.
  const disc = Stroke.stats(Stroke.skeleton([rect(250, 300, 350, 400, true)]));
  assert.equal(disc.lines, 0);
  assert.equal(disc.dots, 1);
  assert.equal(disc.length, 0);
});

test('built-in Hack glyphs get the right number of lines (A, T, O, L, H, B, g)', () => {
  const sfnt = Sfnt.parse(Builtin.loadSync('hack-regular'));
  const glyph = function (ch) { return sfnt.contours(sfnt.gidForCp(ch.codePointAt(0))); };
  const count = function (ch) { return Stroke.skeleton(glyph(ch)).length; };
  assert.equal(count('A'), 4); // arch over the apex, crossbar, two legs below it
  assert.equal(count('T'), 3);
  assert.equal(count('O'), 1);
  assert.equal(count('L'), 1);
  assert.equal(count('H'), 5); // two stems cut at the crossbar, and the crossbar
  assert.equal(count('B'), 3);
  assert.equal(count('g'), 4);
  for (const ch of 'ABOgHT&@8S5mnao0') {
    const paths = Stroke.skeleton(glyph(ch));
    checkShape(paths, ch);
    assert.ok(paths.length >= 1, ch + ' has a center stroke');
    const st = Stroke.stats(paths);
    assert.equal(st.paths, paths.length);
    assert.equal(st.open + st.closed, paths.length);
    assert.ok(st.length > 500, ch + ' has a real length');
  }
  // The loop of O stays inside the O and is closed; the T stem starts at the foot.
  const o = Stroke.skeleton(glyph('O'));
  assert.equal(o[0].closed, true);
  const box = bounds(o);
  assert.ok(box.xMax - box.xMin > 400 && box.yMax - box.yMin > 800, 'O loop is as big as the O');
  const t = Stroke.skeleton(glyph('T'));
  assert.ok(t.some(function (p) { return !p.closed && p.points[0].y < 60; }), 'T stem reaches the foot');
  assert.ok(t.some(function (p) { return !p.closed && p.points[0].y > 1100 || p.points[p.points.length - 1].y > 1100; }), 'T bar reaches the top');
});
