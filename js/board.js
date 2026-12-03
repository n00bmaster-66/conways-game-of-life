'use strict';

import { toKey } from './life.js';

const EMPTY_TRAIL = new Set();
const CELL_CLASSES = ['life-cell', 'life-cell is-alive', 'life-cell is-trail-1', 'life-cell is-trail-2', 'life-cell is-trail-3'];

function visualState(key, liveCells, trail1, trail2, trail3) {
  return liveCells.has(key) ? 1 : trail1.has(key) ? 2 : trail2.has(key) ? 3 : trail3.has(key) ? 4 : 0;
}

/**
 * Create a semantic table-based board renderer with incremental cell updates.
 * The board itself is the keyboard focus target; cells describe their state.
 * @param {HTMLTableElement} tableElement
 */
export function createBoard(tableElement) {
  const tbody = tableElement.querySelector('.life-board__body') ?? tableElement.createTBody();

  let columns = 0;
  let rows = 0;
  /** @type {HTMLTableCellElement[]} */
  let cells = [];
  /** @type {string[]} */
  let visibleKeys = [];
  let renderedState = new Uint8Array(0);
  let lastOriginX = null;
  let lastOriginY = null;

  function labelCell(cell, worldX, worldY, alive) {
    cell.setAttribute('aria-label', `Cell ${worldX}, ${worldY}, ${alive ? 'alive' : 'dead'}`);
  }

  function createCell(worldX, worldY, liveCells, trail1, trail2, trail3) {
    const state = visualState(toKey(worldX, worldY), liveCells, trail1, trail2, trail3);
    const cell = tableElement.ownerDocument.createElement('td');
    cell.setAttribute('role', 'gridcell');
    cell.className = CELL_CLASSES[state];
    labelCell(cell, worldX, worldY, state === 1);
    return cell;
  }

  function createRow(worldY, originX, width, liveCells, trail1, trail2, trail3) {
    const tr = tableElement.ownerDocument.createElement('tr');
    tr.setAttribute('role', 'row');
    for (let col = 0; col < width; col += 1) {
      tr.appendChild(createCell(originX + col, worldY, liveCells, trail1, trail2, trail3));
    }
    return tr;
  }

  /** Resize an overlapping viewport while keeping its existing world cells. */
  function resize(newColumns, newRows, originX, originY, liveCells, trail1, trail2, trail3) {
    const left = Math.max(lastOriginX, originX);
    const right = Math.min(lastOriginX + columns, originX + newColumns);
    const top = Math.max(lastOriginY, originY);
    const bottom = Math.min(lastOriginY + rows, originY + newRows);
    if (left >= right || top >= bottom) return false;

    const oldColumns = columns;
    const oldOriginX = lastOriginX;
    const oldOriginY = lastOriginY;
    const oldKeys = visibleKeys;
    const oldState = renderedState;

    for (let y = oldOriginY; y < top; y += 1) tbody.removeChild(tbody.firstElementChild);
    for (let y = oldOriginY + rows; y > bottom; y -= 1) tbody.removeChild(tbody.lastElementChild);

    // HTMLCollections are live. Reading an indexed row after changing a
    // previous row's cells can force the browser to refresh the collection.
    // Snapshot once before editing the retained rows instead.
    const retainedRows = Array.from(tbody.children);
    for (let y = top; y < bottom; y += 1) {
      const tr = retainedRows[y - top];
      for (let x = oldOriginX; x < left; x += 1) tr.removeChild(tr.firstElementChild);
      for (let x = oldOriginX + oldColumns; x > right; x -= 1) tr.removeChild(tr.lastElementChild);

      const leading = tableElement.ownerDocument.createDocumentFragment();
      for (let x = originX; x < left; x += 1) leading.appendChild(createCell(x, y, liveCells, trail1, trail2, trail3));
      tr.prepend(leading);
      const trailing = tableElement.ownerDocument.createDocumentFragment();
      for (let x = right; x < originX + newColumns; x += 1) trailing.appendChild(createCell(x, y, liveCells, trail1, trail2, trail3));
      tr.appendChild(trailing);
    }

    const leadingRows = tableElement.ownerDocument.createDocumentFragment();
    for (let y = originY; y < top; y += 1) {
      leadingRows.appendChild(createRow(y, originX, newColumns, liveCells, trail1, trail2, trail3));
    }
    tbody.prepend(leadingRows);
    const trailingRows = tableElement.ownerDocument.createDocumentFragment();
    for (let y = bottom; y < originY + newRows; y += 1) {
      trailingRows.appendChild(createRow(y, originX, newColumns, liveCells, trail1, trail2, trail3));
    }
    tbody.appendChild(trailingRows);

    // Snapshot the collections once. Indexed access to live HTMLCollections
    // repeatedly walks the table after its rows and cells have been changed.
    const rowElements = Array.from(tbody.children);

    columns = newColumns;
    rows = newRows;
    lastOriginX = originX;
    lastOriginY = originY;
    cells = new Array(columns * rows);
    visibleKeys = new Array(columns * rows);
    renderedState = new Uint8Array(columns * rows);

    for (let row = 0; row < rows; row += 1) {
      const y = originY + row;
      const rowCells = Array.from(rowElements[row].children);
      for (let col = 0; col < columns; col += 1) {
        const x = originX + col;
        const index = row * columns + col;
        const retained = x >= left && x < right && y >= top && y < bottom;
        const oldIndex = (y - oldOriginY) * oldColumns + x - oldOriginX;
        const key = retained ? oldKeys[oldIndex] : toKey(x, y);
        // Retained cells have already been kept in sync by render/setCell.
        const state = retained ? oldState[oldIndex] : visualState(key, liveCells, trail1, trail2, trail3);
        const cell = rowCells[col];
        cells[index] = cell;
        visibleKeys[index] = key;
        renderedState[index] = state;
      }
    }
    return true;
  }

  /** Build or rebuild the finite table grid for new dimensions. */
  function build(newColumns, newRows, originX, originY, liveCells, trail1 = EMPTY_TRAIL, trail2 = EMPTY_TRAIL, trail3 = EMPTY_TRAIL) {
    if (columns > 0 && rows > 0 && resize(newColumns, newRows, originX, originY, liveCells, trail1, trail2, trail3)) {
      return;
    }
    columns = newColumns;
    rows = newRows;

    const total = columns * rows;
    cells = new Array(total);
    visibleKeys = new Array(total);
    renderedState = new Uint8Array(total);
    lastOriginX = originX;
    lastOriginY = originY;

    const fragment = tableElement.ownerDocument.createDocumentFragment();
    for (let row = 0; row < rows; row += 1) {
      const tr = tableElement.ownerDocument.createElement('tr');
      tr.setAttribute('role', 'row');
      const worldY = originY + row;

      for (let col = 0; col < columns; col += 1) {
        const worldX = originX + col;
        const idx = row * columns + col;
        const key = toKey(worldX, worldY);
        const state = visualState(key, liveCells, trail1, trail2, trail3);
        const cell = tableElement.ownerDocument.createElement('td');
        cell.setAttribute('role', 'gridcell');
        cell.className = CELL_CLASSES[state];
        labelCell(cell, worldX, worldY, state === 1);
        cells[idx] = cell;
        visibleKeys[idx] = key;
        renderedState[idx] = state;
        tr.appendChild(cell);
      }
      fragment.appendChild(tr);
    }
    tbody.replaceChildren(fragment);
  }

  /** Incrementally update cell states and coordinate labels. */
  function render(originX, originY, liveCells, trail1 = EMPTY_TRAIL, trail2 = EMPTY_TRAIL, trail3 = EMPTY_TRAIL) {
    if (columns === 0 || rows === 0) {
      return;
    }

    const dx = originX - lastOriginX;
    const dy = originY - lastOriginY;
    const originChanged = dx !== 0 || dy !== 0;
    // Keep the cells that still represent the same world coordinates when the
    // viewport pans. Moving the exposed rows and columns avoids rewriting an
    // accessible coordinate label on every cell for each small pan.
    const canReuse = originChanged && Math.abs(dx) < columns && Math.abs(dy) < rows;
    if (canReuse) {
      const oldCells = cells;
      const oldKeys = visibleKeys;
      const oldState = renderedState;
      cells = new Array(oldCells.length);
      visibleKeys = new Array(oldKeys.length);
      renderedState = new Uint8Array(oldState.length);

      if (dy !== 0) {
        const fragment = tableElement.ownerDocument.createDocumentFragment();
        const count = Math.abs(dy);
        if (dy > 0) {
          for (let i = 0; i < count; i += 1) fragment.appendChild(tbody.firstElementChild);
          tbody.appendChild(fragment);
        } else {
          for (let i = 0; i < count; i += 1) fragment.prepend(tbody.lastElementChild);
          tbody.prepend(fragment);
        }
      }

      if (dx !== 0) {
        for (const tr of tbody.children) {
          const fragment = tableElement.ownerDocument.createDocumentFragment();
          const count = Math.abs(dx);
          if (dx > 0) {
            for (let i = 0; i < count; i += 1) fragment.appendChild(tr.firstElementChild);
            tr.appendChild(fragment);
          } else {
            for (let i = 0; i < count; i += 1) fragment.prepend(tr.lastElementChild);
            tr.prepend(fragment);
          }
        }
      }

      for (let row = 0; row < rows; row += 1) {
        const sourceRow = (row + dy + rows) % rows;
        for (let col = 0; col < columns; col += 1) {
          const sourceCol = (col + dx + columns) % columns;
          const index = row * columns + col;
          const sourceIndex = sourceRow * columns + sourceCol;
          cells[index] = oldCells[sourceIndex];
          visibleKeys[index] = oldKeys[sourceIndex];
          renderedState[index] = oldState[sourceIndex];
        }
      }
    }
    lastOriginX = originX;
    lastOriginY = originY;

    for (let row = 0; row < rows; row += 1) {
      const worldY = originY + row;
      for (let col = 0; col < columns; col += 1) {
        const worldX = originX + col;
        const idx = row * columns + col;
        const exposed = originChanged && (!canReuse ||
          row + dy < 0 || row + dy >= rows || col + dx < 0 || col + dx >= columns);
        if (exposed) {
          visibleKeys[idx] = toKey(worldX, worldY);
        }
        const state = visualState(visibleKeys[idx], liveCells, trail1, trail2, trail3);
        const previousState = renderedState[idx];
        const changed = state !== previousState;
        if (changed) {
          renderedState[idx] = state;
          // Set the complete visual state in one DOM mutation. In particular,
          // aging a trail should not toggle each of its four possible classes.
          cells[idx].className = CELL_CLASSES[state];
        }
        // All trail states are dead to assistive technology, so changing a
        // trail's shade does not require another accessibility-tree update.
        if (exposed || (state === 1) !== (previousState === 1)) {
          labelCell(cells[idx], worldX, worldY, state === 1);
        }
      }
    }
  }

  /** Update one visible cell without scanning the entire board. */
  function setCell(col, row, alive) {
    if (col < 0 || col >= columns || row < 0 || row >= rows) {
      return;
    }
    const index = row * columns + col;
    renderedState[index] = Number(alive);
    cells[index].className = CELL_CLASSES[Number(alive)];
    labelCell(cells[index], lastOriginX + col, lastOriginY + row, alive);
  }

  /** Measure grid bounds and cell pitch once per pointer gesture. */
  function getMetrics() {
    if (columns === 0 || rows === 0) {
      return null;
    }
    const rect = tbody.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return null;
    }
    return {
      left: rect.left,
      top: rect.top,
      stepX: rect.width / columns,
      stepY: rect.height / rows,
      columns,
      rows
    };
  }

  return { build, render, setCell, getMetrics };
}
