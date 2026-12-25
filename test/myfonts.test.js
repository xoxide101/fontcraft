'use strict';
/* Build 37: My fonts rules (js/myfonts.js). */
const test = require('node:test');
const assert = require('node:assert/strict');
const MyFonts = require('../js/myfonts.js');
const Builtin = require('../js/builtin.js');
const Sfnt = require('../js/sfnt.js');

const BYTES = Builtin.loadSync('vegan-style');
const SFNT = Sfnt.parse(BYTES);

function rec(over) {
  return Object.assign(MyFonts.makeRecord('VeganStylePersonalUse-5Y58.ttf', BYTES, SFNT, 1000), over || {});
}

test('myfonts: database name, prefix, limits and file types', () => {
  assert.equal(MyFonts.DB_NAME, 'fontcraft.myfonts');
  assert.equal(MyFonts.DB_STORE, 'fonts');
  assert.equal(MyFonts.PREFIX, 'myfont:');
  assert.deepEqual(MyFonts.EXTENSIONS, ['ttf', 'otf', 'woff', 'woff2']);
  assert.equal(MyFonts.MAX_BYTES, 32 * 1024 * 1024);
  assert.ok(MyFonts.SAMPLE.includes('Handgloves'));
  assert.equal(MyFonts.idOf('abc'), 'myfont:abc');
  assert.equal(MyFonts.idOf(null), 'myfont:');
  assert.equal(MyFonts.isId('myfont:abc'), true);
  assert.equal(MyFonts.isId('hack-regular'), false);
  assert.equal(MyFonts.isId(''), false);
  assert.equal(MyFonts.isId(null), false);
  assert.equal(MyFonts.keyOf('myfont:abc'), 'abc');
  assert.equal(MyFonts.keyOf('hack-regular'), '');
  assert.equal(MyFonts.keyOf('myfont:'), '');
});

test('myfonts: accepts only font file names', () => {
  for (const name of ['a.ttf', 'A.TTF', 'b.otf', 'c.woff', 'd.woff2', 'dir/My Font.otf']) assert.equal(MyFonts.accepts(name), true, name);
  for (const name of ['font.ttc', 'font.otc', 'font.svg', 'font.png', 'font', '.ttf', '', null, undefined, 42]) assert.equal(MyFonts.accepts(name), false, String(name));
  assert.equal(MyFonts.extension('My.Font.Bold.OTF'), 'otf');
  assert.equal(MyFonts.extension('noext'), '');
});

test('myfonts: makeRecord keeps the whole sfnt file and its facts', () => {
  const r = rec();
  assert.equal(r.key, SFNT.key);
  assert.equal(r.name, 'VeganStylePersonalUse-5Y58.ttf');
  assert.equal(r.family, 'Vegan Style Personal Use');
  assert.equal(r.style, 'Regular');
  assert.equal(r.format, 'truetype');
  assert.equal(r.glyphs, 284);
  assert.equal(r.upm, 1000);
  assert.equal(r.size, 196432);
  assert.equal(r.size, BYTES.length);
  assert.equal(r.added, 1000);
  assert.ok(r.bytes instanceof ArrayBuffer);
  assert.equal(r.bytes.byteLength, BYTES.length);
  assert.deepEqual(Array.from(new Uint8Array(r.bytes).slice(0, 16)), Array.from(BYTES.slice(0, 16)));
  // Bytes taken from a view with an offset are copied exactly.
  const padded = new Uint8Array(BYTES.length + 4);
  padded.set(BYTES, 2);
  const view = MyFonts.makeRecord('x.ttf', padded.subarray(2, 2 + BYTES.length), SFNT, 5);
  assert.equal(view.size, BYTES.length);
  assert.equal(view.bytes.byteLength, BYTES.length);
  assert.equal(new Uint8Array(view.bytes)[0], BYTES[0]);
  assert.equal(new Uint8Array(view.bytes)[BYTES.length - 1], BYTES[BYTES.length - 1]);
  // A CFF font and a name with spaces.
  const cff = MyFonts.makeRecord('  My Font.otf ', BYTES, { key: 'k2', family: 'F', style: 'Italic', outline: 'cff', glyphCount: 10, unitsPerEm: 1000 }, 7);
  assert.equal(cff.name, 'My Font.otf');
  assert.equal(cff.format, 'cff');
  assert.equal(cff.added, 7);
  const before = Date.now();
  const now = MyFonts.makeRecord('', BYTES, SFNT);
  assert.equal(now.name, 'font');
  assert.ok(now.added >= before && now.added <= Date.now());
  // Refusals.
  assert.throws(() => MyFonts.makeRecord('a.ttf', new Uint8Array(4), SFNT), /no data/);
  assert.throws(() => MyFonts.makeRecord('a.ttf', { byteLength: MyFonts.MAX_BYTES + 1 }, SFNT), /larger than 32 MB/);
  assert.throws(() => MyFonts.makeRecord('a.ttf', BYTES, {}), /cannot be read/);
  assert.throws(() => MyFonts.makeRecord('a.ttf', BYTES, null), /cannot be read/);
});

