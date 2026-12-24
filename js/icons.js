/* FontCraft — button icons (js/icons.js).
 *
 * Build 35: one set of small line icons for every button of the studio. The
 * buttons in index.html carry a data-ico="name" attribute instead of SVG
 * markup; apply() puts the matching icon in front of the button text. The
 * icons draw in the button text colour (currentColor), on a 16 × 16 grid.
 *
 * Browser: window.FontCraftIcons.  Node: require('./js/icons.js').
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FontCraftIcons = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SIZE = 16;

  /* The inside of each 16 × 16 icon: plain paths, rects and circles. Dots
   * that should be solid carry fill="currentColor" stroke="none". */
  const ICONS = {
    plus: '<path d="M8 3.2v9.6M3.2 8h9.6"/>',
    undo: '<path d="M5.6 3.4 2.4 6.6l3.2 3.2"/><path d="M2.6 6.6h6.2a3.8 3.8 0 0 1 3.8 3.8v1.8"/>',
    redo: '<path d="m10.4 3.4 3.2 3.2-3.2 3.2"/><path d="M13.4 6.6H7.2a3.8 3.8 0 0 0-3.8 3.8v1.8"/>',
    effect: '<path d="M2.4 4.4c2-1.6 3.6 1.6 5.6 0s3.6-1.6 5.6 0"/><path d="M2.4 8c2-1.6 3.6 1.6 5.6 0s3.6-1.6 5.6 0"/><path d="M2.4 11.6c2-1.6 3.6 1.6 5.6 0s3.6-1.6 5.6 0"/>',
    image: '<rect x="2" y="3" width="12" height="10" rx="1.6"/><circle cx="5.6" cy="6.4" r="1.1" fill="currentColor" stroke="none"/><path d="M2.6 11.6 6 8.4l2.3 2 2-1.7 3.1 2.9"/>',
    images: '<rect x="2" y="2" width="5.4" height="5.4" rx="1"/><rect x="8.6" y="2" width="5.4" height="5.4" rx="1"/><rect x="2" y="8.6" width="5.4" height="5.4" rx="1"/><rect x="8.6" y="8.6" width="5.4" height="5.4" rx="1"/>',
    globe: '<circle cx="8" cy="8" r="5.5"/><path d="M2.5 8h11M8 2.5c1.8 1.6 2.7 3.5 2.7 5.5S9.8 12 8 13.5C6.2 12 5.3 10 5.3 8S6.2 4.1 8 2.5Z"/>',
    font: '<path d="M3.2 13 8 3l4.8 10M5 9.8h6"/>',
    craft: '<path d="M8 2.2 13.8 8 8 13.8 2.2 8Z"/><path d="M8 5.6 10.4 8 8 10.4 5.6 8Z" fill="currentColor" stroke="none"/>',
    library: '<rect x="2.6" y="3" width="2.4" height="10" rx=".6"/><rect x="6.4" y="3" width="2.4" height="10" rx=".6"/><path d="m10.6 3.8 1.7-.6 2.6 9.3-1.7.6z"/>',
    eye: '<path d="M1.8 8c1.9-2.9 4-4.3 6.2-4.3S12.3 5.1 14.2 8c-1.9 2.9-4 4.3-6.2 4.3S3.7 10.9 1.8 8Z"/><circle cx="8" cy="8" r="1.8" fill="currentColor" stroke="none"/>',
    spacing: '<path d="M2.4 3.2v9.6M13.6 3.2v9.6"/><path d="M4.4 8h7.2M6 6.2 4.2 8 6 9.8M10 6.2 11.8 8 10 9.8"/>',
    select: '<path d="M4 2.6 11.8 8 8.3 8.6 6.8 12z" fill="currentColor" stroke="currentColor"/>',
    pen: '<path d="M2.6 13.4l.9-3.2 7.2-7.2a1.5 1.5 0 0 1 2.1 2.1l-7.2 7.2z"/><path d="M9.6 4l2.4 2.4M4.6 9.4l2 2"/>',
    curve: '<path d="M2.6 12.6C4.8 5.2 11.2 5.2 13.4 3.4"/><circle cx="8" cy="7.4" r="1.1" fill="currentColor" stroke="none"/>',
    'add-point': '<rect x="2.6" y="2.6" width="7.2" height="7.2" rx="1"/><path d="M12 9.4v4M10 11.4h4"/>',
    convert: '<rect x="1.8" y="5.4" width="4.6" height="4.6"/><path d="M7.8 7.7h1.8M8.8 6.7l1 1-1 1"/><circle cx="12.4" cy="7.7" r="2"/>',
    'delete-point': '<rect x="2.6" y="2.6" width="7.2" height="7.2" rx="1"/><path d="M9.4 11.8h4.6"/>',
    shape: '<rect x="2.2" y="2.6" width="7.2" height="7.2" rx="1"/><circle cx="10.6" cy="10.6" r="3"/>',
    erase: '<path d="M3 10.6 9 4.6a1.4 1.4 0 0 1 2 0l1.4 1.4a1.4 1.4 0 0 1 0 2l-5 5a1.4 1.4 0 0 1-2 0l-2.4-2.4z"/><path d="M5.6 8l4 4M7 13.4h6.4"/>',
    stroke: '<path d="M3 12.4c2.6-1.2 2-4.4 4.8-5.2S11.4 6 13 3.6"/><circle cx="3" cy="12.4" r="1.2" fill="currentColor" stroke="none"/><circle cx="13" cy="3.6" r="1.2" fill="currentColor" stroke="none"/>',
    line: '<path d="M2.6 12.6 6.2 4l2.4 5 2.2-3 2.6 6.6"/><circle cx="6.2" cy="4" r="1.1" fill="currentColor" stroke="none"/><circle cx="11.2" cy="6" r="1.1" fill="currentColor" stroke="none"/>',
    brush: '<path d="M13.6 2.4 8.2 7.8"/><path d="M7 6.8 9.2 9"/><path d="M6.4 8.6c1 .2 1.6.8 1.8 1.8-1.6 1.6-3.2 2.6-5.8 3.2.6-2.8 1.6-4.4 4-5Z"/>',
    card: '<rect x="2" y="2.8" width="12" height="10.4" rx="2"/><path d="M4.6 6.2h6.8M4.6 8.4h6.8M4.6 10.6h6.8" stroke-width="1.2"/>',
    transform: '<rect x="2.4" y="6.4" width="7.2" height="7.2" rx="1"/><path d="M8.6 5.4 12.8 1.8M9.6 1.8h3.2v3.2"/>',
    extrema: '<path d="M2.4 11.6c1.8-5.6 3.6-8.4 5.6-8.4s3.8 2.8 5.6 8.4"/><circle cx="8" cy="3.4" r="1.3" fill="currentColor" stroke="none"/><path d="M8 6v7" stroke-dasharray="1.5 1.5"/>',
    cleanup: '<path d="M6 2.4 7 5l2.6 1L7 7 6 9.6 5 7 2.4 6 5 5Z"/><path d="M11.4 8.6l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7z" fill="currentColor" stroke="none"/><path d="M10.8 2.6l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5z" fill="currentColor" stroke="none"/>',
    direction: '<path d="M8 2.4a5.6 5.6 0 1 1-5.2 3.6"/><path d="m1.6 6.6 1.2-3 3 1.2"/>',
    rotate: '<path d="M8 2.4a5.6 5.6 0 1 0 5.2 3.6"/><path d="m14.4 6.6-1.2-3-3 1.2"/>',
    validate: '<path d="M8 1.8 13 3.6v4.2c0 3.2-2.2 5.4-5 6.4-2.8-1-5-3.2-5-6.4V3.6z"/><path d="m5.6 7.8 1.7 1.8 3.2-3.4"/>',
    download: '<path d="M8 2.4v7.4M5 7l3 3 3-3M2.8 12.8h10.4"/>',
    upload: '<path d="M8 9.8V2.4M5 5l3-3 3 3M2.8 12.8h10.4"/>',
    package: '<path d="M2.4 5.4 8 2.4l5.6 3v5.2L8 13.6l-5.6-3z"/><path d="M2.4 5.4 8 8.4l5.6-3M8 8.4v5.2"/>',
    send: '<path d="M13.8 2.4 2.4 7l4.4 1.8L8.6 13z"/><path d="M13.8 2.4 6.8 8.8"/>',
    refresh: '<path d="M2.6 8a5.4 5.4 0 0 1 9.2-3.8M13.4 8a5.4 5.4 0 0 1-9.2 3.8"/><path d="M11.8 1.4v3h-3M4.2 14.6v-3h3"/>',
    trash: '<path d="M3 4.6h10M6.2 4.6V3.2h3.6v1.4M4.4 4.6l.6 8.4h6l.6-8.4M6.6 7v3.8M9.4 7v3.8"/>',
    reverse: '<path d="M3.2 10.6 5 12.4l1.8-1.8"/><path d="M5 12.4V6.6a2.4 2.4 0 0 1 2.4-2.4h5.2"/><path d="m10.8 2.4 1.8 1.8-1.8 1.8"/>',
    merge: '<path d="M2.4 8c0-2.4 1.6-4.2 3.6-4.2 1.3 0 2.3.6 3 1.6.7-1 1.7-1.6 3-1.6 2 0 3.6 1.8 3.6 4.2s-1.6 4.2-3.6 4.2c-1.3 0-2.3-.6-3-1.6-.7 1-1.7 1.6-3 1.6-2 0-3.6-1.8-3.6-4.2Z" fill="currentColor" stroke="none"/>',
    subtract: '<rect x="2.6" y="3.4" width="8.6" height="9.2" rx="1.2"/><circle cx="10.4" cy="8" r="2.8" stroke-dasharray="2 1.6"/>',
    intersect: '<circle cx="6" cy="8" r="3.8"/><circle cx="10" cy="8" r="3.8"/><path d="M8 4.7c.9 1 1.4 2 1.4 3.3S8.9 10.3 8 11.3c-.9-1-1.4-2-1.4-3.3S7.1 5.7 8 4.7Z" fill="currentColor" stroke="none"/>',
    exclude: '<circle cx="6" cy="8" r="3.8"/><circle cx="10" cy="8" r="3.8"/><path d="M8 4.9v6.2" stroke-dasharray="1.5 1.5"/>',
    simplify: '<path d="M2.4 12.4 6 4.4l3 5.2 4.6-6.8"/><circle cx="2.4" cy="12.4" r="1.1" fill="currentColor" stroke="none"/><circle cx="13.6" cy="2.8" r="1.1" fill="currentColor" stroke="none"/>',
    'flip-h': '<path d="M8 2v12" stroke-dasharray="1.5 1.5"/><path d="M6.4 4.6 2.4 11.4h4zM9.6 4.6l4 6.8h-4z"/>',
    'flip-v': '<path d="M2 8h12" stroke-dasharray="1.5 1.5"/><path d="M4.6 6.4 11.4 2.4v4zM4.6 9.6l6.8 4v-4z"/>',
    check: '<path d="m3 8.4 3.2 3.2L13 4.6"/>',
    trace: '<path d="M2.6 13.4 9.6 6.4"/><path d="M8.2 5 11 7.8"/><path d="M11.6 2v2.4M10.4 3.2h2.4M13.4 6.2v1.6M12.6 7h1.6"/>',
    copy: '<rect x="5.2" y="5.2" width="8.2" height="8.2" rx="1.4"/><path d="M10.8 5.2V4A1.4 1.4 0 0 0 9.4 2.6H4A1.4 1.4 0 0 0 2.6 4v5.4A1.4 1.4 0 0 0 4 10.8h1.2"/>',
    save: '<path d="M2.8 3.2h8.4l2 2v7.6H2.8z"/><path d="M5 3.2v3.4h5V3.2M5 12.8V9.4h6v3.4"/>',
    open: '<path d="M2.2 12.4V4.2a1 1 0 0 1 1-1h3l1.6 1.8h4.2a1 1 0 0 1 1 1v1.2"/><path d="M2.2 12.4 4 7.4h10.2l-1.8 5z"/>',
    more: '<path d="m3.6 6 4.4 4.4L12.4 6"/>'
  };

  const NAMES = Object.keys(ICONS);

  /* The SVG of one icon (ready to put in front of a button label), or '' for
   * a name that has no icon. */
  function svg(name, className) {
    const body = ICONS[name];
    if (!body) return '';
    return '<svg class="' + (className || 'btn-ico') + '" viewBox="0 0 ' + SIZE + ' ' + SIZE +
      '" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' +
      body + '</svg>';
  }

  /* Put the icon of data-ico in front of the label of every button in root
   * (the document by default). A button that already has an icon is left
   * alone, so a second call does nothing. */
  function apply(root) {
    const host = root && typeof root.querySelectorAll === 'function' ? root : (typeof document !== 'undefined' ? document : null);
    if (!host) return 0;
    let done = 0;
    const nodes = host.querySelectorAll('[data-ico]');
    for (const el of nodes) {
      const name = el.getAttribute('data-ico');
      if (!name || !ICONS[name]) continue;
      if (el.querySelector(':scope > .btn-ico')) continue;
      el.insertAdjacentHTML('afterbegin', svg(name));
      done++;
    }
    return done;
  }

  return {
    SIZE: SIZE,
    ICONS: ICONS,
    NAMES: NAMES,
    svg: svg,
    apply: apply
  };
});
