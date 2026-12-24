'use strict';
/* Build 27–30: the center stroke line of a glyph (js/stroke.js): a line
 * through the middle of the character, in the order and direction a person
 * writes it; lines are trimmed where they meet. Build 30 adds the follow
 * line for calligraphy (line: 'follow'). */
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

function onLine(points, x, y, tol) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const dx = b.x - a.x, dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len2)) : 0;
    if (Math.hypot(x - (a.x + t * dx), y - (a.y + t * dy)) <= tol) return true;
  }
  return false;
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

function hackGlyph(ch) {
  const sfnt = Sfnt.parse(Builtin.loadSync('hack-regular'));
  return sfnt.contours(sfnt.gidForCp(ch.codePointAt(0)));
}

test('no outline or a flat outline gives no center stroke', () => {
  assert.deepEqual(Stroke.skeleton([]), []);
  assert.deepEqual(Stroke.skeleton(null), []);
  assert.deepEqual(Stroke.skeleton([[]]), []);
  assert.deepEqual(Stroke.skeleton([[{ x: 0, y: 0, on: true }, { x: 500, y: 0, on: true }]]), []);
  assert.deepEqual(Stroke.stats([]), { paths: 0, strokes: 0, dots: 0, closed: 0, open: 0, points: 0, length: 0 });
});

test('a vertical stem gives one stroke down its middle, from the top', () => {
  const paths = Stroke.skeleton([rect(450, 0, 550, 700, true)]);
  checkShape(paths, 'stem');
  assert.equal(paths.length, 1);
  assert.equal(paths[0].closed, false);
  for (const q of paths[0].points) near(q.x, 500, 4, 'stem x');
  near(paths[0].points[0].y, 700, 8, 'stem top');
  near(paths[0].points[paths[0].points.length - 1].y, 0, 8, 'stem bottom');
  const st = Stroke.stats(paths);
  assert.equal(st.strokes, 1);
  assert.equal(st.open, 1);
  assert.equal(st.closed, 0);
  near(st.length, 700, 15, 'stem length');
  near(Stroke.pathLength(paths[0].points, false), st.length, 1.5, 'stats length');
});

test('a horizontal bar gives one stroke across its middle, left to right', () => {
  const paths = Stroke.skeleton([rect(50, 300, 550, 400, true)]);
  checkShape(paths, 'bar');
  assert.equal(paths.length, 1);
  for (const q of paths[0].points) near(q.y, 350, 4, 'bar y');
  assert.ok(hasEndpoint(paths, 50, 350, 6), 'left end');
  assert.ok(hasEndpoint(paths, 550, 350, 6), 'right end');
  near(paths[0].points[0].x, 50, 8, 'starts at the left end');
  near(Stroke.pathLength(paths[0].points, false), 500, 12, 'bar length');
});

test('two separate stems give two strokes, left then right', () => {
  const paths = Stroke.skeleton([rect(100, 0, 200, 700, true), rect(400, 0, 500, 700, true)]);
  checkShape(paths, 'two stems');
  assert.equal(paths.length, 2);
  const xs = paths.map(function (p) { return p.points[0].x; });
  near(xs[0], 150, 4, 'left stem first');
  near(xs[1], 450, 4, 'right stem second');
});

test('a ring (an O with a counter) gives one smooth closed loop, drawn from the top', () => {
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
  // The loop starts at its top and runs counter-clockwise (to the left first).
  const top = paths[0].points[0];
  const maxY = Math.max.apply(null, paths[0].points.map(function (q) { return q.y; }));
  assert.equal(top.y, maxY, 'loop starts at its top point');
  assert.ok(top.y > 630, 'loop top is in the top band of the ring');
  assert.ok(paths[0].points[1].x < top.x, 'counter-clockwise: the next point is left of the top');
  // The mid-square of the ring is 400 x 600: about 2,000 units round.
  near(Stroke.stats(paths).length, 1900, 160, 'ring length');
});

test('a ring drawn the other way round (winding flipped) gives the same loop', () => {
  const paths = Stroke.skeleton([rect(50, 0, 550, 700, false), rect(150, 100, 450, 600, true)]);
  assert.equal(paths.length, 1);
  assert.equal(paths[0].closed, true);
  near(Stroke.stats(paths).length, 1900, 160, 'ring length');
});

