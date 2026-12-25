const test = require('node:test');
const assert = require('node:assert/strict');
const Model = require('../js/model.js');

test('createFont returns a fontcraft project with default metrics', () => {
  const font = Model.createFont();
  assert.equal(font.format, 'fontcraft.font');
  assert.equal(font.version, 1);
  assert.equal(font.unitsPerEm, 1000);
  assert.deepEqual(
    { ascender: font.ascender, capHeight: font.capHeight, xHeight: font.xHeight, descender: font.descender },
    { ascender: 800, capHeight: 700, xHeight: 500, descender: -200 }
  );
  assert.equal(font.family, 'Untitled font');
  assert.equal(font.style, 'Regular');
  assert.deepEqual(font.kerning, []);
  assert.deepEqual(font.meta, { note: '' });
});

test('createFont starts with notdef and the default characters', () => {
  const font = Model.createFont();
  assert.ok(font.glyphs.notdef);
  assert.equal(font.glyphs.notdef.cp, null);
  for (const ch of 'Aaz09 .,?!') assert.ok(Model.glyphFor(font, ch.codePointAt(0)), ch);
  assert.equal(font.glyphs.zero.cp, 48);
  assert.deepEqual(font.glyphs.A.contours, []);
  const list = Model.glyphList(font);
  assert.equal(list[0].name, 'notdef');
  const rest = list.slice(1).map((g) => g.cp);
  assert.deepEqual(rest, [...rest].sort((a, b) => a - b));
});

test('glyphName uses standard names', () => {
  assert.equal(Model.glyphName(65), 'A');
  assert.equal(Model.glyphName(122), 'z');
  assert.equal(Model.glyphName(48), 'zero');
  assert.equal(Model.glyphName(57), 'nine');
  assert.equal(Model.glyphName(32), 'space');
  assert.equal(Model.glyphName(46), 'period');
  assert.equal(Model.glyphName(0x03a9), 'uni03A9');
  assert.equal(Model.glyphName(null), 'notdef');
});

test('defaultAdvance gives space 300 and other characters 600', () => {
  assert.equal(Model.defaultAdvance(32), 300);
  assert.equal(Model.defaultAdvance(65), 600);
  assert.equal(Model.glyphFor(Model.createFont(), 32).advance, 300);
});

test('createGlyph makes an empty glyph with a name and advance', () => {
  const g = Model.createGlyph(65);
  assert.deepEqual(g, { name: 'A', cp: 65, advance: 600, contours: [] });
  assert.deepEqual(Model.createGlyph(32), { name: 'space', cp: 32, advance: 300, contours: [] });
  const n = Model.createGlyph(null);
  assert.equal(n.name, 'notdef');
  assert.equal(n.cp, null);
  assert.equal(Model.createGlyph(65, 99.5).advance, 100);
});

test('addGlyph adds a new character once', () => {
  const font = Model.createFont();
  assert.equal(Model.glyphFor(font, 0x20ac), null);
  const g = Model.addGlyph(font, 0x20ac);
  assert.equal(g.name, 'uni20AC');
  assert.equal(g.cp, 0x20ac);
  assert.equal(Model.addGlyph(font, 0x20ac), g);
  assert.equal(Model.addGlyph(font, -1), null);
  assert.equal(Object.values(font.glyphs).filter((x) => x.cp === 0x20ac).length, 1);
});

test('setAdvance clamps and rounds the advance width', () => {
  const font = Model.createFont();
  assert.equal(Model.setAdvance(font, 65, 720.4), 720);
  assert.equal(Model.glyphFor(font, 65).advance, 720);
  assert.equal(Model.setAdvance(font, 65, -50), 0);
  assert.equal(Model.setAdvance(font, 65, 99999), Model.LIMITS.advance);
  assert.equal(Model.setAdvance(font, 65, 'wide'), Model.LIMITS.advance);
  assert.equal(Model.setAdvance(font, 0x20ac, 500), null);
});

