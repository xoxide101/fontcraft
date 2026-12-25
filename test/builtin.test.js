'use strict';
/* Build 23: built-in default fonts (js/builtin.js and js/builtin/*.js).
 * Build 37: Vegan Style Personal Use joins the catalogue with its own source
 * and licence; every font has its own bytes and sha256. */
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Builtin = require('../js/builtin.js');
const Sfnt = require('../js/sfnt.js');

test('the catalogue lists the Hack styles and Vegan Style with bytes and sha256', () => {
  assert.equal(Builtin.FONTS.length, 5);
  assert.deepEqual(Builtin.FONTS.map(f => f.id), ['hack-regular', 'hack-bold', 'hack-italic', 'hack-bolditalic', 'vegan-style']);
  assert.deepEqual(Builtin.FONTS.map(f => f.family), ['Hack', 'Hack', 'Hack', 'Hack', 'Vegan Style Personal Use']);
  assert.deepEqual(Builtin.FONTS.map(f => f.style), ['Regular', 'Bold', 'Italic', 'Bold Italic', 'Regular']);
  assert.equal(Builtin.find('hack-regular').family, 'Hack');
  assert.equal(Builtin.find('vegan-style').fileBase, 'VeganStylePersonalUse-5Y58.ttf');
  assert.equal(Builtin.find('nope'), null);
  assert.equal(Builtin.label(Builtin.find('hack-bold')), 'Hack Bold');
  assert.equal(Builtin.label(Builtin.find('vegan-style')), 'Vegan Style Personal Use Regular');
  assert.equal(Builtin.label(null), '');
  for (const f of Builtin.FONTS) {
    const bytes = Builtin.loadSync(f.id);
    assert.equal(bytes.length, f.bytes);
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), f.sha256);
  }
});

test('each font keeps its own source and licence', () => {
  assert.equal(Builtin.SOURCE.licence, 'MIT');
  const hack = Builtin.find('hack-regular');
  const vegan = Builtin.find('vegan-style');
  assert.equal(Builtin.sourceOf(hack), Builtin.SOURCE);
  assert.equal(Builtin.sourceOf(null), Builtin.SOURCE);
  assert.equal(Builtin.licenceOf(hack), 'MIT');
  assert.equal(Builtin.licenceOf(null), 'MIT');
  assert.equal(Builtin.licenceOf(vegan), 'Personal use only');
  assert.equal(Builtin.sourceOf(vegan).name, 'Billy Argel Fonts');
  assert.equal(Builtin.sourceOf(vegan).site, 'billyargel.com');
  assert.equal(Builtin.sourceOf(vegan).url, 'https://www.billyargel.com');
  assert.equal(Builtin.sourceOf(vegan).licence, 'Personal use only');
  assert.equal(Builtin.sourceText(hack),
    'Source: github.com/' + Builtin.SOURCE.repo + ' at commit ' + Builtin.SOURCE.commit.slice(0, 7) +
    ' \u00b7 MIT licence (' + Builtin.SOURCE.copyright + ').');
  const text = Builtin.sourceText(vegan);
  assert.match(text, /^Source: Billy Argel Fonts \u00b7 billyargel\.com \u00b7 Personal use only \(Copyright \(c\) 2018 by Billy Argel\. All rights reserved\.\)\./);
  assert.match(text, /Free for personal use only; commercial use needs a licence from Billy Argel\./);
  assert.match(text, /The font file stays intact; terms in js\/builtin\/licenses\/vegan-style-terms\.txt\./);
  assert.match(text, /Page: https:\/\/www\.fontspace\.com\/vegan-style-font-f29878\./);
  assert.match(Builtin.sourceText(null), /MIT licence/);
});