test('a T gives two strokes: the top bar first, then the stem', () => {
  const paths = Stroke.skeleton([rect(250, 0, 350, 600, true), rect(50, 550, 550, 650, true)]);
  checkShape(paths, 'T');
  assert.equal(paths.length, 2);
  assert.ok(paths.every(function (p) { return !p.closed; }));
  // Stroke 1: the bar, left to right.
  near(paths[0].points[0].x, 50, 8, 'bar starts at the left');
  near(paths[0].points[0].y, 600, 8, 'bar start height');
  near(paths[0].points[paths[0].points.length - 1].x, 550, 8, 'bar ends at the right');
  for (const q of paths[0].points) near(q.y, 600, 8, 'bar y');
  // Stroke 2: the stem, from the middle of the bar down to the foot.
  near(paths[1].points[0].y, 600, 10, 'stem starts at the bar');
  near(paths[1].points[paths[1].points.length - 1].y, 0, 8, 'stem ends at the foot');
  for (const q of paths[1].points) near(q.x, 300, 6, 'stem x');
  near(Stroke.stats(paths).length, 600 + 250 + 250, 45, 'T total length');
});

test('a plus gives two strokes that cross in the centre: down first, then across', () => {
  const paths = Stroke.skeleton([rect(250, 0, 350, 700, true), rect(50, 300, 550, 400, true)]);
  checkShape(paths, 'plus');
  assert.equal(paths.length, 2);
  assert.ok(paths.every(function (p) { return !p.closed; }));
  assert.ok(hasEndpoint(paths, 300, 700, 8), 'top');
  assert.ok(hasEndpoint(paths, 300, 0, 8), 'bottom');
  assert.ok(hasEndpoint(paths, 50, 350, 6), 'left');
  assert.ok(hasEndpoint(paths, 550, 350, 6), 'right');
  // Stroke 1 is the vertical: starts at the top, passes through the centre.
  near(paths[0].points[0].y, 700, 8, 'vertical starts at the top');
  near(paths[0].points[paths[0].points.length - 1].y, 0, 8, 'vertical ends at the bottom');
  assert.ok(onLine(paths[0].points, 300, 350, 8), 'vertical crosses the centre');
  // Stroke 2 is the horizontal: left to right.
  near(paths[1].points[0].x, 50, 8, 'horizontal starts at the left');
  near(paths[1].points[paths[1].points.length - 1].x, 550, 8, 'horizontal ends at the right');
  assert.ok(onLine(paths[1].points, 300, 350, 8), 'horizontal crosses the centre');
});

test('an L gives one stroke that starts at the top and turns at the corner', () => {
  const paths = Stroke.skeleton([rect(50, 0, 150, 650, true), rect(50, 0, 450, 100, true)]);
  checkShape(paths, 'L');
  assert.equal(paths.length, 1);
  near(paths[0].points[0].x, 100, 8, 'starts at the top of the stem');
  near(paths[0].points[0].y, 650, 8, 'top of the stem');
  near(paths[0].points[paths[0].points.length - 1].x, 450, 8, 'ends at the right end of the foot');
  near(paths[0].points[paths[0].points.length - 1].y, 50, 8, 'foot height');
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
  assert.equal(Stroke.stats(paths).strokes, 0);
  assert.equal(Stroke.stats(paths).dots, 1);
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

test('stats counts strokes, dots and closed loops apart', () => {
  assert.deepEqual(Stroke.stats([]), { paths: 0, strokes: 0, dots: 0, closed: 0, open: 0, points: 0, length: 0 });
  const paths = [
    { closed: false, points: [{ x: 0, y: 0 }] },                          // a dot: no length
    { closed: false, points: [{ x: 0, y: 0 }, { x: 30, y: 40 }] },        // a stroke, 50 long
    { closed: true, points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }] } // a loop, 400 round
  ];
  const st = Stroke.stats(paths);
  assert.equal(st.paths, 3);
  assert.equal(st.strokes, 2);
  assert.equal(st.dots, 1);
  assert.equal(st.closed, 1);
  assert.equal(st.open, 2);
  assert.equal(st.points, 7);
  assert.equal(st.length, 450);
  // A filled disc has no stroke to follow: it gives one dot and no stroke.
  const disc = Stroke.stats(Stroke.skeleton([rect(250, 300, 350, 400, true)]));
  assert.equal(disc.strokes, 0);
  assert.equal(disc.dots, 1);
  assert.equal(disc.length, 0);
});