test('glyphBounds returns null for an empty glyph and the box for a contour', () => {
  const g = Model.createGlyph(65);
  assert.equal(Model.glyphBounds(g), null);
  g.contours.push([
    { x: 50, y: 0, on: true },
    { x: 300, y: 700, on: true },
    { x: 550, y: 0, on: false }
  ]);
  assert.deepEqual(Model.glyphBounds(g), { xMin: 50, yMin: 0, xMax: 550, yMax: 700 });
});

test('cleanFont rejects values that are not font projects', () => {
  assert.equal(Model.cleanFont(null), null);
  assert.equal(Model.cleanFont('font'), null);
  assert.equal(Model.cleanFont([]), null);
  assert.equal(Model.cleanFont({ format: 'other' }), null);
});

test('cleanFont keeps the project shape and clamps bad numbers', () => {
  const raw = {
    format: 'fontcraft.font',
    family: '  My   Font  ',
    style: '',
    ascender: 5000,
    capHeight: -10,
    xHeight: 'tall',
    descender: 400,
    glyphs: {}
  };
  const font = Model.cleanFont(raw);
  assert.equal(font.family, 'My   Font');
  assert.equal(font.style, 'Regular');
  assert.equal(font.ascender, 2000);
  assert.equal(font.capHeight, 0);
  assert.equal(font.xHeight, 500);
  assert.equal(font.descender, 0);
  assert.ok(font.glyphs.notdef);
  assert.equal(font.glyphs.notdef.name, 'notdef');
  assert.equal(Object.keys(font.glyphs).length, 1);
});

test('cleanFont drops bad glyphs and bad nodes', () => {
  const raw = {
    format: 'fontcraft.font',
    glyphs: {
      A: { name: 'A', cp: 65, advance: 900, contours: [[{ x: 10, y: 20, on: true }, { x: 'bad', y: 0 }, null]] },
      badcode: { name: 'bad', cp: 99999999, advance: 500 },
      badtype: 'A',
      B: { name: 'B', cp: 66, advance: -20, contours: 'no' }
    }
  };
  const font = Model.cleanFont(raw);
  assert.equal(font.glyphs.A.advance, 900);
  assert.deepEqual(font.glyphs.A.contours, [[{ x: 10, y: 20, on: true }]]);
  assert.equal(font.glyphs.badcode, undefined);
  assert.equal(font.glyphs.badtype, undefined);
  assert.equal(font.glyphs.B.advance, 0);
  assert.deepEqual(font.glyphs.B.contours, []);
  assert.equal(font.glyphs.A.cp, 65);
  assert.equal(Model.glyphList(font)[0].name, 'notdef');
});

test('cleanFont keeps only kerning pairs between glyphs in the font', () => {
  const font = Model.createFont();
  font.kerning = [
    { left: 'A', right: 'V', value: -40 },
    { left: 'A', right: 'V', value: -60 },
    { left: 'A', right: 'nope', value: -30 },
    { left: 'T', right: 'o', value: 'bad' },
    { left: 'T', right: 'o', value: 25.6 }
  ];
  const clean = Model.cleanFont(font);
  assert.deepEqual(clean.kerning, [
    { left: 'A', right: 'V', value: -40 },
    { left: 'T', right: 'o', value: 26 }
  ]);
});

test('cleanFont limits glyphs, contours and nodes', () => {
  const nodes = [];
  for (let i = 0; i < Model.LIMITS.nodesPerContour + 50; i++) nodes.push({ x: i, y: 0, on: true });
  const contours = [];
  for (let i = 0; i < Model.LIMITS.contours + 10; i++) contours.push([{ x: 0, y: 0, on: true }]);
  const glyphs = { wild: { cp: 65, advance: 600, contours: [nodes, ...contours] } };
  for (let i = 0; i < 700; i++) glyphs['g' + i] = { cp: 100 + i, advance: 500, contours: [] };
  const font = Model.cleanFont({ format: 'fontcraft.font', glyphs });
  assert.ok(Object.keys(font.glyphs).length <= Model.LIMITS.glyphs);
  assert.equal(font.glyphs.A.contours.length, Model.LIMITS.contours);
  assert.equal(font.glyphs.A.contours[0].length, Model.LIMITS.nodesPerContour);
});

