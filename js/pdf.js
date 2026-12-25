/* FontCraft — a small PDF writer for preview pages (js/pdf.js).
 *
 * Build 38. A PDF 1.4 file with one page per rendered preview page. Each page
 * holds one JPEG picture (DCTDecode, DeviceRGB) that fills the whole page, so
 * every PDF reader can show it. The page size follows the picture pixels and
 * the DPI: points = pixels x 72 / dpi (a 2550 x 3300 px page at 300 DPI is
 * 612 x 792 pt, US Letter).
 *
 * build(pages, meta) -> Uint8Array
 *   pages: [{ jpeg, width, height, dpi }] — jpeg is the JPEG file bytes
 *          (Uint8Array/ArrayBuffer/view), width and height are the picture
 *          pixels, dpi is the print density (default 72).
 *   meta: { title, author, subject, creator } — optional text for /Info.
 * pageSize(width, height, dpi) -> { w, h } in points (2 decimals).
 * cleanText(value, max) -> ASCII text safe for a PDF literal string.
 *
 * No DOM, no network. Browser: window.FontCraftPDF. Node: require('./js/pdf.js').
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FontCraftPDF = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function round2(n) { return Math.round(n * 100) / 100; }
  function num(n) { const s = String(round2(n)); return s.indexOf('.') >= 0 ? s : s; }

  /* Page size in points for a picture of width x height pixels at dpi. */
  function pageSize(width, height, dpi) {
    const w = Number(width);
    const h = Number(height);
    const d = Number(dpi);
    const dens = Number.isFinite(d) && d > 0 ? d : 72;
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return { w: 612, h: 792 };
    return { w: round2(w * 72 / dens), h: round2(h * 72 / dens) };
  }

  /* ASCII only, with the PDF literal string escapes, at most max characters. */
  function cleanText(value, max) {
    let s = String(value == null ? '' : value).replace(/[^\x20-\x7e]/g, '').replace(/\\([()\\])/g, '\\$1');
    s = s.slice(0, max || 200);
    return s;
  }

  function bytesOf(data) {
    if (!data) return new Uint8Array(0);
    if (data instanceof Uint8Array) return data;
    if (typeof ArrayBuffer !== 'undefined' && data instanceof ArrayBuffer) return new Uint8Array(data);
    if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    if (Array.isArray(data)) return Uint8Array.from(data);
    return new Uint8Array(0);
  }

  function pad10(n) {
    let s = String(n);
    while (s.length < 10) s = '0' + s;
    return s;
  }

  function latin1(text) {
    const out = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i) & 0xff;
    return out;
  }

  function dateText(d) {
    const two = function (n) { return n < 10 ? '0' + n : String(n); };
    return 'D:' + d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()) + two(d.getHours()) + two(d.getMinutes()) + two(d.getSeconds());
  }

  /* Build the PDF file. Each object is collected as bytes in `chunks`; the
   * xref table records the offset of each one. */
  function build(pages, meta) {
    const list = Array.isArray(pages) ? pages.filter(function (p) { return p && bytesOf(p.jpeg).length > 0 && p.width > 0 && p.height > 0; }) : [];
    if (!list.length) throw new Error('A PDF needs at least one page with a JPEG picture.');

    const chunks = [];
    let length = 0;
    const offsets = [0]; // object 0 is the free list head
    function put(data) {
      const b = typeof data === 'string' ? latin1(data) : data;
      chunks.push(b);
      length += b.length;
    }
    function beginObject(n) {
      offsets[n] = length;
      put(n + ' 0 obj\n');
    }
    function endObject() { put('\nendobj\n'); }

    put('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');

    // Object numbers: 1 Catalog, 2 Pages, 3 Info, then 3 objects per page.
    const pageIds = [];
    const kids = list.map(function (p, i) {
      const pageId = 4 + i * 3;
      pageIds.push(pageId);
      return pageId;
    });
    const info = meta && typeof meta === 'object' ? meta : {};
    const now = info.date instanceof Date ? info.date : new Date();

    // 1: Catalog.
    beginObject(1);
    put('<< /Type /Catalog /Pages 2 0 R >>');
    endObject();

    // 2: Pages.
    beginObject(2);
    put('<< /Type /Pages /Kids [' + kids.map(function (id) { return id + ' 0 R'; }).join(' ') + '] /Count ' + list.length + ' >>');
    endObject();

    // 3: Info.
    const infoParts = ['/Producer (FontCraft PDF writer)', '/Creator (' + cleanText(info.creator || 'FontCraft', 120) + ')'];
    if (info.title) infoParts.push('/Title (' + cleanText(info.title, 200) + ')');
    if (info.author) infoParts.push('/Author (' + cleanText(info.author, 160) + ')');
    if (info.subject) infoParts.push('/Subject (' + cleanText(info.subject, 200) + ')');
    infoParts.push('/CreationDate (' + dateText(now) + ')');
    beginObject(3);
    put('<< ' + infoParts.join(' ') + ' >>');
    endObject();

    list.forEach(function (p, i) {
      const pageId = pageIds[i];
      const contentId = pageId + 1;
      const imageId = pageId + 2;
      const jpeg = bytesOf(p.jpeg);
      const width = Math.max(1, Math.round(Number(p.width) || 1));
      const height = Math.max(1, Math.round(Number(p.height) || 1));
      const size = pageSize(width, height, p.dpi);
      const content = 'q\n' + num(size.w) + ' 0 0 ' + num(size.h) + ' 0 0 cm\n/Im0 Do\nQ\n';

      beginObject(pageId);
      put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + num(size.w) + ' ' + num(size.h) + '] ' +
        '/Resources << /ProcSet [/PDF /ImageC] /XObject << /Im0 ' + imageId + ' 0 R >> >> ' +
        '/Contents ' + contentId + ' 0 R >>');
      endObject();

      beginObject(contentId);
      put('<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream');
      endObject();

      beginObject(imageId);
      put('<< /Type /XObject /Subtype /Image /Width ' + width + ' /Height ' + height +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>\nstream\n');
      put(jpeg);
      put('\nendstream');
      endObject();
    });

    const size = offsets.length;
    const xrefAt = length;
    put('xref\n0 ' + size + '\n');
    put('0000000000 65535 f \n');
    for (let n = 1; n < size; n++) put(pad10(offsets[n]) + ' 00000 n \n');
    put('trailer\n<< /Size ' + size + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + xrefAt + '\n%%EOF\n');

    const out = new Uint8Array(length);
    let at = 0;
    chunks.forEach(function (b) { out.set(b, at); at += b.length; });
    return out;
  }

  return {
    build: build,
    pageSize: pageSize,
    cleanText: cleanText
  };
});
