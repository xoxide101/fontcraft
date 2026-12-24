const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Icons = require('../js/icons.js');

const ROOT = path.join(__dirname, '..');

test('every icon is a small 16 x 16 line drawing', () => {
  assert.equal(Icons.SIZE, 16);
  assert.ok(Icons.NAMES.length >= 40, 'icons ' + Icons.NAMES.length);
  for (const name of Icons.NAMES) {
    const body = Icons.ICONS[name];
    assert.equal(typeof body, 'string', name);
    assert.ok(body.length > 12, name + ' too short');
    assert.ok(/^<(path|rect|circle|ellipse|line|polyline|polygon)[\s>]/.test(body), name + ' starts with a shape');
    assert.equal(/<script|on[a-z]+=|href=/.test(body), false, name + ' is plain markup');
    const open = (body.match(/<(path|rect|circle)\b/g) || []).length;
    assert.ok(open >= 1 && open <= 12, name + ' shapes ' + open);
  }
});

test('svg wraps an icon with the button classes and returns nothing for an unknown name', () => {
  const s = Icons.svg('brush');
  assert.ok(s.startsWith('<svg class="btn-ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">'));
  assert.ok(s.endsWith('</svg>'));
  assert.ok(s.indexOf(Icons.ICONS.brush) > 0);
  assert.ok(Icons.svg('trash', 'other').startsWith('<svg class="other"'));
  assert.equal(Icons.svg('nope'), '');
  assert.equal(Icons.svg(''), '');
  assert.equal(Icons.svg(), '');
});

test('apply is safe without a DOM and does nothing for an empty root', () => {
  assert.equal(Icons.apply(), 0);
  assert.equal(Icons.apply({}), 0);
  let calls = 0;
  const fake = {
    querySelectorAll: function () {
      return [
        { getAttribute: function () { return 'brush'; }, querySelector: function () { return null; }, insertAdjacentHTML: function (where, html) { calls++; assert.equal(where, 'afterbegin'); assert.ok(html.indexOf('btn-ico') > 0); } },
        { getAttribute: function () { return 'nope'; }, querySelector: function () { return null; }, insertAdjacentHTML: function () { calls += 100; } },
        { getAttribute: function () { return 'trash'; }, querySelector: function () { return {}; }, insertAdjacentHTML: function () { calls += 100; } }
      ];
    }
  };
  assert.equal(Icons.apply(fake), 1);
  assert.equal(calls, 1);
});

test('every data-ico button in index.html has an icon, and icons.js loads before app.js', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const used = Array.from(html.matchAll(/data-ico="([a-z0-9-]+)"/g), function (m) { return m[1]; });
  assert.ok(used.length >= 55, 'buttons with data-ico ' + used.length);
  for (const name of used) assert.ok(Icons.ICONS[name], 'missing icon for data-ico="' + name + '"');
  for (const name of ['add-char-btn', 'imgfont-btn', 'import-font-btn', 'library-btn', 'preview-btn', 'spacing-btn', 'transform-btn', 'validate-btn', 'export-ttf-btn', 'export-ufo-btn', 'send-btn', 'layer-apply', 'layer-remove', 'layer-brush', 'layer-card', 'merge-btn', 'flip-h-btn', 'trace-btn', 'copy-source-btn']) {
    assert.ok(new RegExp('id="' + name + '"[^>]*data-ico=').test(html), name + ' has an icon');
  }
  for (const name of ['select', 'pen', 'curve', 'add', 'convert', 'delete', 'shape', 'erase']) {
    assert.ok(new RegExp('data-tool="' + name + '"[^>]*data-ico=').test(html), 'tool ' + name + ' has an icon');
  }
  const iconsAt = html.indexOf('<script src="js/icons.js?v=1"></script>');
  const menuAt = html.indexOf('<script src="js/pointmenu.js?v=1"></script>');
  const appAt = html.indexOf('<script src="js/app.js?');
  assert.ok(iconsAt > 0, 'icons.js script tag');
  assert.ok(menuAt > 0, 'pointmenu.js script tag');
  assert.ok(appAt > 0 && iconsAt < appAt && menuAt < appAt, 'both load before app.js');
});