test('serializeFont and parseFont round-trip the project', () => {
  const font = Model.createFont({ family: 'Craft Serif', style: 'Bold' });
  Model.setAdvance(font, 65, 710);
  font.kerning.push({ left: 'A', right: 'V', value: -30 });
  const text = Model.serializeFont(font);
  assert.equal(typeof text, 'string');
  assert.ok(text.includes('"format": "fontcraft.font"'));
  const back = Model.parseFont(text);
  assert.deepEqual(back, Model.cleanFont(font));
  assert.equal(back.family, 'Craft Serif');
  assert.equal(Model.glyphFor(back, 65).advance, 710);
  assert.deepEqual(back.kerning, [{ left: 'A', right: 'V', value: -30 }]);
});

test('rectangleContour normalizes the box and runs clockwise', () => {
  const contour = Model.rectangleContour(400, 600, 100, 0);
  assert.equal(contour.length, 4);
  assert.ok(contour.every((n) => n.on === true));
  // Clockwise in font units (y up): bottom-left, top-left, top-right, bottom-right.
  assert.deepEqual(contour, [
    { x: 100, y: 0, on: true },
    { x: 100, y: 600, on: true },
    { x: 400, y: 600, on: true },
    { x: 400, y: 0, on: true }
  ]);
  assert.deepEqual(Model.glyphBounds({ contours: [contour] }), { xMin: 100, yMin: 0, xMax: 400, yMax: 600 });
});

test('ellipseContour has four on-curve points and four controls, clockwise', () => {
  const contour = Model.ellipseContour(300, 350, 250, 350);
  assert.equal(contour.length, 8);
  assert.deepEqual(contour.map((n) => n.on), [true, false, true, false, true, false, true, false]);
  // Top, right, bottom, left on-curve points.
  assert.deepEqual(contour.filter((n) => n.on), [
    { x: 300, y: 700, on: true },
    { x: 550, y: 350, on: true },
    { x: 300, y: 0, on: true },
    { x: 50, y: 350, on: true }
  ]);
  assert.deepEqual(Model.glyphBounds({ contours: [contour] }), { xMin: 50, yMin: 0, xMax: 550, yMax: 700 });
  // A zero or negative radius still gives a visible shape.
  const tiny = Model.ellipseContour(0, 0, 0, -5);
  assert.equal(tiny.length, 8);
  assert.ok(Model.glyphBounds({ contours: [tiny] }).xMax >= 1);
});

test('shape contours clamp to the coordinate limit', () => {
  const rect = Model.rectangleContour(-99999, -99999, 99999, 99999);
  for (const node of rect) {
    assert.equal(Math.abs(node.x), Model.LIMITS.coordinate);
    assert.equal(Math.abs(node.y), Model.LIMITS.coordinate);
  }
  const ellipse = Model.ellipseContour(0, 0, 99999, 99999);
  for (const node of ellipse) {
    assert.ok(Math.abs(node.x) <= Model.LIMITS.coordinate);
    assert.ok(Math.abs(node.y) <= Model.LIMITS.coordinate);
  }
});

test('drawn shapes survive cleanFont, serializeFont and parseFont', () => {
  const font = Model.createFont();
  const glyph = Model.glyphFor(font, 65);
  glyph.contours.push(Model.rectangleContour(60, 0, 540, 700));
  glyph.contours.push(Model.ellipseContour(300, 300, 80, 120));
  const back = Model.parseFont(Model.serializeFont(font));
  const again = Model.glyphFor(back, 65);
  assert.equal(again.contours.length, 2);
  assert.deepEqual(again.contours[0], glyph.contours[0]);
  assert.deepEqual(again.contours[1], glyph.contours[1]);
  assert.equal(again.contours[1].filter((n) => n.on === false).length, 4);
});