test('myfonts: labels, meta and kind names', () => {
  assert.equal(MyFonts.label(rec()), 'Vegan Style Personal Use Regular');
  assert.equal(MyFonts.label({ family: 'Only Family', style: '' }), 'Only Family');
  assert.equal(MyFonts.label({ family: '', style: '', name: 'file.ttf' }), 'file.ttf');
  assert.equal(MyFonts.label({}), 'Font');
  assert.equal(MyFonts.label(null), '');
  assert.equal(MyFonts.kindName('truetype'), 'TrueType');
  assert.equal(MyFonts.kindName('cff'), 'OpenType (CFF)');
  assert.equal(MyFonts.kb(196432), '192 KB');
  assert.equal(MyFonts.kb(500), '1 KB');
  assert.equal(MyFonts.kb(0), '1 KB');
  assert.equal(MyFonts.kb(2 * 1024 * 1024), '2 MB');
  assert.equal(MyFonts.kb(1536 * 1024), '1.5 MB');
  assert.equal(MyFonts.meta(rec()), '192 KB \u00b7 TrueType \u00b7 284 glyphs');
  assert.equal(MyFonts.meta({ size: 500, format: 'cff', glyphs: 0 }), '1 KB \u00b7 OpenType (CFF)');
  assert.equal(MyFonts.meta(null), '');
});

test('myfonts: clean keeps good records and drops bad ones', () => {
  const r = MyFonts.clean(rec({ key: ' k1 ', name: ' file.ttf ', family: ' F ', style: ' S ', extra: 'x' }));
  assert.equal(r.key, 'k1');
  assert.equal(r.name, 'file.ttf');
  assert.equal(r.family, 'F');
  assert.equal(r.style, 'S');
  assert.equal(r.format, 'truetype');
  assert.equal(r.extra, undefined);
  assert.ok(r.bytes instanceof ArrayBuffer);
  assert.equal(r.size, 196432);
  assert.equal(MyFonts.clean(null), null);
  assert.equal(MyFonts.clean('x'), null);
  const bytes = r.bytes;
  assert.equal(MyFonts.clean({ name: 'a.ttf', bytes: bytes }), null);
  assert.equal(MyFonts.clean({ key: ' ', name: 'a.ttf', bytes: bytes }), null);
  assert.equal(MyFonts.clean({ key: 'k', name: '', bytes: bytes }), null);
  assert.equal(MyFonts.clean({ key: 'k', name: 'a.ttf', bytes: null }), null);
  assert.equal(MyFonts.clean({ key: 'k', name: 'a.ttf', bytes: new Uint8Array(4) }), null);
  assert.equal(MyFonts.clean({ key: 'k', name: 'a.ttf', bytes: bytes, format: 'weird' }).format, 'truetype');
  assert.equal(MyFonts.clean({ key: 'k', name: 'a.ttf', bytes: bytes, format: 'cff' }).format, 'cff');
  const small = MyFonts.clean({ key: 'k', name: 'a.ttf', bytes: new Uint8Array(12) });
  assert.equal(small.format, 'truetype');
  assert.equal(small.family, '');
  assert.equal(small.style, '');
  assert.equal(small.upm, 1000);
  assert.equal(small.size, 12);
  assert.equal(small.glyphs, 0);
  assert.equal(small.added, 0);
  const list = MyFonts.cleanList([null, rec({ key: 'a', added: 1 }), { key: 'x' }, rec({ key: 'b', added: 2 })]);
  assert.deepEqual(list.map(x => x.key).sort(), ['a', 'b']);
  assert.deepEqual(MyFonts.cleanList(null), []);
  assert.deepEqual(MyFonts.cleanList('x'), []);
});

test('myfonts: sort puts the newest first, then by label', () => {
  const list = [
    rec({ key: 'old', added: 100, family: 'Old', style: 'Regular' }),
    rec({ key: 'z', added: 300, family: 'Zeta', style: 'Regular' }),
    rec({ key: 'a', added: 300, family: 'Alpha', style: 'Regular' }),
    null,
    rec({ key: 'mid', added: 200, family: 'Mid', style: 'Regular' })
  ];
  assert.deepEqual(MyFonts.sort(list).map(r => r.key), ['a', 'z', 'mid', 'old']);
  assert.deepEqual(MyFonts.sort(null), []);
  // The input list is not changed.
  assert.equal(list[0].key, 'old');
  assert.equal(list.length, 5);
});

test('myfonts: there is no local database in Node; the calls reject cleanly', async () => {
  await assert.rejects(MyFonts.list(), /no local database/);
  await assert.rejects(MyFonts.get('x'), /no local database/);
  await assert.rejects(MyFonts.put(rec()), /no local database/);
  await assert.rejects(MyFonts.remove('x'), /no local database/);
  await assert.rejects(MyFonts.put(null), /not a font record/);
});
