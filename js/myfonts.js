/* FontCraft — My fonts: the font files you add, kept in this browser only (js/myfonts.js).
 * Build 37. "My fonts" is a local shelf of font files. A file added here is
 * stored in the IndexedDB database fontcraft.myfonts (store fonts) of this
 * browser; it is not uploaded, not sent and not published. Each record keeps
 * the sfnt (TrueType or OpenType) bytes intact as an ArrayBuffer, so the
 * outlines stay vector outlines (Quadratic or cubic nodes), never a picture.
 * This module holds the rules (file names, record shape, labels, sorting)
 * and the small database layer. UMD: window.FontCraftMyFonts in the browser,
 * require() in Node (the rules only; there is no database in Node).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else root.FontCraftMyFonts = factory(root);
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';

  const DB_NAME = 'fontcraft.myfonts';
  const DB_STORE = 'fonts';
  const PREFIX = 'myfont:'; // reference and QuickLook lane id: 'myfont:<sfnt key>'
  const EXTENSIONS = ['ttf', 'otf', 'woff', 'woff2'];
  const MAX_BYTES = 32 * 1024 * 1024; // 32 MB for one font file
  const SAMPLE = 'Handgloves 0123 {} <> //';

  function extension(name) {
    const s = String(name == null ? '' : name).trim().toLowerCase();
    const dot = s.lastIndexOf('.');
    return dot > 0 ? s.slice(dot + 1) : '';
  }

  /* True when the file name has a font extension My fonts takes. */
  function accepts(name) {
    return EXTENSIONS.indexOf(extension(name)) !== -1;
  }

  function idOf(key) { return PREFIX + String(key == null ? '' : key); }
  function isId(id) { return typeof id === 'string' && id.indexOf(PREFIX) === 0; }
  function keyOf(id) { return isId(id) ? id.slice(PREFIX.length) : ''; }

  function kindName(format) {
    return format === 'cff' ? 'OpenType (CFF)' : 'TrueType';
  }

  /* The name of a record in the list and in QuickLook: family and style,
   * else the file name. */
  function label(rec) {
    if (!rec) return '';
    const family = String(rec.family == null ? '' : rec.family).trim();
    const style = String(rec.style == null ? '' : rec.style).trim();
    const name = (family + ' ' + style).trim();
    return name || String(rec.name == null ? '' : rec.name).trim() || 'Font';
  }

  function kb(size) {
    const n = Number(size) || 0;
    if (n >= 1024 * 1024) return (Math.round(n / (1024 * 1024) * 10) / 10) + ' MB';
    return Math.max(1, Math.round(n / 1024)) + ' KB';
  }

  /* The small line beside a font name: '192 KB · TrueType · 284 glyphs'. */
  function meta(rec) {
    if (!rec) return '';
    const parts = [kb(rec.size), kindName(rec.format)];
    if (rec.glyphs) parts.push(rec.glyphs + ' glyphs');
    return parts.join(' \u00b7 ');
  }

  function sizeOf(bytes) {
    if (!bytes) return 0;
    if (typeof bytes.byteLength === 'number') return bytes.byteLength;
    return 0;
  }

  /* Keep only good fields; null for a record that cannot be shown or loaded. */
  function clean(rec) {
    if (!rec || typeof rec !== 'object') return null;
    if (typeof rec.key !== 'string' || !rec.key.trim()) return null;
    if (typeof rec.name !== 'string' || !rec.name.trim()) return null;
    const bytes = rec.bytes;
    const length = sizeOf(bytes);
    if (length < 12) return null;
    return {
      key: rec.key.trim(),
      name: rec.name.trim(),
      family: typeof rec.family === 'string' ? rec.family.trim() : '',
      style: typeof rec.style === 'string' ? rec.style.trim() : '',
      format: rec.format === 'cff' ? 'cff' : 'truetype',
      glyphs: Number.isFinite(rec.glyphs) && rec.glyphs > 0 ? Math.floor(rec.glyphs) : 0,
      upm: Number.isFinite(rec.upm) && rec.upm > 0 ? Math.floor(rec.upm) : 1000,
      size: Number.isFinite(rec.size) && rec.size > 0 ? Math.floor(rec.size) : length,
      added: Number.isFinite(rec.added) ? rec.added : 0,
      bytes: bytes
    };
  }

  function cleanList(list) {
    const out = [];
    (Array.isArray(list) ? list : []).forEach(function (rec) {
      const good = clean(rec);
      if (good) out.push(good);
    });
    return out;
  }

  /* Newest first; equal times sort by label. */
  function sort(list) {
    return cleanList(list).sort(function (a, b) {
      if (b.added !== a.added) return b.added - a.added;
      return label(a).localeCompare(label(b));
    });
  }

  /* Make a record from a parsed font. `bytes` is the sfnt file (TrueType or
   * OpenType); it is copied into an ArrayBuffer that the database can keep. */
  function makeRecord(name, bytes, sfnt, added) {
    const length = sizeOf(bytes);
    if (length < 12) throw new Error('The font has no data');
    if (length > MAX_BYTES) throw new Error('The font is larger than ' + (MAX_BYTES / (1024 * 1024)) + ' MB');
    if (!sfnt || typeof sfnt.key !== 'string' || !sfnt.key) throw new Error('The font cannot be read');
    const copy = bytes instanceof ArrayBuffer
      ? bytes.slice(0)
      : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    return {
      key: sfnt.key,
      name: String(name == null ? '' : name).trim() || 'font',
      family: String(sfnt.family == null ? '' : sfnt.family).trim(),
      style: String(sfnt.style == null ? '' : sfnt.style).trim(),
      format: sfnt.outline === 'cff' ? 'cff' : 'truetype',
      glyphs: sfnt.glyphCount || 0,
      upm: sfnt.unitsPerEm || 1000,
      size: copy.byteLength,
      added: Number.isFinite(added) ? added : Date.now(),
      bytes: copy
    };
  }

  // ---- the browser database (IndexedDB: fontcraft.myfonts / fonts) ----

  function openDb() {
    return new Promise(function (resolve, reject) {
      const idb = root && root.indexedDB;
      if (!idb) { reject(new Error('This browser has no local database')); return; }
      let req;
      try { req = idb.open(DB_NAME, 1); } catch (err) { reject(err); return; }
      req.onupgradeneeded = function () {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE, { keyPath: 'key' });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('This browser cannot open its local database')); };
      req.onblocked = function () { reject(new Error('The local database is blocked by another tab')); };
    });
  }

  function withStore(mode, run) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        let tx;
        try { tx = db.transaction(DB_STORE, mode); } catch (err) { db.close(); reject(err); return; }
        let result;
        tx.oncomplete = function () { db.close(); resolve(result); };
        tx.onerror = function () { db.close(); reject(tx.error || new Error('The local database failed')); };
        tx.onabort = function () { db.close(); reject(tx.error || new Error('The local database stopped')); };
        try {
          const req = run(tx.objectStore(DB_STORE));
          if (req) req.onsuccess = function () { result = req.result; };
        } catch (err) {
          try { tx.abort(); } catch (e) { /* no transaction */ }
          reject(err);
        }
      });
    });
  }

  /* All fonts in the shelf, newest first. */
  function list() {
    return withStore('readonly', function (store) { return store.getAll(); }).then(sort);
  }

  function get(key) {
    return withStore('readonly', function (store) { return store.get(String(key == null ? '' : key)); }).then(function (rec) {
      return clean(rec);
    });
  }

  function put(rec) {
    const good = clean(rec);
    if (!good) return Promise.reject(new Error('This is not a font record'));
    return withStore('readwrite', function (store) { return store.put(good); }).then(function () { return good; });
  }

  function remove(key) {
    return withStore('readwrite', function (store) { return store.delete(String(key == null ? '' : key)); });
  }

  return {
    DB_NAME: DB_NAME,
    DB_STORE: DB_STORE,
    PREFIX: PREFIX,
    EXTENSIONS: EXTENSIONS,
    MAX_BYTES: MAX_BYTES,
    SAMPLE: SAMPLE,
    extension: extension,
    accepts: accepts,
    idOf: idOf,
    isId: isId,
    keyOf: keyOf,
    kindName: kindName,
    label: label,
    kb: kb,
    meta: meta,
    clean: clean,
    cleanList: cleanList,
    sort: sort,
    makeRecord: makeRecord,
    list: list,
    get: get,
    put: put,
    remove: remove
  };
});