test('cleanFont drops empty contours and keeps the drawn contours in order', () => {
  const font = Model.createFont();
  const glyph = Model.glyphFor(font, 65);
  glyph.contours.push([], Model.rectangleContour(10, 0, 100, 100), [], Model.rectangleContour(200, 0, 300, 100));
  const clean = Model.cleanFont(font);
  const again = Model.glyphFor(clean, 65);
  assert.equal(again.contours.length, 2);
  assert.equal(Model.glyphBounds(again).xMax, 300);
});

test('cleanFont keeps a native unitsPerEm and metrics for an imported font', () => {
  const font = Model.cleanFont({
    format: 'fontcraft.font',
    family: 'BIZ UDPGothic',
    style: 'Regular',
    designer: 'Morisawa',
    licence: 'SIL Open Font License, Version 1.1',
    unitsPerEm: 2048,
    ascender: 1802,
    descender: -246,
    capHeight: 1567,
    xHeight: 1108,
    glyphs: {},
    source: { key: 'abc123', file: 'BIZUDPGothic-Regular.ttf', format: 'truetype', glyphs: 13932 }
  });
  assert.equal(font.unitsPerEm, 2048);
  assert.equal(font.ascender, 1802);
  assert.equal(font.descender, -246);
  assert.equal(font.capHeight, 1567);
  assert.equal(font.xHeight, 1108);
  assert.equal(font.designer, 'Morisawa');
  assert.equal(font.licence, 'SIL Open Font License, Version 1.1');
  assert.deepEqual(font.source, { key: 'abc123', file: 'BIZUDPGothic-Regular.ttf', format: 'truetype', glyphs: 13932 });
  const bad = Model.cleanFont({ format: 'fontcraft.font', unitsPerEm: 99999, glyphs: {} });
  assert.equal(bad.unitsPerEm, 16384);
  assert.equal(Model.cleanFont({ format: 'fontcraft.font', glyphs: {}, source: { key: '' } }).source, null);
  assert.equal(Model.cleanFont({ format: 'fontcraft.font', glyphs: {}, source: 'x' }).source, null);
});

test('serializeFont round-trips designer, licence and the source link', () => {
  const font = Model.createFont({ family: 'Craft Serif' });
  font.designer = 'A Designer';
  font.licence = 'OFL-1.1';
  font.source = { key: 'k1', file: 'Source.ttf', format: 'truetype', glyphs: 10 };
  const back = Model.parseFont(Model.serializeFont(font));
  assert.equal(back.designer, 'A Designer');
  assert.equal(back.licence, 'OFL-1.1');
  assert.deepEqual(back.source, { key: 'k1', file: 'Source.ttf', format: 'truetype', glyphs: 10 });
});

test('parseFont returns null for broken or foreign text', () => {
  assert.equal(Model.parseFont('not json'), null);
  assert.equal(Model.parseFont('{}'), null);
  assert.equal(Model.parseFont(42), null);
  const minimal = Model.parseFont(JSON.stringify({ format: 'fontcraft.font' }));
  assert.equal(minimal.format, 'fontcraft.font');
  assert.equal(Object.keys(minimal.glyphs).length, 1);
});

