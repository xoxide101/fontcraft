'use strict';
/* Build 38: preview sheet layout (js/sheets.js). */
const test = require('node:test');
const assert = require('node:assert/strict');
const Sheets = require('../js/sheets.js');

test('cleanSizes reads a list, clamps to 4..255, sorts, removes repeats and falls back', () => {
  assert.deepEqual(Sheets.cleanSizes('12, 4, 8pt 12 300 2 8'), [4, 8, 12, 255]);
  assert.deepEqual(Sheets.cleanSizes([255, 4]), [4, 255]);
  assert.deepEqual(Sheets.cleanSizes('abc, , -3'), Sheets.SIZES);
  assert.deepEqual(Sheets.cleanSizes(''), Sheets.SIZES);
  assert.deepEqual(Sheets.cleanSizes(null), Sheets.SIZES);
  assert.deepEqual(Sheets.SIZES, [4, 5, 6, 8, 10, 12, 16, 24, 36, 48, 72, 96, 120, 144, 180, 216, 255]);
  const many = Array.from({ length: 60 }, (_, i) => i + 4);
  assert.equal(Sheets.cleanSizes(many).length, Sheets.MAX_SIZES);
});

test('cleanDpi and cleanRes clamp to their ranges and use the defaults', () => {
  assert.equal(Sheets.cleanDpi(150), 150);
  assert.equal(Sheets.cleanDpi(10), 36);
  assert.equal(Sheets.cleanDpi(9999), 1200);
  assert.equal(Sheets.cleanDpi('bad'), 150);
  assert.equal(Sheets.cleanRes(4), 4);
  assert.equal(Sheets.cleanRes(255), 255);
  assert.equal(Sheets.cleanRes(1), 4);
  assert.equal(Sheets.cleanRes(999), 255);
  assert.equal(Sheets.cleanRes('x'), 96);
  assert.deepEqual(Sheets.DPIS, [72, 96, 150, 300, 600]);
});

test('cleanSample keeps one line and falls back to the sample text', () => {
  assert.equal(Sheets.cleanSample('  Hello   world\n '), 'Hello world');
  assert.equal(Sheets.cleanSample('   '), Sheets.SAMPLE);
  assert.equal(Sheets.cleanSample('x'.repeat(200)).length, 80);
});

test('pagePx is US Letter at every DPI', () => {
  assert.deepEqual(Sheets.pagePx(72), { w: 612, h: 792 });
  assert.deepEqual(Sheets.pagePx(150), { w: 1275, h: 1650 });
  assert.deepEqual(Sheets.pagePx(300), { w: 2550, h: 3300 });
  assert.deepEqual(Sheets.pagePx(600), { w: 5100, h: 6600 });
});

test('workSize scales a picture from under 5 percent up to 255 percent and caps the long side', () => {
  assert.deepEqual(Sheets.workSize(600, 800, 255, 2048), { width: 1530, height: 2040, k: 2.55 });
  assert.deepEqual(Sheets.workSize(600, 800, 100, 2048), { width: 600, height: 800, k: 1 });
  assert.deepEqual(Sheets.workSize(100, 100, 4, 2048), { width: 4, height: 4, k: 0.04 });
  assert.deepEqual(Sheets.workSize(100, 100, 1, 2048), { width: 1, height: 1, k: 0.01 });
  assert.deepEqual(Sheets.workSize(100, 100, 255, 2048), { width: 255, height: 255, k: 2.55 });
  assert.deepEqual(Sheets.workSize(4000, 2000, 100, 2048), { width: 2048, height: 1024, k: 0.512 });
  assert.deepEqual(Sheets.workSize(1024, 512, undefined, 512), { width: 512, height: 256, k: 0.5 });
  assert.deepEqual(Sheets.workSize(100, 100, undefined, 512), { width: 100, height: 100, k: 1 });
  assert.equal(Sheets.workSize(0, 100, 100, 2048), null);
});