test('built-in Hack glyphs get the right number of pen strokes (A, T, O, L, H, B, g)', () => {
  const count = function (ch) { return Stroke.skeleton(hackGlyph(ch), { char: ch }).length; };
  assert.equal(count('A'), 3); // left diagonal, right diagonal, crossbar
  assert.equal(count('T'), 2); // the top bar, then the stem
  assert.equal(count('O'), 1);
  assert.equal(count('L'), 1);
  assert.equal(count('H'), 3); // left stem, right stem, crossbar
  assert.equal(count('B'), 3); // stem, top bowl with the waist bar, lower bowl
  assert.equal(count('g'), 2); // bowl with the descender hook, and the right side of the bowl
  assert.equal(count('E'), 4); // stem, top bar, middle bar, bottom bar
  assert.equal(count('F'), 3);
  assert.equal(count('P'), 2);
  assert.equal(count('R'), 3);
  assert.equal(count('4'), 2);
  assert.equal(count('x'), 2);
  assert.equal(count('X'), 2);
  assert.equal(count('8'), 1);
  assert.equal(count('i'), 2); // the stem and the dot
  assert.equal(count('!'), 2);
  assert.equal(count('K'), 3); // stem, arm, leg
  assert.equal(count('k'), 3);
  assert.equal(count('y'), 2); // short left arm, then the right arm with the tail
  assert.equal(count('a'), 2); // stem with the top hook, and the bowl
  for (const ch of 'ABOgHT&@8S5mnao0') {
    const paths = Stroke.skeleton(hackGlyph(ch), { char: ch });
    checkShape(paths, ch);
    assert.ok(paths.length >= 1, ch + ' has a center stroke');
    const st = Stroke.stats(paths);
    assert.equal(st.paths, paths.length);
    assert.equal(st.strokes + st.dots, paths.length);
    assert.equal(st.open + st.closed, paths.length);
    assert.ok(st.length > 500, ch + ' has a real length');
  }
  // The loop of O stays inside the O and is closed.
  const o = Stroke.skeleton(hackGlyph('O'), { char: 'O' });
  assert.equal(o[0].closed, true);
  const box = bounds(o);
  assert.ok(box.xMax - box.xMin > 400 && box.yMax - box.yMin > 800, 'O loop is as big as the O');
});

test('Hack strokes follow the pen: junctions go straight through, bars run left to right, stems run down', () => {
  // H: left stem, right stem, then the crossbar from left to right.
  const h = Stroke.skeleton(hackGlyph('H'), { char: 'H' });
  assert.equal(h.length, 3);
  for (const p of h) assert.equal(p.closed, false);
  assert.ok(h[0].points[0].y > 1400 && h[0].points[h[0].points.length - 1].y < 60, 'left stem: top to bottom');
  assert.ok(h[0].points[0].x < h[1].points[0].x, 'left stem before right stem');
  assert.ok(h[2].points[0].x < 300 && h[2].points[h[2].points.length - 1].x > 900, 'crossbar: left to right');
  // A: three lines. The left diagonal goes up from the left foot and stops
  // at the apex; the right diagonal starts there and goes down to the right
  // foot; the crossbar runs between the two diagonals.
  const a = Stroke.skeleton(hackGlyph('A'), { char: 'A' });
  assert.equal(a.length, 3);
  const left = a[0];
  assert.ok(left.points[0].x < 300 && left.points[0].y < 80, 'left diagonal starts at the left foot');
  const apex = left.points[left.points.length - 1];
  assert.ok(apex.y > 1300 && apex.x > 500 && apex.x < 750, 'left diagonal ends at the apex');
  const right = a[1];
  assert.deepEqual(right.points[0], apex, 'the right diagonal starts at the same apex point');
  assert.ok(right.points[right.points.length - 1].x > 1000 && right.points[right.points.length - 1].y < 80, 'right diagonal ends at the right foot');
  for (const q of a[2].points) near(q.y, 478, 25, 'crossbar y');
  assert.ok(a[2].points[0].x < 400 && a[2].points[a[2].points.length - 1].x > 850, 'crossbar from the left diagonal to the right diagonal');
  // E: stem first, then the three bars from top to bottom.
  const e = Stroke.skeleton(hackGlyph('E'), { char: 'E' });
  assert.equal(e.length, 4);
  assert.ok(e[0].points[0].y > 1350 && e[0].points[0].x < 400 && e[0].points[e[0].points.length - 1].y < 160, 'E stem runs down first');
  assert.ok(e[1].points[0].x < 400 && e[1].points[e[1].points.length - 1].x > 1000, 'top bar runs left to right');
  assert.ok(e[2].points[0].x < 400 && e[2].points[e[2].points.length - 1].x > 1000, 'middle bar runs left to right');
  assert.ok(e[3].points[0].x < 400 && e[3].points[e[3].points.length - 1].x > 1000, 'bottom bar runs left to right');
  // 8: one closed stroke in a figure eight.
  const eight = Stroke.skeleton(hackGlyph('8'), { char: '8' });
  assert.equal(eight.length, 1);
  assert.equal(eight[0].closed, true);
  // x: two diagonals; the top-left to bottom-right one comes first.
  const x = Stroke.skeleton(hackGlyph('x'), { char: 'x' });
  assert.equal(x.length, 2);
  assert.ok(x[0].points[0].x < 200 && x[0].points[0].y > 1000, 'first diagonal starts at the top left');
  assert.ok(x[0].points[x[0].points.length - 1].x > 1000 && x[0].points[x[0].points.length - 1].y < 60, 'first diagonal ends at the bottom right');
  assert.ok(x[1].points[0].x > 1000 && x[1].points[0].y > 1000, 'second diagonal starts at the top right');
  // 5, J and j start at their top end (the character hint).
  const five = Stroke.skeleton(hackGlyph('5'), { char: '5' });
  assert.ok(five[0].points[0].y > 1350, '5 starts at the top right');
  const jay = Stroke.skeleton(hackGlyph('J'), { char: 'J' });
  assert.ok(jay[0].points[0].y > 1350, 'J starts at the top');
  // The dots of i and ! come last, after the stroke.
  const i = Stroke.skeleton(hackGlyph('i'), { char: 'i' });
  assert.ok(i[0].points.length > 2, 'i starts with the stem');
  assert.equal(i[1].points.length, 1, 'then the dot');
  assert.ok(i[1].points[0].y > i[0].points[0].y, 'the dot sits above the stem');
});

