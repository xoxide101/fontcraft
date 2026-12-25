/* FontCraft — built-in default fonts (js/builtin.js).
 *
 * Fonts that live inside the app: no network link is needed. Each font is a
 * real TrueType file, stored as base64 in its own script (js/builtin/<id>.js)
 * and loaded only when it is used: Load (an editable project), Reference (a
 * ghost outline behind the canvas glyph) or QuickLook trials.
 *
 * FONTS: [{ id, family, style, file, fileBase, bytes, sha256, source? }] in
 * display order. `file` is the data script, `fileBase` is the name of the
 * font file (the source link name after Load), `bytes` is the TrueType file
 * size. `source` is the origin and licence of that font (Build 37); a font
 * without one uses SOURCE.
 * SOURCE: where the Hack files come from (repo, commit, licence, copyright).
 * find(id) -> the font entry, or null for an unknown id.
 * label(entry) -> 'Hack Regular'.
 * sourceOf(entry) -> the source record of one font (its own, else SOURCE).
 * licenceOf(entry) -> the licence name ('MIT', 'Personal use only').
 * sourceText(entry) -> the one-line source note of the dialog.
 * decode(base64) -> Uint8Array of the font file.
 * load(id) -> Promise<Uint8Array>: the font bytes. A script tag loads the
 *   data script in the browser; Node requires it.
 * loadSync(id) -> Uint8Array: the font bytes now (Node: the data script is
 *   required). Throws when the data is not there.
 *
 * Browser: window.FontCraftBuiltin. Node: require('./js/builtin.js').
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else root.FontCraftBuiltin = factory(root);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  const SOURCE = {
    repo: 'source-foundry/Hack',
    commit: 'a737c121cabb337fdfe655d8c7304729f351e30f',
    url: 'https://github.com/source-foundry/Hack',
    licence: 'MIT',
    copyright: 'Copyright 2018 Source Foundry Authors'
  };

  const FONTS = [
    {
      id: 'hack-regular',
      family: 'Hack',
      style: 'Regular',
      file: 'js/builtin/hack-regular.js',
      fileBase: 'Hack-Regular.ttf',
      bytes: 309408,
      sha256: '15f55cc0c85a2988d2b4b3a8cdb5d77fdfbaf319e1bb5309d725db9818fb7125'
    },
    {
      id: 'hack-bold',
      family: 'Hack',
      style: 'Bold',
      file: 'js/builtin/hack-bold.js',
      fileBase: 'Hack-Bold.ttf',
      bytes: 317628,
      sha256: '5bbf531eff7f8a0c2559c9a0656718e2828a012a9b1f60b5f54006d59a4de8d4'
    },
    {
      id: 'hack-italic',
      family: 'Hack',
      style: 'Italic',
      file: 'js/builtin/hack-italic.js',
      fileBase: 'Hack-Italic.ttf',
      bytes: 316156,
      sha256: '096fb67a2b85f3c866e9cb3e965b27c2c10b977315f4d3d7f095674be35091c1'
    },
    {
      id: 'hack-bolditalic',
      family: 'Hack',
      style: 'Bold Italic',
      file: 'js/builtin/hack-bolditalic.js',
      fileBase: 'Hack-BoldItalic.ttf',
      bytes: 322288,
      sha256: '64f74a079700b7dfe128551a1e28875d5ba980971e55f5e0f0596e37bdc6a6bc'
    },
    // Build 37: a font from outside the app, with its own licence. The file
    // is kept intact (bytes and sha256 are the original download).
    {
      id: 'vegan-style',
      family: 'Vegan Style Personal Use',
      style: 'Regular',
      file: 'js/builtin/vegan-style.js',
      fileBase: 'VeganStylePersonalUse-5Y58.ttf',
      bytes: 196432,
      sha256: '2085c78f711ee2ffe8efe16a766b34bdedbe5d01c492a6f7460f42947f511ed9',
      source: {
        name: 'Billy Argel Fonts',
        site: 'billyargel.com',
        page: 'https://www.fontspace.com/vegan-style-font-f29878',
        url: 'https://www.billyargel.com',
        licence: 'Personal use only',
        copyright: 'Copyright (c) 2018 by Billy Argel. All rights reserved.',
        note: 'Free for personal use only; commercial use needs a licence from Billy Argel. The font file stays intact; terms in js/builtin/licenses/vegan-style-terms.txt.'
      }
    }
  ];

  function find(id) {
    for (const entry of FONTS) {
      if (entry.id === id) return entry;
    }
    return null;
  }

  function label(entry) {
    return entry ? entry.family + ' ' + entry.style : '';
  }

  function sourceOf(entry) {
    return (entry && entry.source) || SOURCE;
  }

  function licenceOf(entry) {
    return sourceOf(entry).licence || '';
  }

  /* One line for the Default fonts dialog: where the font comes from and
   * under which licence (Build 37: each font has its own). */
  function sourceText(entry) {
    const s = sourceOf(entry);
    if (s.repo) {
      return 'Source: github.com/' + s.repo + ' at commit ' + String(s.commit).slice(0, 7) +
        ' \u00b7 ' + s.licence + ' licence (' + s.copyright + ').';
    }
    let text = 'Source: ' + s.name + ' \u00b7 ' + s.site + ' \u00b7 ' + s.licence + ' (' + s.copyright + ').';
    if (s.note) text += ' ' + s.note;
    if (s.page) text += ' Page: ' + s.page + '.';
    return text;
  }

  function decode(base64) {
    if (typeof atob === 'function') {
      const bin = atob(base64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }

  function dataOf(id) {
    const data = root.FontCraftBuiltinData;
    return data && typeof data[id] === 'string' ? data[id] : null;
  }

  function loadSync(id) {
    const entry = find(id);
    if (!entry) throw new Error('Unknown built-in font: ' + id);
    let b64 = dataOf(id);
    if (!b64 && typeof require === 'function') {
      require('./builtin/' + id + '.js');
      b64 = dataOf(id);
    }
    if (!b64) throw new Error('The data of ' + label(entry) + ' is not loaded.');
    return decode(b64);
  }

  function load(id) {
    const entry = find(id);
    if (!entry) return Promise.reject(new Error('Unknown built-in font: ' + id));
    const have = dataOf(id);
    if (have) return Promise.resolve(decode(have));
    if (typeof document === 'undefined') {
      try { return Promise.resolve(loadSync(id)); } catch (err) { return Promise.reject(err); }
    }
    return new Promise(function (resolve, reject) {
      const script = document.createElement('script');
      script.src = entry.file;
      script.async = true;
      script.onload = function () {
        const b64 = dataOf(id);
        if (b64) resolve(decode(b64));
        else reject(new Error(label(entry) + ' loaded without data.'));
      };
      script.onerror = function () { reject(new Error('Cannot load ' + entry.file + '.')); };
      document.head.appendChild(script);
    });
  }

  return {
    SOURCE: SOURCE,
    FONTS: FONTS,
    find: find,
    label: label,
    sourceOf: sourceOf,
    licenceOf: licenceOf,
    sourceText: sourceText,
    decode: decode,
    load: load,
    loadSync: loadSync
  };
});
