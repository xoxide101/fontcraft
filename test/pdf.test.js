'use strict';
/* Build 38: preview PDF writer (js/pdf.js). */
const test = require('node:test');
const assert = require('node:assert/strict');
const PDF = require('../js/pdf.js');

const text = (bytes) => Buffer.from(bytes).toString('latin1');

function fakeJpeg(n, fill) {
  const b = new Uint8Array(n || 16);
  b[0] = 0xff; b[1] = 0xd8; b[2] = fill || 0x11; b[3] = 0xff; b[4] = 0xd9;
  return b;
}

test('pageSize keeps US Letter at every DPI', () => {
  assert.deepEqual(PDF.pageSize(612, 792, 72), { w: 612, h: 792 });
  assert.deepEqual(PDF.pageSize(1275, 1650, 150), { w: 612, h: 792 });
  assert.deepEqual(PDF.pageSize(2550, 3300, 300), { w: 612, h: 792 });
  assert.deepEqual(PDF.pageSize(5100, 6600, 600), { w: 612, h: 792 });
  assert.deepEqual(PDF.pageSize(100, 100), { w: 100, h: 100 });
  assert.deepEqual(PDF.pageSize(0, 100, 150), { w: 612, h: 792 });
});

test('cleanText keeps ASCII only and escapes PDF string characters', () => {
  assert.equal(PDF.cleanText('Caf\u00e9 (Bold) \\(x\\)'), 'Caf (Bold) \\(x\\)');
  assert.equal(PDF.cleanText(null), '');
  assert.equal(PDF.cleanText('abcdef', 3), 'abc');
});

test('build writes a one-page PDF with a DCTDecode image at the DPI page size', () => {
  const jpeg = fakeJpeg(32, 0x42);
  const out = PDF.build([{ jpeg: jpeg, width: 1275, height: 1650, dpi: 150 }], { title: 'My Font Regular preview', author: 'Me' });
  assert.ok(out instanceof Uint8Array);
  const s = text(out);
  assert.ok(s.startsWith('%PDF-1.4\n'));
  assert.ok(s.endsWith('%%EOF\n'));
  assert.ok(s.includes('/Type /Catalog'));
  assert.ok(s.includes('/Type /Pages /Kids [4 0 R] /Count 1'));
  assert.ok(s.includes('/MediaBox [0 0 612 792]'));
  assert.ok(s.includes('/Filter /DCTDecode'));
  assert.ok(s.includes('/Width 1275 /Height 1650'));
  assert.ok(s.includes('/Title (My Font Regular preview)'));
  assert.ok(s.includes('/Author (Me)'));
  assert.ok(s.includes('/Producer (FontCraft PDF writer)'));
  assert.ok(s.includes('1 0 0 1 0 0 cm'.replace('1 0 0 1 0 0', '612 0 0 792')) || s.includes('612 0 0 792 0 0 cm'));
  // The JPEG bytes are stored unchanged in the image object stream.
  assert.ok(Buffer.from(out).includes(Buffer.from(jpeg)));
  // startxref points at the xref table, and each xref entry points at its object.
  const m = s.match(/startxref\n(\d+)\n%%EOF\n$/);
  assert.ok(m);
  const xrefAt = Number(m[1]);
  assert.equal(s.slice(xrefAt, xrefAt + 4), 'xref');
  const lines = s.slice(xrefAt).split('\n');
  assert.equal(lines[1], '0 7');
  for (let n = 1; n <= 6; n++) {
    const off = Number(lines[2 + n].slice(0, 10));
    assert.ok(s.startsWith(n + ' 0 obj', off), 'object ' + n);
  }
});

test('build writes several pages and stops at the last page', () => {
  const pages = [1, 2, 3].map((n) => ({ jpeg: fakeJpeg(24, n), width: 510, height: 660, dpi: 60 }));
  const out = PDF.build(pages, { title: 'Three', date: new Date(2026, 11, 25, 9, 8, 7) });
  const s = text(out);
  assert.ok(s.includes('/Count 3'));
  assert.ok(s.includes('/Kids [4 0 R 7 0 R 10 0 R]'));
  assert.ok(s.includes('/CreationDate (D:20261225090807)'));
  assert.equal((s.match(/\/Type \/Page \//g) || []).length, 3);
  assert.equal((s.match(/\/Filter \/DCTDecode/g) || []).length, 3);
  assert.ok(s.includes('/MediaBox [0 0 612 792]'));
  assert.equal((s.match(/%%EOF/g) || []).length, 1);
  // Info is the last numbered object before the xref: object count is 3 + 3 pages + 1.
  assert.ok(s.includes('\nendobj\nxref\n0 13\n'));
});

test('build rejects empty or bad pages and skips pages without a picture', () => {
  assert.throws(() => PDF.build([], {}), /at least one page/);
  assert.throws(() => PDF.build(null), /at least one page/);
  const out = PDF.build([{ jpeg: new Uint8Array(0), width: 10, height: 10, dpi: 72 }, { jpeg: fakeJpeg(8), width: 20, height: 20, dpi: 72 }]);
  assert.ok(text(out).includes('/Count 1'));
});