test('lines are trimmed at the point where they meet (A, a, K, y)', () => {
  // A: the diagonals meet at the apex; the crossbar ends on each diagonal.
  const a = Stroke.skeleton(hackGlyph('A'), { char: 'A' });
  assert.equal(a.length, 3);
  const bar = a[2];
  assert.ok(onLine(a[0].points, bar.points[0].x, bar.points[0].y, 24), 'crossbar left end on the left diagonal');
  assert.ok(onLine(a[1].points, bar.points[bar.points.length - 1].x, bar.points[bar.points.length - 1].y, 24), 'crossbar right end on the right diagonal');
  // a: one line (the stem with the top hook) and one bowl. The bowl starts
  // and ends on the stem: the two points where the circle meets the line.
  const lo = Stroke.skeleton(hackGlyph('a'), { char: 'a' });
  assert.equal(lo.length, 2);
  const stem = lo[0], bowl = lo[1];
  assert.ok(stem.points[0].y > 900, 'the stem stroke starts at the top of the hook');
  assert.ok(stem.points[stem.points.length - 1].y < 60, 'and ends at the bottom tail');
  assert.ok(onLine(stem.points, bowl.points[0].x, bowl.points[0].y, 24), 'bowl starts on the stem');
  assert.ok(onLine(stem.points, bowl.points[bowl.points.length - 1].x, bowl.points[bowl.points.length - 1].y, 24), 'bowl ends on the stem');
  assert.ok(bowl.points[0].y > bowl.points[bowl.points.length - 1].y, 'bowl starts at its top end');
  for (const q of bowl.points) assert.ok(q.x < 990, 'bowl stays left of the stem: ' + q.x + ',' + q.y);
  // K: stem, arm from the top right down to the stem, leg from the arm down
  // to the bottom right. The arm ends on the stem, the leg starts on the arm.
  const kk = Stroke.skeleton(hackGlyph('K'), { char: 'K' });
  assert.equal(kk.length, 3);
  const kstem = kk[0], karm = kk[1], kleg = kk[2];
  assert.ok(kstem.points[0].y > 1400 && kstem.points[kstem.points.length - 1].y < 60, 'K stem: top to bottom');
  assert.ok(karm.points[0].x > 1000 && karm.points[0].y > 1400, 'K arm starts at the top right');
  assert.ok(onLine(kstem.points, karm.points[karm.points.length - 1].x, karm.points[karm.points.length - 1].y, 22), 'K arm ends on the stem');
  assert.ok(onLine(karm.points, kleg.points[0].x, kleg.points[0].y, 22), 'K leg starts on the arm');
  assert.ok(kleg.points[kleg.points.length - 1].x > 1100 && kleg.points[kleg.points.length - 1].y < 60, 'K leg ends at the bottom right');
  // y: the short left arm stops at the right arm; the right arm runs on into the tail.
  const yy = Stroke.skeleton(hackGlyph('y'), { char: 'y' });
  assert.equal(yy.length, 2);
  assert.ok(yy[0].points[0].x < 200 && yy[0].points[0].y > 1000, 'y left arm starts at the top left');
  assert.ok(yy[0].points[yy[0].points.length - 1].y < 200, 'and ends at the junction');
  assert.ok(onLine(yy[1].points, yy[0].points[yy[0].points.length - 1].x, yy[0].points[yy[0].points.length - 1].y, 30), 'left arm ends on the right arm');
  assert.ok(yy[1].points[0].x > 900 && yy[1].points[0].y > 1000, 'right arm starts at the top right');
  assert.ok(yy[1].points[yy[1].points.length - 1].y < 0, 'right arm runs on into the descender tail');
});

