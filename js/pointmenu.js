/* FontCraft — the menu of a right-click on the canvas (js/pointmenu.js).
 *
 * Build 35: a right-click on a point, a handle, a shape anchor, an outline or
 * empty canvas opens a short menu of the commands that fit it. This file
 * only says what the menu holds (plain data, no DOM); js/app.js draws the
 * menu and runs the commands.
 *
 * Browser: window.FontCraftPointMenu.  Node: require('./js/pointmenu.js').
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FontCraftPointMenu = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* The commands the menu can ask for. js/app.js has one handler for each. */
  const COMMANDS = [
    'convert', 'delete-point', 'add-point', 'select-shape', 'reverse', 'simplify',
    'merge', 'copy-outline', 'paste-outline', 'delete-shape', 'handle-block',
    'fit', 'zoom-in', 'zoom-out'
  ];

  const KINDS = ['node', 'handle', 'anchor', 'curve', 'shape', 'empty'];

  /* Title of the menu for what the right-click hit. */
  function title(hit, info) {
    const i = info || {};
    const h = hit || {};
    const shape = (h.contour || 0) + 1;
    const point = (h.node || 0) + 1;
    if (h.kind === 'node') return 'Point ' + point + ' · outline ' + shape;
    if (h.kind === 'handle') return 'Handle ' + point + ' · outline ' + shape;
    if (h.kind === 'anchor') return 'Shape ' + shape + ' · anchor';
    if (h.kind === 'curve') return 'Outline ' + shape;
    if (h.kind === 'shape') return 'Shape ' + shape;
    if (h.kind === 'empty') return i.name ? 'Glyph ' + i.name : 'Canvas';
    return '';
  }

  /* The rows of the menu: [{ cmd, label, key?, hint?, disabled? }] and
   * { sep: true } between groups. hit is { kind, contour, node? }; info is
   * { smooth, shapes, contours, clipboard, glyph, name }. */
  function items(hit, info) {
    const i = info || {};
    const h = hit || {};
    const many = (i.shapes || 0) >= 2;
    const shapeRows = function (withPaste) {
      const rows = [
        { cmd: 'copy-outline', label: 'Copy outline', hint: 'Copy the outlines of this glyph to paste into another glyph' }
      ];
      if (withPaste) {
        rows.push({ cmd: 'paste-outline', label: 'Paste outline', disabled: !i.clipboard, hint: 'Replace the outlines of this glyph with the copied outlines; the advance width stays' });
      }
      rows.push({ cmd: 'delete-shape', label: 'Delete shape', hint: 'Remove this shape from the letter (one Undo step)' });
      return rows;
    };
    if (h.kind === 'node') {
      return [
        { cmd: 'convert', label: i.smooth ? 'Convert to corner' : 'Convert to smooth', hint: 'Change this point between a square corner and a smooth point with two handles' },
        { cmd: 'delete-point', label: 'Delete point', key: 'Del', hint: 'Remove this point and join the points on either side' },
        { sep: true },
        { cmd: 'select-shape', label: 'Select the whole shape', hint: 'Drag the anchor or the inside of the shape to move it' }
      ].concat(shapeRows(false));
    }
    if (h.kind === 'handle') {
      return [
        { cmd: 'handle-block', label: 'Set angle and length…', hint: 'Type the exact angle and length of this handle in the Inspector' },
        { cmd: 'delete-point', label: 'Delete handle', key: 'Del', hint: 'Remove this control point and leave a straight line' },
        { sep: true },
        { cmd: 'select-shape', label: 'Select the whole shape', hint: 'Drag the anchor or the inside of the shape to move it' }
      ].concat(shapeRows(false));
    }
    if (h.kind === 'anchor') {
      return [
        { cmd: 'select-shape', label: 'Select shape', hint: 'Drag the anchor or the inside of the shape to move it' },
        { cmd: 'reverse', label: 'Reverse outline', hint: 'Reverse the direction of this shape' },
        { cmd: 'simplify', label: 'Simplify outline', hint: 'Remove extra points and keep the shape' },
        { cmd: 'merge', label: 'Remove overlap', disabled: !many, hint: 'Remove overlaps with the polygon clipper (curves stay vector)' },
        { sep: true }
      ].concat(shapeRows(true));
    }
    if (h.kind === 'curve') {
      return [
        { cmd: 'add-point', label: 'Add point here', hint: 'Add a point on the outline at the place under the pointer' },
        { cmd: 'select-shape', label: 'Select shape', hint: 'Drag the anchor or the inside of the shape to move it' },
        { sep: true }
      ].concat(shapeRows(false));
    }
    if (h.kind === 'shape') {
      return [
        { cmd: 'select-shape', label: 'Select shape', hint: 'Drag the anchor or the inside of the shape to move it' },
        { sep: true }
      ].concat(shapeRows(true));
    }
    if (h.kind === 'empty') {
      return [
        { cmd: 'fit', label: 'Fit the glyph', key: 'F', hint: 'Fit the glyph box on screen (100%)' },
        { cmd: 'zoom-in', label: 'Zoom in', key: 'Ctrl++' },
        { cmd: 'zoom-out', label: 'Zoom out', key: 'Ctrl+−' },
        { sep: true },
        { cmd: 'paste-outline', label: 'Paste outline', disabled: !(i.clipboard && i.glyph), hint: 'Replace the outlines of this glyph with the copied outlines; the advance width stays' },
        { cmd: 'copy-outline', label: 'Copy outline', disabled: !(i.contours > 0), hint: 'Copy the outlines of this glyph to paste into another glyph' }
      ];
    }
    return [];
  }

  return {
    COMMANDS: COMMANDS,
    KINDS: KINDS,
    title: title,
    items: items
  };
});
