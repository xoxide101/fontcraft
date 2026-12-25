'use strict';
/* Build 38: one letter as an SVG file (js/glyphsvg.js). */
const test = require('node:test');
const assert = require('node:assert/strict');
const SVG = require('../js/glyphsvg.js');
const Model = require('../js/model.js');

test('cleanColor takes #rgb and #rrggbb and falls back', () => {
  assert.equal(SVG.cleanColor('#ABC'), '#aabbcc');
  assert.equal(SVG.cleanColor('#B03A2E'), '#b03a2e');
  assert.equal(SVG.cleanColor('red'), SVG.INK);
  assert.equal(SVG.cleanColor('', '#ffffff'), '#ffffff');
});

test('bounds and pathData use SVG y-down coordinates', () => {
  const square = Model.rectangleContour(50, 0, 350, 700);
  assert.deepEqual(SVG.bounds([square]), { xMin: 50, yMin: 0, xMax: 350, yMax: 700 });
  const d = SVG.pathData([square], 0, 0);
  assert.ok(d.startsWith('M'));
  assert.ok(d.endsWith('Z'));
  const nums = d.match(/-?\d+(?:\.\d+)?/g).map(Number);
  assert.ok(nums.includes(50) && nums.includes(-700) && nums.includes(350) && nums.includes(0));
  assert.ok(!nums.includes(700) || d.includes('L') === false, 'font y=700 is SVG y=-700');
  // Shift: adding the viewBox offset moves every point.
  assert.notEqual(SVG.pathData([square], 10, 20), d);
  assert.equal(SVG.pathData([], 0, 0), '');
  assert.equal(SVG.bounds([]), null);
});

test('pathData uses Q for quadratic control points and implied on-curve points', () => {
  const contour = [
    { x: 0, y: 0, on: true },
    { x: 50, y: 100, on: false },
    { x: 100, y: 0, on: true },
    { x: 100, y: -100, on: false },
    { x: 50, y: -100, on: false },
    { x: 0, y: -100, on: true }
  ];
  const d = SVG.pathData([contour], 0, 0);
  assert.ok(d.startsWith('M0 0'));
  assert.ok(d.includes('Q50 -100 100 0'), d);
  const implied = d.match(/Q[^Q]+/g);
  assert.equal(implied.length, 3, d);
  // A contour that starts on a control point still closes cleanly.
  const noOn = [{ x: 0, y: 100, on: false }, { x: 100, y: 100, on: false }, { x: 100, y: 0, on: false }];
  const d2 = SVG.pathData([noOn], 0, 0);
  assert.ok(d2.startsWith('M'));
  assert.ok(d2.includes('Q') && d2.endsWith('Z'));
});

test('svg writes viewBox, paper, coloured outlines and coloured art', () => {
  const square = Model.rectangleContour(50, 0, 350, 700);
  const art = { strokes: [{ paths: [
    { fill: true, closed: true, points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }] },
    { fill: false, closed: false, points: [{ x: 10, y: 10 }, { x: 20, y: 20 }] }
  ] }] };
  const s = SVG.svg({ contours: [square], art: art, color: '#AA0000', artColor: '#00AA00', paper: '#fff8e0', padding: 40, title: 'A & B' });
  // The art shape reaches x = 0 and y = 100, so the viewBox grows to hold it.
  assert.ok(s.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -740 430 780" width="430" height="780">'), s.slice(0, 140));
  assert.ok(s.includes('<title>A &amp; B</title>'));
  assert.ok(s.includes('<rect x="-40" y="-740" width="430" height="780" fill="#fff8e0"/>'));
  assert.ok(s.includes('<path d="M' ));
  assert.ok(s.includes('fill="#aa0000"'));
  assert.ok(s.includes('fill="#00aa00"'));
  assert.ok(s.includes('stroke="#00aa00"'));
  assert.ok(s.includes('<g id="outlines">'));
  assert.ok(s.endsWith('</svg>\n'));

  const plain = SVG.svg({ contours: [square] });
  assert.ok(plain.includes('fill="#111111"'));
  assert.ok(!plain.includes('<rect'));
  assert.equal(SVG.svg({ contours: [], art: null }), '');
  assert.equal(SVG.svg({}), '');
  // Art alone gives a document with bounds.
  const artOnly = SVG.svg({ art: art, artColor: '#123456' });
  assert.ok(artOnly.includes('fill="#123456"'));
});

test('the art layer stays separate and does not change the outlines', () => {
  const font = Model.createFont({ family: 'SVG test' });
  const glyph = Model.glyphFor(font, 65);
  glyph.contours.push(Model.rectangleContour(50, 0, 350, 700));
  const before = JSON.stringify(glyph.contours);
  const plain = SVG.svg({ contours: glyph.contours });
  const withArt = SVG.svg({ contours: glyph.contours, art: { strokes: [{ paths: [{ fill: true, closed: true, points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }] }] }] }, artColor: '#b03a2e' });
  assert.ok(withArt.includes('#b03a2e'));
  assert.ok(withArt.length > plain.length);
  assert.equal(JSON.stringify(glyph.contours), before);
  assert.equal('art' in glyph, false);
});

test('letterName gives safe file names for every character', () => {
  assert.equal(SVG.letterName(65), 'A.svg');
  assert.equal(SVG.letterName(122), 'z.svg');
  assert.equal(SVG.letterName(55), '7.svg');
  assert.equal(SVG.letterName(63), 'U+003F.svg');
  assert.equal(SVG.letterName(0x1f600), 'U+1F600.svg');
  assert.equal(SVG.letterName(null), 'letter.svg');
});
