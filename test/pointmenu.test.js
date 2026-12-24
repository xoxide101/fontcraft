const test = require('node:test');
const assert = require('node:assert/strict');
const PointMenu = require('../js/pointmenu.js');

const INFO = { smooth: false, shapes: 2, contours: 2, clipboard: false, glyph: true, name: 'A' };

function cmds(list) {
  return list.filter(function (r) { return !r.sep; }).map(function (r) { return r.cmd; });
}

function row(list, cmd) {
  return list.filter(function (r) { return r.cmd === cmd; })[0];
}

test('titles name the point, handle, anchor, outline or glyph that was hit', () => {
  assert.equal(PointMenu.title({ kind: 'node', contour: 0, node: 3 }, INFO), 'Point 4 · outline 1');
  assert.equal(PointMenu.title({ kind: 'handle', contour: 1, node: 0 }, INFO), 'Handle 1 · outline 2');
  assert.equal(PointMenu.title({ kind: 'anchor', contour: 1 }, INFO), 'Shape 2 · anchor');
  assert.equal(PointMenu.title({ kind: 'curve', contour: 0 }, INFO), 'Outline 1');
  assert.equal(PointMenu.title({ kind: 'shape', contour: 0 }, INFO), 'Shape 1');
  assert.equal(PointMenu.title({ kind: 'empty' }, INFO), 'Glyph A');
  assert.equal(PointMenu.title({ kind: 'empty' }, { name: '' }), 'Canvas');
  assert.equal(PointMenu.title({ kind: 'other' }, INFO), '');
  assert.deepEqual(PointMenu.KINDS, ['node', 'handle', 'anchor', 'curve', 'shape', 'empty']);
});

test('a point offers convert, delete, select shape, copy and delete shape', () => {
  const corner = PointMenu.items({ kind: 'node', contour: 0, node: 2 }, INFO);
  assert.deepEqual(cmds(corner), ['convert', 'delete-point', 'select-shape', 'copy-outline', 'delete-shape']);
  assert.equal(row(corner, 'convert').label, 'Convert to smooth');
  assert.equal(row(corner, 'delete-point').label, 'Delete point');
  assert.equal(row(corner, 'delete-point').key, 'Del');
  assert.equal(row(corner, 'convert').key, undefined, 'convert has no key: Shift+C picks the Convert tool');
  assert.equal(corner.filter(function (r) { return r.sep; }).length, 1);
  // A smooth point turns back into a corner.
  const smooth = PointMenu.items({ kind: 'node', contour: 0, node: 2 }, Object.assign({}, INFO, { smooth: true }));
  assert.equal(row(smooth, 'convert').label, 'Convert to corner');
  assert.equal(row(smooth, 'copy-outline').disabled, undefined);
  assert.equal(row(smooth, 'delete-point').disabled, undefined);
});

test('a handle offers its angle and length, delete, select shape, copy and delete shape', () => {
  const list = PointMenu.items({ kind: 'handle', contour: 1, node: 4 }, INFO);
  assert.deepEqual(cmds(list), ['handle-block', 'delete-point', 'select-shape', 'copy-outline', 'delete-shape']);
  assert.equal(row(list, 'handle-block').label, 'Set angle and length…');
  assert.equal(row(list, 'delete-point').label, 'Delete handle');
  assert.equal(row(list, 'convert'), undefined);
});

test('an anchor offers the shape commands and paste only when there is a clipboard', () => {
  const list = PointMenu.items({ kind: 'anchor', contour: 0 }, INFO);
  assert.deepEqual(cmds(list), ['select-shape', 'reverse', 'simplify', 'merge', 'copy-outline', 'paste-outline', 'delete-shape']);
  assert.equal(row(list, 'merge').disabled, false);
  assert.equal(row(list, 'paste-outline').disabled, true);
  const clip = PointMenu.items({ kind: 'anchor', contour: 0 }, Object.assign({}, INFO, { clipboard: true }));
  assert.equal(row(clip, 'paste-outline').disabled, false);
  const single = PointMenu.items({ kind: 'anchor', contour: 0 }, Object.assign({}, INFO, { shapes: 1, contours: 1 }));
  assert.equal(row(single, 'merge').disabled, true, 'Remove overlap needs two shapes');
});