test('cleanFont keeps the art layer apart from the outlines', () => {
  const font = Model.createFont({ family: 'Art test' });
  const glyph = Model.glyphFor(font, 65);
  glyph.contours.push(Model.rectangleContour(50, 0, 350, 700));
  const raw = JSON.parse(Model.serializeFont(font));
  raw.glyphs.A.art = {
    name: '  Ink  ',
    visible: false,
    line: 'follow',
    strokes: [
      { closed: true, points: [{ x: 10.4, y: 20.6 }, { x: 99999, y: -5 }, { x: 'bad', y: 1 }] },
      { closed: 'yes', points: [{ x: 1, y: 2 }] },
      { points: [{ x: 'no', y: 'no' }] },
      'bad stroke'
    ]
  };
  const clean = Model.cleanFont(raw);
  const art = clean.glyphs.A.art;
  assert.deepEqual(art, {
    name: 'Ink',
    visible: false,
    line: 'follow',
    strokes: [
      { closed: true, points: [{ x: 10, y: 21 }, { x: 16384, y: -5 }] },
      { closed: false, points: [{ x: 1, y: 2 }] }
    ]
  });
  assert.deepEqual(clean.glyphs.A.contours, glyph.contours);
  assert.deepEqual(clean.glyphs.B.contours, []);
  assert.equal('art' in clean.glyphs.B, false);
  do {
    var parsed = Model.parseFont(Model.serializeFont(raw));
    assert.deepEqual(parsed.glyphs.A.art, art);
    assert.deepEqual(parsed.glyphs.A.contours, glyph.contours);
  } while (false);
});

test('the art layer does not change the outlines or the bounds, and bad art is dropped', () => {
  const font = Model.createFont();
  const glyph = Model.glyphFor(font, 65);
  glyph.contours.push(Model.rectangleContour(50, 0, 350, 700));
  const raw = JSON.parse(Model.serializeFont(font));
  raw.glyphs.A.art = {
    name: '',
    visible: true,
    line: 'other',
    strokes: [{ closed: false, points: [{ x: -4000, y: 2400 }, { x: 50, y: 0 }] }]
  };
  const clean = Model.cleanFont(raw);
  assert.equal(clean.glyphs.A.art.name, 'Art');
  assert.equal(clean.glyphs.A.art.visible, true);
  assert.equal(clean.glyphs.A.art.line, 'shape');
  assert.deepEqual(clean.glyphs.A.contours, glyph.contours);
  assert.deepEqual(Model.glyphBounds(clean.glyphs.A), { xMin: 50, yMin: 0, xMax: 350, yMax: 700 });
  raw.glyphs.A.art = { strokes: [{ points: [{ x: 'no', y: 1 }] }, { points: [] }] };
  assert.equal('art' in Model.cleanFont(raw).glyphs.A, false);
  raw.glyphs.A.art = { strokes: 'none' };
  assert.equal('art' in Model.cleanFont(raw).glyphs.A, false);
  raw.glyphs.A.art = ['x'];
  assert.equal('art' in Model.cleanFont(raw).glyphs.A, false);
});

test('the art layer keeps an optional colour and drops a bad one', () => {
  const make = (color) => {
    const font = Model.createFont({ family: 'Art colour' });
    const glyph = Model.glyphFor(font, 65);
    glyph.contours.push(Model.rectangleContour(50, 0, 350, 700));
    const raw = JSON.parse(Model.serializeFont(font));
    raw.glyphs.A.art = { strokes: [{ points: [{ x: 10, y: 20 }, { x: 30, y: 40 }] }], color: color };
    const clean = Model.cleanFont(raw);
    assert.deepEqual(clean.glyphs.A.contours, glyph.contours);
    return clean.glyphs.A.art;
  };
  assert.equal(make('#B03A2E').color, '#b03a2e');
  assert.equal('color' in make('red'), false);
  assert.equal('color' in make('#12345'), false);
  assert.equal('color' in make(undefined), false);
});

test('font export never reads the art layer', () => {
  const TTF = require('../js/ttf.js');
  const Ufo = require('../js/ufo.js');
  const now = new Date(0);
  const plain = Model.createFont({ family: 'Export test' });
  Model.glyphFor(plain, 65).contours.push(Model.rectangleContour(50, 0, 350, 700));
  Model.glyphFor(plain, 66).contours.push(Model.rectangleContour(20, 100, 400, 600));
  const base = Model.parseFont(Model.serializeFont(plain));
  const withArt = Model.parseFont(Model.serializeFont(base));
  const without = Model.parseFont(Model.serializeFont(base));
  Model.glyphFor(withArt, 65).art = {
    name: 'Art', visible: true, line: 'follow',
    strokes: [{ closed: false, points: [{ x: 10, y: 10 }, { x: 300, y: 650 }, { x: 500, y: 900 }] }]
  };
  const a = TTF.buildTTF(without, { now: now });
  const b = TTF.buildTTF(withArt, { now: now });
  assert.deepEqual(Array.from(b), Array.from(a));
  assert.deepEqual(Ufo.toFiles(withArt), Ufo.toFiles(without));
});