test('the default plan puts all 17 sizes on pages, inside the margins, largest at 255 pt', () => {
  const p = Sheets.plan({ family: 'Vegan Style Personal Use', style: 'Regular', cps: [65, 66, 67] });
  assert.equal(p.dpi, 150);
  assert.equal(p.res, 96);
  assert.equal(p.sample, Sheets.SAMPLE);
  const sizePages = p.pages.filter((x) => x.kind === 'sizes');
  assert.ok(sizePages.length >= 2);
  const rows = sizePages.flatMap((x) => x.rows);
  assert.deepEqual(rows.map((r) => r.size), Sheets.SIZES);
  sizePages.forEach((page) => {
    page.rows.forEach((row) => {
      assert.ok(row.top >= 36 + 30, 'row starts under the header');
      assert.ok(row.top + row.height <= 792 - 36 + 0.001, 'row ends above the bottom margin: ' + row.size);
      assert.ok(row.baseline > row.top && row.baseline < row.top + row.height);
      assert.equal(row.text, Sheets.SAMPLE);
    });
    for (let i = 1; i < page.rows.length; i++) assert.ok(page.rows[i].top >= page.rows[i - 1].top + page.rows[i - 1].height - 0.001);
  });
  assert.equal(rows[rows.length - 1].size, 255);
  const map = p.pages.filter((x) => x.kind === 'map');
  assert.equal(map.length, 1);
  assert.deepEqual(map[0].cells.map((c) => c.cp), [65, 66, 67]);
  assert.equal(map[0].cells[0].ch, 'A');
  p.pages.forEach((page, i) => { assert.equal(page.number, i + 1); assert.equal(page.count, p.pages.length); });
});

test('the plan can choose sizes pages or map pages, and keeps custom sizes', () => {
  const both = Sheets.plan({ sizes: '4, 255', include: { sizes: true, map: false }, cps: [65, 66] });
  assert.deepEqual(both.pages.map((x) => x.kind), ['sizes']);
  assert.deepEqual(both.pages[0].rows.map((r) => r.size), [4, 255]);
  assert.equal(both.mapShown, 0);

  const mapOnly = Sheets.plan({ include: { sizes: false, map: true }, cps: [97, 98] });
  assert.deepEqual(mapOnly.pages.map((x) => x.kind), ['map']);
  assert.equal(mapOnly.pages[0].cells[1].ch, 'b');

  const none = Sheets.plan({ include: { sizes: false, map: false }, cps: [65] });
  assert.equal(none.pages.length, 0);
});

test('the character map puts 64 characters on a page and stops at 8 pages', () => {
  assert.equal(Sheets.MAP_COLS * Sheets.MAP_ROWS, 64);
  const cps = Array.from({ length: 600 }, (_, i) => 33 + i);
  const p = Sheets.plan({ include: { sizes: false, map: true }, cps: cps });
  assert.equal(p.pages.length, Sheets.MAX_MAP_PAGES);
  assert.equal(p.pages[0].cells.length, 64);
  assert.equal(p.mapTotal, 600);
  assert.equal(p.mapShown, 64 * Sheets.MAX_MAP_PAGES);
  const first = p.pages[0].cells[0];
  const last = p.pages[0].cells[63];
  assert.equal(first.col, 0);
  assert.equal(first.row, 0);
  assert.equal(last.col, 7);
  assert.equal(last.row, 7);
  assert.ok(last.y > first.y);
  const c = Sheets.mapCell(1, 2);
  assert.equal(c.x, 36 + (612 - 72) / 8);
  assert.ok(c.y > 36 + 30 && c.y + c.h <= 792 - 36 + 0.001);
  assert.equal(first.x, Sheets.mapCell(0, 0).x);
  assert.equal(first.y, Sheets.mapCell(0, 0).y);
  assert.equal(Sheets.mapLabel(65), 'U+0041');
  assert.equal(Sheets.mapLabel(0x1f600), 'U+1F600');
});

test('rowHeight covers the sample and summary names the settings', () => {
  assert.ok(Sheets.rowHeight(255) > 255);
  assert.ok(Sheets.rowHeight(4) < Sheets.rowHeight(5));
  const p = Sheets.plan({ family: 'Demo', style: 'Bold', sizes: '4, 12, 255', dpi: 300, res: 4, sample: 'Hi', cps: [65] });
  const s = Sheets.summary(p, 120, 1000);
  assert.ok(s.includes('120 glyphs'));
  assert.ok(s.includes('1000 units per em'));
  assert.ok(s.includes('3 sizes (4–255 pt)'));
  assert.ok(s.includes('300 DPI'));
  assert.ok(s.includes('preview 4 px/em'));
  assert.equal(Sheets.labelOf(255), '255 pt');
  assert.equal(Sheets.plan({ sizes: '12', dpi: 20, res: 999, sample: ' ' }).res, 255);
  assert.equal(Sheets.plan({ sizes: '12', dpi: 5000 }).dpi, 1200);
});