test('an outline offers Add point here first; the inside of a shape offers the shape commands', () => {
  const curve = PointMenu.items({ kind: 'curve', contour: 0 }, INFO);
  assert.deepEqual(cmds(curve), ['add-point', 'select-shape', 'copy-outline', 'delete-shape']);
  assert.equal(curve[0].cmd, 'add-point');
  assert.equal(curve[0].label, 'Add point here');
  const shape = PointMenu.items({ kind: 'shape', contour: 0 }, Object.assign({}, INFO, { clipboard: true }));
  assert.deepEqual(cmds(shape), ['select-shape', 'copy-outline', 'paste-outline', 'delete-shape']);
  assert.equal(row(shape, 'paste-outline').disabled, false);
});

test('empty canvas offers fit, zoom and the outline clipboard commands', () => {
  const plain = PointMenu.items({ kind: 'empty' }, INFO);
  assert.deepEqual(cmds(plain), ['fit', 'zoom-in', 'zoom-out', 'paste-outline', 'copy-outline']);
  assert.equal(row(plain, 'fit').key, 'F');
  assert.equal(row(plain, 'zoom-in').key, 'Ctrl++');
  assert.equal(row(plain, 'zoom-out').key, 'Ctrl+−');
  assert.equal(row(plain, 'paste-outline').disabled, true);
  assert.equal(row(plain, 'copy-outline').disabled, false);
  const withClip = PointMenu.items({ kind: 'empty' }, Object.assign({}, INFO, { clipboard: true }));
  assert.equal(row(withClip, 'paste-outline').disabled, false);
  const empty = PointMenu.items({ kind: 'empty' }, { glyph: false, clipboard: true, contours: 0, name: '' });
  assert.equal(row(empty, 'paste-outline').disabled, true, 'no editable glyph to paste into');
  assert.equal(row(empty, 'copy-outline').disabled, true, 'no outlines to copy');
});

test('every row has a known command and a label, and an unknown hit gives an empty menu', () => {
  const hits = [];
  for (const kind of PointMenu.KINDS) {
    for (const contour of [0, 1]) {
      for (const node of [0, 2]) hits.push({ kind: kind, contour: contour, node: node });
    }
  }
  const infos = [INFO, Object.assign({}, INFO, { clipboard: true, shapes: 1, contours: 1, smooth: true }), { glyph: false, clipboard: false, contours: 0, name: '' }];
  let count = 0;
  for (const hit of hits) {
    for (const info of infos) {
      const list = PointMenu.items(hit, info);
      assert.ok(list.length > 0, hit.kind);
      assert.equal(list[0].sep, undefined, hit.kind + ' starts with a row');
      assert.equal(list[list.length - 1].sep, undefined, hit.kind + ' ends with a row');
      assert.equal(list.some(function (r, i) { return r.sep && i > 0 && list[i - 1].sep; }), false, 'no double separator');
      for (const r of list) {
        if (r.sep) continue;
        count++;
        assert.ok(PointMenu.COMMANDS.indexOf(r.cmd) >= 0, 'unknown command ' + r.cmd);
        assert.equal(typeof r.label, 'string');
        assert.ok(r.label.length > 2, r.cmd + ' label');
        assert.equal(typeof r.disabled === 'undefined' || typeof r.disabled === 'boolean', true, r.cmd + ' disabled is a boolean');
      }
    }
  }
  assert.ok(count > 300, 'rows checked ' + count);
  assert.deepEqual(PointMenu.items(null, null), []);
  assert.deepEqual(PointMenu.items({ kind: 'other' }, INFO), []);
  assert.deepEqual(PointMenu.items(), []);
  assert.equal(new Set(PointMenu.COMMANDS).size, PointMenu.COMMANDS.length);
});