test('cleanArt keeps filled strokes, the brush style and its settings', () => {
  const font = Model.createFont();
  const raw = JSON.parse(Model.serializeFont(font));
  raw.glyphs.A.art = {
    name: 'Art', visible: true, line: 'follow', style: 'brush',
    brush: { nib: 400, width: 12.6, thin: 0.333, flare: 120, curl: -5 },
    strokes: [
      { closed: true, fill: true, points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 }] },
      { closed: false, fill: 'yes', points: [{ x: 1, y: 2 }] }
    ]
  };
  const art = Model.cleanFont(raw).glyphs.A.art;
  assert.deepEqual(art, {
    name: 'Art', visible: true, line: 'follow', style: 'brush',
    brush: { nib: 180, width: 13, thin: 0.33, flare: 100, curl: 0 },
    strokes: [
      { closed: true, fill: true, points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 }] },
      { closed: false, points: [{ x: 1, y: 2 }] }
    ]
  });
  assert.deepEqual(Model.parseFont(Model.serializeFont(raw)).glyphs.A.art, art);
  // A brush layer with no brush settings gets the defaults; other styles are dropped.
  raw.glyphs.A.art.brush = { nib: 'x', width: -3, thin: 'y' };
  assert.deepEqual(Model.cleanFont(raw).glyphs.A.art.brush, { nib: 30, width: 10, thin: 0.2, flare: 0, curl: 0 });
  raw.glyphs.B.art = { style: 'sketch', brush: { nib: 10 }, strokes: [{ points: [{ x: 0, y: 0 }] }] };
  const b = Model.cleanFont(raw).glyphs.B.art;
  assert.equal('style' in b, false);
  assert.equal('brush' in b, false);
  assert.deepEqual(b.strokes, [{ closed: false, points: [{ x: 0, y: 0 }] }]);
});

test('cleanArt keeps the card style and its settings', () => {
  const font = Model.createFont();
  const raw = JSON.parse(Model.serializeFont(font));
  raw.glyphs.A.art = {
    name: 'Art', visible: true, line: 'shape', style: 'card',
    card: { pad: 999, radius: -20, border: 500, pattern: 'checks' },
    brush: { nib: 10 },
    strokes: [{ closed: true, fill: true, points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 }] }]
  };
  const art = Model.cleanFont(raw).glyphs.A.art;
  assert.deepEqual(art, {
    name: 'Art', visible: true, line: 'shape', style: 'card',
    card: { pad: 300, radius: 0, border: 80, pattern: 'checks' },
    strokes: [{ closed: true, fill: true, points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 }] }]
  });
  assert.deepEqual(Model.parseFont(Model.serializeFont(raw)).glyphs.A.art, art);
  // Bad card settings fall back to the defaults; a card layer keeps no brush.
  raw.glyphs.A.art.card = { pad: 'x', radius: 'x', border: 'y', pattern: 'stars' };
  assert.deepEqual(Model.cleanFont(raw).glyphs.A.art.card, { pad: 80, radius: 60, border: 24, pattern: 'stripes' });
  assert.equal('brush' in Model.cleanFont(raw).glyphs.A.art, false);
  raw.glyphs.B.art = { style: 'card', strokes: [{ points: [{ x: 1, y: 2 }] }] };
  assert.deepEqual(Model.cleanFont(raw).glyphs.B.art.card, { pad: 80, radius: 60, border: 24, pattern: 'stripes' });
  raw.glyphs.B.art.card = { pattern: 'none' };
  assert.equal(Model.cleanFont(raw).glyphs.B.art.card.pattern, 'none');
});