test('the follow line is the pen path for calligraphy (e, 3, r)', () => {
  // e: the bar turns into the loop, so the follow line is one stroke in
  // writing order: across the bar, round the loop, down to the tail.
  const eShape = Stroke.skeleton(hackGlyph('e'), { char: 'e' });
  const eFollow = Stroke.skeleton(hackGlyph('e'), { char: 'e', line: 'follow' });
  checkShape(eFollow, 'e follow');
  assert.equal(eShape.length, 2, 'true shape: the loop with the tail, and the bar');
  assert.equal(eFollow.length, 1, 'e follow: one stroke');
  assert.ok(eFollow[0].closed === false, 'e follow: open stroke');
  assert.ok(eFollow[0].points[0].x < 300 && eFollow[0].points[0].y > 500 && eFollow[0].points[0].y < 700, 'e starts at the left end of the bar');
  const eEnd = eFollow[0].points[eFollow[0].points.length - 1];
  assert.ok(eEnd.x > 900 && eEnd.y < 200, 'e ends at the tail');
  near(Stroke.stats(eFollow).length, Stroke.stats(eShape).length, 40, 'e follow length');
  // 3: the pen goes round the top arc, out along the middle and back on the
  // same line, then round the bottom arc: one stroke, through the middle tip.
  const threeShape = Stroke.skeleton(hackGlyph('3'), { char: '3' });
  const threeFollow = Stroke.skeleton(hackGlyph('3'), { char: '3', line: 'follow' });
  checkShape(threeFollow, '3 follow');
  assert.equal(threeShape.length, 2, 'true shape: top arc with the middle, and the bottom arc');
  assert.equal(threeFollow.length, 1, '3 follow: one stroke');
  assert.ok(threeFollow[0].points[0].x < 300 && threeFollow[0].points[0].y > 1200, '3 starts at the top left');
  const tipRaw = threeShape[0].points[threeShape[0].points.length - 1];
  const tip = threeFollow[0].points.filter(function (q) { return Math.abs(q.x - tipRaw.x) < 30 && Math.abs(q.y - tipRaw.y) < 25; });
  assert.ok(tip.length >= 1, '3 goes out to the same middle tip as the true shape line');
  const tEnd = threeFollow[0].points[threeFollow[0].points.length - 1];
  assert.ok(tEnd.x < 300 && tEnd.y < 400, '3 ends at the bottom left');
  // The pen runs the middle arm twice: out to the tip and back.
  const extra = Stroke.stats(threeFollow).length - Stroke.stats(threeShape).length;
  assert.ok(extra > 100 && extra < 450, '3 follow length adds the way back from the middle tip: ' + extra);
  // r: the shoulder grows out of the stem and runs right.
  const rShape = Stroke.skeleton(hackGlyph('r'), { char: 'r' });
  const rFollow = Stroke.skeleton(hackGlyph('r'), { char: 'r', line: 'follow' });
  assert.equal(rShape.length, 2);
  assert.equal(rFollow.length, 2);
  assert.ok(rFollow[1].points[0].x < 500, 'r follow: the arch starts at the stem');
  assert.ok(rFollow[1].points[rFollow[1].points.length - 1].x > 900, 'r follow: the arch ends at the right');
  assert.ok(rShape[1].points[0].x > 900, 'true shape: the arch starts at its top end');
  assert.deepEqual(rFollow[0].points, rShape[0].points, 'r stem is the same in both lines');
  // Letters without these shapes give the same line in both kinds.
  for (const ch of 'ABOgHT&@8S5mnao0') {
    assert.deepEqual(Stroke.skeleton(hackGlyph(ch), { char: ch, line: 'follow' }), Stroke.skeleton(hackGlyph(ch), { char: ch }), ch + ' follow line equals the true shape line');
  }
  // A straight stem has no corner: the follow line is the true shape line.
  assert.deepEqual(Stroke.skeleton([rect(450, 0, 550, 700, true)], { line: 'follow' }), Stroke.skeleton([rect(450, 0, 550, 700, true)]));
  // Any other value of the option is the true shape line.
  assert.deepEqual(Stroke.skeleton(hackGlyph('e'), { char: 'e', line: 'other' }), eShape);
});