test('Hack Regular parses as a TrueType font with letters, digits and shapes', () => {
  const sfnt = Sfnt.parse(Builtin.loadSync('hack-regular'));
  assert.equal(sfnt.family, 'Hack');
  assert.equal(sfnt.style, 'Regular');
  assert.equal(sfnt.outline, 'truetype');
  assert.equal(sfnt.unitsPerEm, 2048);
  assert.ok(sfnt.glyphCount > 1500);
  for (const ch of 'AZaz09{}') assert.ok(sfnt.hasCp(ch.codePointAt(0)), ch);
  assert.ok(sfnt.codepoints().includes(0x2500)); // box drawing, a Hack extra
  const gid = sfnt.gidForCp(65);
  const contours = sfnt.contours(gid);
  assert.ok(contours.length >= 2);
  assert.ok(contours[0].length >= 4);
  assert.ok(sfnt.advance(gid) > 0);
});

test('Vegan Style parses as a TrueType font with letters, digits and vector nodes', () => {
  const bytes = Builtin.loadSync('vegan-style');
  const sfnt = Sfnt.parse(bytes);
  assert.equal(sfnt.family, 'Vegan Style Personal Use');
  assert.equal(sfnt.style, 'Regular');
  assert.equal(sfnt.outline, 'truetype');
  assert.equal(sfnt.unitsPerEm, 1000);
  assert.equal(sfnt.glyphCount, 284);
  assert.equal(sfnt.ascender, 750);
  assert.equal(sfnt.descender, -250);
  // Basic Latin here is space, backtick, digits and the letters (no { } ! ?).
  for (const ch of 'AZaz09`') assert.ok(sfnt.hasCp(ch.codePointAt(0)), ch);
  assert.equal(sfnt.hasCp(123), false);
  // A: two vector shapes, 120 nodes, advance 1301; the swash reaches x 1745,
  // past the right side of the font box (1000 + 100).
  const gid = sfnt.gidForCp(65);
  assert.equal(gid, 27);
  const contours = sfnt.contours(gid);
  assert.equal(contours.length, 2);
  assert.equal(contours.reduce((n, c) => n + c.length, 0), 120);
  assert.equal(sfnt.advance(gid), 1301);
  assert.ok(contours.some(c => c.some(n => n.x > 1100)));
  assert.ok(contours.every(c => c.every(n => Number.isFinite(n.x) && Number.isFinite(n.y) && n.on === true || n.on === false)));
  // The font's own digits: U+0030..U+0039 all map to the same kind of glyph
  // (gid 274..283, 127 shapes, 2975 points). That is in the font data; the
  // parser keeps the exact nodes of each glyph.
  for (let d = 0; d < 10; d++) {
    const dg = sfnt.gidForCp(48 + d);
    assert.equal(dg, 274 + d);
    const dc = sfnt.contours(dg);
    assert.equal(dc.length, 127);
    assert.equal(dc.reduce((n, c) => n + c.length, 0), 2975);
  }
  assert.deepEqual(sfnt.contours(sfnt.gidForCp(48)), sfnt.contours(sfnt.gidForCp(57)));
  // The terms file travels with the built-in font data, verbatim.
  const terms = fs.readFileSync(path.join(__dirname, '..', 'js', 'builtin', 'licenses', 'vegan-style-terms.txt'), 'utf8');
  assert.match(terms, /Billy Argel Fonts\./);
  assert.match(terms, /Free for personal use only\./);
  assert.match(terms, /billyargel@gmail\.com/);
  assert.match(terms, /billyargel\.com/);
});

test('load (a Promise) returns the same bytes as loadSync for every font', async () => {
  for (const f of Builtin.FONTS) {
    const bytes = await Builtin.load(f.id);
    const sync = Builtin.loadSync(f.id);
    assert.equal(bytes.length, f.bytes);
    assert.deepEqual(Array.from(bytes.slice(0, 64)), Array.from(sync.slice(0, 64)));
    const sfnt = Sfnt.parse(bytes);
    assert.equal(sfnt.family, f.family);
    assert.equal(sfnt.style, f.style);
  }
});

test('decode reads base64; an unknown id is rejected', async () => {
  assert.deepEqual(Array.from(Builtin.decode('QUJD')), [65, 66, 67]);
  await assert.rejects(Builtin.load('nope'));
  assert.throws(() => Builtin.loadSync('nope'));
});
