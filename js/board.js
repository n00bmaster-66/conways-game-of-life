'use strict';

import { toKey } from './life.js';

const EMPTY_TRAIL = new Set();
const CELL_CLASSES = [
  'life-cell',
  'life-cell is-alive',
  'life-cell is-trail-1',
  'life-cell is-trail-2',
  'life-cell is-trail-3'
];

function visualState(key, liveCells, trail1, trail2, trail3) {
  return liveCells.has(key)
    ? 1
    : trail1.has(key)
      ? 2
      : trail2.has(key)
        ? 3
        : trail3.has(key)
          ? 4
          : 0;
}

/**
 * Fast coordinate decode for trusted keys already stored in simulation Sets.
 * @param {string} key
 * @returns {[number, number]}
 */
function decodeKeyFast(key) {
  const comma = key.indexOf(',');
  return [Number(key.slice(0, comma)), Number(key.slice(comma + 1))];
}

/**
 * Create a semantic table-based board renderer with:
 * - Differential O(active cells) rendering on stationary simulation ticks
 * - DOM node reuse across panning and resizing
 * - Cached viewport geometry for O(1) pointer-to-cell coordinate math
 * @param {HTMLTableElement} tableElement
 */
export function createBoard(tableElement) {
  const tbody = tableElement.querySelector('.life-board__body') ?? tableElement.createTBody();
  const doc = tableElement.ownerDocument;

  let columns = 0;
  let rows = 0;
  /** @type {HTMLTableCellElement[]} */
  let cells = [];
  /** @type {string[]} */
  let visibleKeys = [];
  let renderedState = new Uint8Array(0);
  let lastOriginX = null;
  let lastOriginY = null;

  // Track visible cell indices currently displaying alive or trail states so
  // stationary ticks only inspect cells that actually changed.
  let activeIndices = new Int32Array(0);
  let activeCount = 0;
  let dirtyIndices = new Int32Array(0);
  let dirtyStamp = new Uint32Array(0);
  let currentStamp = 0;

  let cachedMetrics = null;

  function invalidateMetrics() {
    cachedMetrics = null;
  }

  if (doc.defaultView && 'ResizeObserver' in doc.defaultView) {
    const resizeObserver = new doc.defaultView.ResizeObserver(invalidateMetrics);
    resizeObserver.observe(tableElement);
  }

  function ensureTrackingCapacity(total) {
    if (activeIndices.length < total) {
      activeIndices = new Int32Array(total);
      dirtyIndices = new Int32Array(total);
      dirtyStamp = new Uint32Array(total);
      currentStamp = 0;
    }
  }

  function rebuildActiveIndices() {
    activeCount = 0;
    for (let i = 0; i < renderedState.length; i += 1) {
      if (renderedState[i] !== 0) {
        activeIndices[activeCount++] = i;
      }
    }
  }

  function labelCell(cell, worldX, worldY, alive) {
    cell.setAttribute('aria-label', `Cell ${worldX}, ${worldY}, ${alive ? 'alive' : 'dead'}`);
  }

  function createCell(worldX, worldY, liveCells, trail1, trail2, trail3) {
    const state = visualState(toKey(worldX, worldY), liveCells, trail1, trail2, trail3);
    const cell = doc.createElement('td');
    cell.setAttribute('role', 'gridcell');
    cell.className = CELL_CLASSES[state];
    labelCell(cell, worldX, worldY, state === 1);
    return cell;
  }

  function createRow(worldY, originX, width, liveCells, trail1, trail2, trail3) {
    const tr = doc.createElement('tr');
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

    // Snapshot retained rows once so live HTMLCollection lookups are avoided.
    const retainedRows = Array.from(tbody.children);
    for (let y = top; y < bottom; y += 1) {
      const tr = retainedRows[y - top];
      for (let x = oldOriginX; x < left; x += 1) tr.removeChild(tr.firstElementChild);
      for (let x = oldOriginX + oldColumns; x > right; x -= 1) tr.removeChild(tr.lastElementChild);

      if (originX < left) {
        const leading = doc.createDocumentFragment();
        for (let x = originX; x < left; x += 1) {
          leading.appendChild(createCell(x, y, liveCells, trail1, trail2, trail3));
        }
        tr.prepend(leading);
      }
      if (right < originX + newColumns) {
        const trailing = doc.createDocumentFragment();
        for (let x = right; x < originX + newColumns; x += 1) {
          trailing.appendChild(createCell(x, y, liveCells, trail1, trail2, trail3));
        }
        tr.appendChild(trailing);
      }
    }

    if (originY < top) {
      const leadingRows = doc.createDocumentFragment();
      for (let y = originY; y < top; y += 1) {
        leadingRows.appendChild(createRow(y, originX, newColumns, liveCells, trail1, trail2, trail3));
      }
      tbody.prepend(leadingRows);
    }
    if (bottom < originY + newRows) {
      const trailingRows = doc.createDocumentFragment();
      for (let y = bottom; y < originY + newRows; y += 1) {
        trailingRows.appendChild(createRow(y, originX, newColumns, liveCells, trail1, trail2, trail3));
      }
      tbody.appendChild(trailingRows);
    }

    const rowElements = Array.from(tbody.children);
    const total = newColumns * newRows;

    columns = newColumns;
    rows = newRows;
    lastOriginX = originX;
    lastOriginY = originY;
    cells = new Array(total);
    visibleKeys = new Array(total);
    renderedState = new Uint8Array(total);
    ensureTrackingCapacity(total);
    activeCount = 0;

    for (let row = 0; row < rows; row += 1) {
      const y = originY + row;
      const rowCells = Array.from(rowElements[row].children);
      for (let col = 0; col < columns; col += 1) {
        const x = originX + col;
        const index = row * columns + col;
        const retained = x >= left && x < right && y >= top && y < bottom;
        const oldIndex = (y - oldOriginY) * oldColumns + x - oldOriginX;
        const key = retained ? oldKeys[oldIndex] : toKey(x, y);
        const state = retained ? oldState[oldIndex] : visualState(key, liveCells, trail1, trail2, trail3);
        cells[index] = rowCells[col];
        visibleKeys[index] = key;
        renderedState[index] = state;
        if (state !== 0) {
          activeIndices[activeCount++] = index;
        }
      }
    }

    invalidateMetrics();
    return true;
  }

  /** Build or rebuild the finite table grid for new dimensions. */
  function build(
    newColumns,
    newRows,
    originX,
    originY,
    liveCells,
    trail1 = EMPTY_TRAIL,
    trail2 = EMPTY_TRAIL,
    trail3 = EMPTY_TRAIL
  ) {
    if (columns > 0 && rows > 0 && resize(newColumns, newRows, originX, originY, liveCells, trail1, trail2, trail3)) {
      return;
    }

    columns = newColumns;
    rows = newRows;

    const total = columns * rows;
    cells = new Array(total);
    visibleKeys = new Array(total);
    renderedState = new Uint8Array(total);
    ensureTrackingCapacity(total);
    activeCount = 0;
    lastOriginX = originX;
    lastOriginY = originY;

    const fragment = doc.createDocumentFragment();
    for (let row = 0; row < rows; row += 1) {
      const tr = doc.createElement('tr');
      tr.setAttribute('role', 'row');
      const worldY = originY + row;

      for (let col = 0; col < columns; col += 1) {
        const worldX = originX + col;
        const idx = row * columns + col;
        const key = toKey(worldX, worldY);
        const state = visualState(key, liveCells, trail1, trail2, trail3);
        const cell = doc.createElement('td');
        cell.setAttribute('role', 'gridcell');
        cell.className = CELL_CLASSES[state];
        labelCell(cell, worldX, worldY, state === 1);
        cells[idx] = cell;
        visibleKeys[idx] = key;
        renderedState[idx] = state;
        if (state !== 0) {
          activeIndices[activeCount++] = idx;
        }
        tr.appendChild(cell);
      }
      fragment.appendChild(tr);
    }

    tbody.replaceChildren(fragment);
    invalidateMetrics();
  }

  /**
   * Differential O(active) render when viewport origin has not moved.
   * Only visits previously non-dead visible cells and current live/trail cells inside viewport.
   */
  function renderDifferential(originX, originY, liveCells, trail1, trail2, trail3) {
    currentStamp += 1;
    if (currentStamp === 0xffffffff) {
      dirtyStamp.fill(0);
      currentStamp = 1;
    }

    const stamp = currentStamp;
    let dirtyCount = 0;
    const maxX = originX + columns;
    const maxY = originY + rows;

    // 1. Mark all previously non-empty visible cells as candidates.
    for (let i = 0; i < activeCount; i += 1) {
      const idx = activeIndices[i];
      if (dirtyStamp[idx] !== stamp) {
        dirtyStamp[idx] = stamp;
        dirtyIndices[dirtyCount++] = idx;
      }
    }

    // 2. Mark all currently live or trailing cells inside the viewport.
    const markSet = (set) => {
      if (set.size === 0) return;
      for (const key of set) {
        const [x, y] = decodeKeyFast(key);
        if (x >= originX && x < maxX && y >= originY && y < maxY) {
          const idx = (y - originY) * columns + (x - originX);
          if (dirtyStamp[idx] !== stamp) {
            dirtyStamp[idx] = stamp;
            dirtyIndices[dirtyCount++] = idx;
          }
        }
      }
    };

    markSet(liveCells);
    markSet(trail1);
    markSet(trail2);
    markSet(trail3);

    // 3. Diff and apply DOM updates only to cells whose visual state changed.
    activeCount = 0;
    for (let i = 0; i < dirtyCount; i += 1) {
      const idx = dirtyIndices[i];
      const state = visualState(visibleKeys[idx], liveCells, trail1, trail2, trail3);
      if (state !== 0) {
        activeIndices[activeCount++] = idx;
      }
      const previousState = renderedState[idx];
      if (state !== previousState) {
        renderedState[idx] = state;
        cells[idx].className = CELL_CLASSES[state];
        if ((state === 1) !== (previousState === 1)) {
          const row = (idx / columns) | 0;
          const col = idx - row * columns;
          labelCell(cells[idx], originX + col, originY + row, state === 1);
        }
      }
    }
  }

  /** Incrementally update cell states and coordinate labels. */
  function render(
    originX,
    originY,
    liveCells,
    trail1 = EMPTY_TRAIL,
    trail2 = EMPTY_TRAIL,
    trail3 = EMPTY_TRAIL
  ) {
    if (columns === 0 || rows === 0) {
      return;
    }

    const dx = originX - lastOriginX;
    const dy = originY - lastOriginY;
    const originChanged = dx !== 0 || dy !== 0;

    // Fast path for normal generation ticks (stationary viewport).
    const total = columns * rows;
    if (
      !originChanged &&
      activeCount + liveCells.size + trail1.size + trail2.size + trail3.size < total * 0.65
    ) {
      renderDifferential(originX, originY, liveCells, trail1, trail2, trail3);
      return;
    }

    const canReuse = originChanged && Math.abs(dx) < columns && Math.abs(dy) < rows;
    if (canReuse) {
      const oldCells = cells;
      const oldKeys = visibleKeys;
      const oldState = renderedState;
      cells = new Array(oldCells.length);
      visibleKeys = new Array(oldKeys.length);
      renderedState = new Uint8Array(oldState.length);

      if (dy !== 0) {
        const fragment = doc.createDocumentFragment();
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
          const fragment = doc.createDocumentFragment();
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
    activeCount = 0;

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
        if (state !== 0) {
          activeIndices[activeCount++] = idx;
        }
        const previousState = renderedState[idx];
        if (state !== previousState) {
          renderedState[idx] = state;
          cells[idx].className = CELL_CLASSES[state];
        }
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
    const prevState = renderedState[index];
    const nextState = alive ? 1 : 0;
    if (prevState === nextState) {
      return;
    }
    renderedState[index] = nextState;
    if (prevState === 0 && nextState !== 0) {
      if (activeCount >= activeIndices.length) {
        rebuildActiveIndices();
      } else {
        activeIndices[activeCount++] = index;
      }
    } else if (prevState !== 0 && nextState === 0) {
      if (activeCount > columns * rows * 0.75) {
        rebuildActiveIndices();
      }
    }
    cells[index].className = CELL_CLASSES[nextState];
    labelCell(cells[index], lastOriginX + col, lastOriginY + row, alive);
  }

  /** Measure and cache grid bounds and cell pitch. */
  function getMetrics() {
    if (columns === 0 || rows === 0) {
      return null;
    }
    if (cachedMetrics) {
      return cachedMetrics;
    }
    const rect = tbody.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return null;
    }
    cachedMetrics = {
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      stepX: rect.width / columns,
      stepY: rect.height / rows,
      columns,
      rows
    };
    return cachedMetrics;
  }

  /**
   * Map viewport client coordinates to a grid cell in O(1) without DOM hit-testing.
   * @param {number} clientX
   * @param {number} clientY
   * @param {boolean} [clampToBoard=false]
   * @returns {{ col: number, row: number } | null}
   */
  function getCellAtPoint(clientX, clientY, clampToBoard = false) {
    const metrics = getMetrics();
    if (!metrics) {
      return null;
    }
    if (
      !clampToBoard &&
      (clientX < metrics.left || clientX >= metrics.right ||
       clientY < metrics.top || clientY >= metrics.bottom)
    ) {
      return null;
    }
    const rawCol = Math.floor((clientX - metrics.left) / metrics.stepX);
    const rawRow = Math.floor((clientY - metrics.top) / metrics.stepY);
    return {
      col: Math.max(0, Math.min(metrics.columns - 1, rawCol)),
      row: Math.max(0, Math.min(metrics.rows - 1, rawRow))
    };
  }

  return { build, render, setCell, getMetrics, getCellAtPoint, invalidateMetrics };
}
