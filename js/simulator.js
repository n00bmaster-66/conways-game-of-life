'use strict';

import { initHeader } from './header.js';
import { nextGeneration, toKey } from './life.js';
import { createBoard } from './board.js';
import {
  loadPatternCatalog,
  loadPreferences,
  savePreferences,
  SIMULATOR_LIMITS,
  validateGridColumns,
  validateSpeed
} from './data.js';

const DRAG_THRESHOLD_PX = 6;
const PAN_BUTTON_STEP = 5;

const ARROW_DELTAS = Object.freeze({
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0]
});

/**
 * Clamp an integer to [min, max].
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Rotate around the pattern's bounding box so all offsets remain nonnegative.
// Coordinates grow downward on the board, so 90 degrees is clockwise.
function orientPattern(pattern, direction) {
  const { width, height, cells } = pattern;
  switch (direction) {
    case '90':
      return { width: height, height: width, cells: cells.map(([x, y]) => [height - 1 - y, x]) };
    case '180':
      return { width: height, height: width, cells: cells.map(([x, y]) => [width - 1 - x, height - 1 - y]) };
    case '270':
      return { width: height, height: width, cells: cells.map(([x, y]) => [y, width - 1 - x]) };
    default:
      return pattern;
  }
}

/**
 * Initialize the simulator page, state, controls, board, and data loading.
 */
function initSimulatorPage() {
  initHeader(document);

  const boardTable = document.querySelector('.life-board');
  const controlsSection = document.querySelector('.sim-controls');
  if (!(boardTable instanceof HTMLTableElement) || !controlsSection) {
    return;
  }

  const runButton = controlsSection.querySelector('[data-action="run"]');
  const stopButton = controlsSection.querySelector('[data-action="stop"]');
  const stepButton = controlsSection.querySelector('[data-action="step"]');
  const resetButton = controlsSection.querySelector('[data-action="reset"]');
  const speedInput = document.getElementById('speed-range');
  const sizeInput = document.getElementById('size-range');
  const speedOutput = controlsSection.querySelector('[data-output="speed"]');
  const sizeOutput = controlsSection.querySelector('[data-output="size"]');
  const trailToggle = document.getElementById('trail-toggle');
  const gridToggle = document.getElementById('grid-toggle');
  const patternSelect = document.getElementById('pattern-select');
  const directionSelect = document.getElementById('pattern-direction');
  const placePatternButton = controlsSection.querySelector('[data-action="place-pattern"]');
  const siteHeader = document.querySelector('.site-header');

  const statEls = {
    generation: document.querySelector('[data-stat="generation"]'),
    population: document.querySelector('[data-stat="population"]'),
    status: document.querySelector('[data-stat="status"]'),
    origin: document.querySelector('[data-stat="origin"]'),
    position: document.querySelector('[data-stat="position"]')
  };

  const initialPrefs = loadPreferences();

  const state = {
    liveCells: new Set(),
    // Trails are visual history only; they never enter the Life calculation.
    trail1: new Set(),
    trail2: new Set(),
    trail3: new Set(),
    trailsEnabled: trailToggle instanceof HTMLInputElement ? trailToggle.checked : true,
    generation: 0,
    running: false,
    speed: initialPrefs.speed,
    viewport: {
      originX: -Math.floor(initialPrefs.columns / 2),
      originY: -Math.floor(initialPrefs.rows / 2),
      columns: initialPrefs.columns,
      rows: initialPrefs.rows
    }
  };

  /** @type {Map<string, { id: string, name: string, width: number, height: number, cells: ReadonlyArray<readonly [number, number]> }>} */
  const patternsById = new Map();
  let patternsLoaded = false;
  let timerId = null;
  let tickProgress = 0;
  let progressUpdatedAt = null;
  let panRafId = null;
  let pendingPanOrigin = null;
  let activeGesture = null;
  let pendingGrid = null;
  let resizeRafId = null;
  let resizeSaveTimerId = null;
  let hoveredPointer = null;
  let lastHoveredText = '—';

  const board = createBoard(boardTable);

  function syncSliderReadouts(speedValue, columnsValue, rowsValue) {
    const speedText = `${speedValue} gen/s`;
    if (speedOutput && speedOutput.textContent !== speedText) {
      speedOutput.textContent = speedText;
    }
    if (speedInput instanceof HTMLInputElement) {
      speedInput.setAttribute('aria-valuetext', `${speedValue} generations per second`);
    }

    const sizeText = `${columnsValue} × ${rowsValue}`;
    if (sizeOutput && sizeOutput.textContent !== sizeText) {
      sizeOutput.textContent = sizeText;
    }
    if (sizeInput instanceof HTMLInputElement) {
      sizeInput.setAttribute('aria-valuetext', `${columnsValue} by ${rowsValue} cells`);
    }
  }

  // O(1) coordinate calculation via cached board geometry — zero DOM hit-testing.
  function syncHoveredPosition() {
    let value = '—';
    if (hoveredPointer) {
      const cell = board.getCellAtPoint(hoveredPointer.x, hoveredPointer.y, false);
      if (cell) {
        value = `(${state.viewport.originX + cell.col}, ${state.viewport.originY + cell.row})`;
      }
    }
    if (value !== lastHoveredText) {
      lastHoveredText = value;
      if (statEls.position) {
        statEls.position.textContent = value;
      }
    }
  }

  function syncStats() {
    const statusText = state.running ? 'Running' : 'Paused';
    const values = {
      generation: String(state.generation),
      population: String(state.liveCells.size),
      status: statusText,
      origin: `(${state.viewport.originX}, ${state.viewport.originY})`
    };
    for (const [name, value] of Object.entries(values)) {
      const element = statEls[name];
      if (element && element.textContent !== value) {
        element.textContent = value;
      }
    }
    if (statEls.status) {
      const runningFlag = String(state.running);
      if (statEls.status.dataset.running !== runningFlag) {
        statEls.status.dataset.running = runningFlag;
      }
    }
  }

  function syncControls() {
    if (runButton instanceof HTMLButtonElement) {
      runButton.disabled = state.running;
    }
    if (stepButton instanceof HTMLButtonElement) {
      stepButton.disabled = state.running;
    }
    if (stopButton instanceof HTMLButtonElement) {
      stopButton.disabled = !state.running;
    }

    if (speedInput instanceof HTMLInputElement && speedInput.value !== String(state.speed)) {
      speedInput.value = String(state.speed);
    }

    const displayedCols = pendingGrid?.columns ?? state.viewport.columns;
    const displayedRows = pendingGrid?.rows ?? state.viewport.rows;
    if (sizeInput instanceof HTMLInputElement && sizeInput.value !== String(displayedCols)) {
      sizeInput.value = String(displayedCols);
    }

    syncSliderReadouts(state.speed, displayedCols, displayedRows);

    const hasPatterns = patternsLoaded && patternsById.size > 0;
    if (patternSelect instanceof HTMLSelectElement) {
      patternSelect.disabled = !hasPatterns || state.running;
    }
    if (directionSelect instanceof HTMLSelectElement) {
      directionSelect.disabled = !hasPatterns || state.running;
    }
    if (placePatternButton instanceof HTMLButtonElement) {
      placePatternButton.disabled = !hasPatterns || state.running;
    }
  }

  function renderAll() {
    board.render(
      state.viewport.originX,
      state.viewport.originY,
      state.liveCells,
      state.trail1,
      state.trail2,
      state.trail3
    );
    syncStats();
  }

  function clearScheduledTick() {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  }

  function updateTickProgress(now) {
    if (progressUpdatedAt !== null) {
      tickProgress += (now - progressUpdatedAt) * state.speed / 1000;
    }
    progressUpdatedAt = now;
  }

  function resetTickProgress() {
    tickProgress = 0;
    progressUpdatedAt = null;
  }

  function scheduleNextTick() {
    clearScheduledTick();
    if (!state.running || document.hidden) {
      return;
    }
    updateTickProgress(performance.now());
    const delayMs = Math.max(0, Math.round((1 - tickProgress) * 1000 / state.speed));
    timerId = window.setTimeout(runScheduledTick, delayMs);
  }

  function advanceOneGeneration() {
    if (!Number.isSafeInteger(state.generation + 1)) {
      throw new RangeError('Generation counter exceeded safe integer bounds.');
    }
    const nextCells = nextGeneration(state.liveCells);

    if (state.trailsEnabled) {
      const nextTrail1 = new Set();
      const nextTrail2 = new Set();
      const nextTrail3 = new Set();
      for (const key of state.liveCells) {
        if (!nextCells.has(key)) nextTrail1.add(key);
      }
      for (const key of state.trail1) {
        if (!nextCells.has(key)) nextTrail2.add(key);
      }
      for (const key of state.trail2) {
        if (!nextCells.has(key)) nextTrail3.add(key);
      }
      state.trail1 = nextTrail1;
      state.trail2 = nextTrail2;
      state.trail3 = nextTrail3;
    } else if (state.trail1.size > 0 || state.trail2.size > 0 || state.trail3.size > 0) {
      state.trail1.clear();
      state.trail2.clear();
      state.trail3.clear();
    }

    state.liveCells = nextCells;
    state.generation += 1;
  }

  function runScheduledTick() {
    timerId = null;
    if (!state.running || document.hidden) {
      return;
    }

    tickProgress = 0;
    progressUpdatedAt = performance.now();

    try {
      advanceOneGeneration();
      renderAll();
      scheduleNextTick();
    } catch (error) {
      stopRun();
      console.error('Simulation stopped due to an error.', error);
    }
  }

  function startRun() {
    if (state.running) {
      return;
    }
    cancelActiveGesture();
    state.running = true;
    resetTickProgress();
    syncControls();
    syncStats();
    scheduleNextTick();
  }

  function stopRun() {
    clearScheduledTick();
    resetTickProgress();
    if (!state.running) {
      return;
    }
    state.running = false;
    syncControls();
    syncStats();
  }

  function stepOnce() {
    if (state.running) {
      return;
    }
    try {
      advanceOneGeneration();
      renderAll();
    } catch (error) {
      console.error('Could not advance generation.', error);
    }
  }

  function resetSimulation() {
    clearScheduledTick();
    resetTickProgress();
    cancelActiveGesture();
    state.running = false;
    state.liveCells = new Set();
    state.trail1.clear();
    state.trail2.clear();
    state.trail3.clear();
    state.generation = 0;
    syncControls();
    renderAll();
  }

  function panViewport(deltaCols, deltaRows) {
    if (!Number.isSafeInteger(deltaCols) || !Number.isSafeInteger(deltaRows)) {
      return false;
    }
    const nextOriginX = state.viewport.originX + deltaCols;
    const nextOriginY = state.viewport.originY + deltaRows;

    if (!Number.isSafeInteger(nextOriginX) || !Number.isSafeInteger(nextOriginY)) {
      return false;
    }

    if (nextOriginX === state.viewport.originX && nextOriginY === state.viewport.originY) {
      return false;
    }

    state.viewport.originX = nextOriginX;
    state.viewport.originY = nextOriginY;
    renderAll();
    syncHoveredPosition();
    return true;
  }

  function resizeViewport(newColumns, newRows) {
    if (newColumns === state.viewport.columns && newRows === state.viewport.rows) {
      return;
    }

    cancelActiveGesture();

    const centerX = state.viewport.originX + Math.floor(state.viewport.columns / 2);
    const centerY = state.viewport.originY + Math.floor(state.viewport.rows / 2);
    const nextOriginX = centerX - Math.floor(newColumns / 2);
    const nextOriginY = centerY - Math.floor(newRows / 2);

    if (!Number.isSafeInteger(nextOriginX) || !Number.isSafeInteger(nextOriginY)) {
      return;
    }

    state.viewport.columns = newColumns;
    state.viewport.rows = newRows;
    state.viewport.originX = nextOriginX;
    state.viewport.originY = nextOriginY;

    board.build(
      state.viewport.columns,
      state.viewport.rows,
      state.viewport.originX,
      state.viewport.originY,
      state.liveCells,
      state.trail1,
      state.trail2,
      state.trail3
    );
    syncControls();
    syncStats();
    syncHoveredPosition();
  }

  function saveCurrentPreferences() {
    savePreferences({
      speed: state.speed,
      columns: state.viewport.columns,
      rows: state.viewport.rows
    });
  }

  function flushGridResize() {
    if (resizeRafId !== null) {
      window.cancelAnimationFrame(resizeRafId);
      resizeRafId = null;
    }
    if (!pendingGrid) {
      return;
    }
    const grid = pendingGrid;
    pendingGrid = null;
    resizeViewport(grid.columns, grid.rows);
  }

  function queueGridResize(grid) {
    pendingGrid = grid;
    syncSliderReadouts(state.speed, grid.columns, grid.rows);
    if (resizeRafId === null) {
      resizeRafId = window.requestAnimationFrame(flushGridResize);
    }
  }

  // Persist wheel changes after the gesture instead of blocking every frame
  // with a synchronous localStorage write.
  function scheduleGridPreferenceSave() {
    window.clearTimeout(resizeSaveTimerId);
    resizeSaveTimerId = window.setTimeout(() => {
      resizeSaveTimerId = null;
      flushGridResize();
      saveCurrentPreferences();
    }, 200);
  }

  function setWorldCellAlive(worldX, worldY, alive) {
    const key = toKey(worldX, worldY);
    const currentlyAlive = state.liveCells.has(key);
    if (currentlyAlive === alive) {
      return false;
    }
    if (alive) {
      state.liveCells.add(key);
    } else {
      state.liveCells.delete(key);
    }
    state.trail1.delete(key);
    state.trail2.delete(key);
    state.trail3.delete(key);
    board.setCell(worldX - state.viewport.originX, worldY - state.viewport.originY, alive);
    return true;
  }

  function toggleGridCell(col, row) {
    const worldX = state.viewport.originX + col;
    const worldY = state.viewport.originY + row;
    const key = toKey(worldX, worldY);

    setWorldCellAlive(worldX, worldY, !state.liveCells.has(key));
    syncStats();
  }

  function paintLineAlive(fromCol, fromRow, toCol, toRow) {
    let x0 = fromCol;
    let y0 = fromRow;
    const x1 = toCol;
    const y1 = toRow;

    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let mutated = false;

    while (true) {
      if (setWorldCellAlive(state.viewport.originX + x0, state.viewport.originY + y0, true)) {
        mutated = true;
      }
      if (x0 === x1 && y0 === y1) {
        break;
      }
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        y0 += sy;
      }
    }

    if (mutated) {
      syncStats();
    }
  }

  function gridCellFromPointer(clientX, clientY, metrics) {
    const rawCol = Math.floor((clientX - metrics.left) / metrics.stepX);
    const rawRow = Math.floor((clientY - metrics.top) / metrics.stepY);
    return {
      col: clamp(rawCol, 0, metrics.columns - 1),
      row: clamp(rawRow, 0, metrics.rows - 1)
    };
  }

  function flushPendingPan() {
    panRafId = null;
    if (!pendingPanOrigin) {
      return;
    }
    const { x, y } = pendingPanOrigin;
    pendingPanOrigin = null;
    if (x !== state.viewport.originX || y !== state.viewport.originY) {
      state.viewport.originX = x;
      state.viewport.originY = y;
      renderAll();
      syncHoveredPosition();
    }
  }

  function cancelActiveGesture() {
    if (panRafId !== null) {
      window.cancelAnimationFrame(panRafId);
      panRafId = null;
    }
    if (pendingPanOrigin) {
      flushPendingPan();
    }
    if (!activeGesture) {
      return;
    }
    const pointerId = activeGesture.pointerId;
    activeGesture = null;
    if (boardTable.hasPointerCapture(pointerId)) {
      boardTable.releasePointerCapture(pointerId);
    }
    boardTable.classList.remove('is-panning');
  }

  function placeSelectedPattern() {
    if (state.running || !(patternSelect instanceof HTMLSelectElement)) {
      return;
    }

    const pattern = patternsById.get(patternSelect.value);
    if (!pattern) {
      return;
    }

    const oriented = orientPattern(pattern, directionSelect?.value);
    const baseX = Math.floor(
      state.viewport.originX + (state.viewport.columns - oriented.width) / 2
    );
    const baseY = Math.floor(
      state.viewport.originY + (state.viewport.rows - oriented.height) / 2
    );

    try {
      const translatedKeys = oriented.cells.map(([dx, dy]) => toKey(baseX + dx, baseY + dy));
      for (let i = 0; i < translatedKeys.length; i += 1) {
        state.liveCells.add(translatedKeys[i]);
        state.trail1.delete(translatedKeys[i]);
        state.trail2.delete(translatedKeys[i]);
        state.trail3.delete(translatedKeys[i]);
      }
      renderAll();
    } catch (error) {
      console.error('Could not place pattern.', error);
    }
  }

  function populatePatternSelect(patterns) {
    if (!(patternSelect instanceof HTMLSelectElement)) {
      return;
    }

    patternsById.clear();
    const fragment = document.createDocumentFragment();

    for (const pattern of patterns) {
      patternsById.set(pattern.id, pattern);
      const option = document.createElement('option');
      option.value = pattern.id;
      option.textContent = pattern.name;
      fragment.appendChild(option);
    }

    patternSelect.replaceChildren(fragment);
    patternsLoaded = patternsById.size > 0;
    syncControls();
  }

  async function initPatterns() {
    const result = await loadPatternCatalog();
    if (!result.ok) {
      if (patternSelect instanceof HTMLSelectElement) {
        const option = document.createElement('option');
        option.value = '';
        option.textContent = 'Patterns unavailable';
        patternSelect.replaceChildren(option);
      }
      patternsLoaded = false;
      syncControls();
      console.error(result.error);
      return;
    }

    populatePatternSelect(result.patterns);
  }

  // Initial board build and control synchronization.
  board.build(
    state.viewport.columns,
    state.viewport.rows,
    state.viewport.originX,
    state.viewport.originY,
    state.liveCells,
    state.trail1,
    state.trail2,
    state.trail3
  );
  if (trailToggle instanceof HTMLInputElement) {
    boardTable.classList.toggle('are-trails-hidden', !trailToggle.checked);
  }
  if (gridToggle instanceof HTMLInputElement) {
    boardTable.classList.toggle('grid-hidden', !gridToggle.checked);
  }
  syncControls();
  syncStats();
  initPatterns();

  // Delegated control bar interactions.
  controlsSection.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }

    const actionButton = target.closest('button[data-action]');
    if (actionButton instanceof HTMLButtonElement && controlsSection.contains(actionButton)) {
      switch (actionButton.dataset.action) {
        case 'run':
          startRun();
          break;
        case 'stop':
          stopRun();
          break;
        case 'step':
          stepOnce();
          break;
        case 'reset':
          resetSimulation();
          break;
        case 'place-pattern':
          placeSelectedPattern();
          break;
        default:
          break;
      }
    }
  });

  controlsSection.addEventListener('input', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    if (target === speedInput) {
      const validSpeed = validateSpeed(Number(target.value));
      if (validSpeed === null) {
        target.value = String(state.speed);
        return;
      }
      const speedChanged = validSpeed !== state.speed;
      if (speedChanged && state.running && !document.hidden) {
        updateTickProgress(performance.now());
      }
      state.speed = validSpeed;
      syncSliderReadouts(
        state.speed,
        pendingGrid?.columns ?? state.viewport.columns,
        pendingGrid?.rows ?? state.viewport.rows
      );
      if (state.running && speedChanged) {
        scheduleNextTick();
      }
      return;
    }

    if (target === sizeInput) {
      const validGrid = validateGridColumns(Number(target.value));
      if (validGrid) {
        // Coalesce DOM grid rebuilds to one per animation frame while keeping
        // the numeric readout instantaneously synchronized.
        queueGridResize(validGrid);
      }
    }
  });

  controlsSection.addEventListener('change', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    if (target === trailToggle) {
      state.trailsEnabled = target.checked;
      boardTable.classList.toggle('are-trails-hidden', !target.checked);
      if (!target.checked) {
        state.trail1.clear();
        state.trail2.clear();
        state.trail3.clear();
        renderAll();
      }
      return;
    }

    if (target === gridToggle) {
      boardTable.classList.toggle('grid-hidden', !target.checked);
      return;
    }

    if (target === speedInput) {
      const validSpeed = validateSpeed(Number(target.value));
      if (validSpeed !== null) {
        state.speed = validSpeed;
        saveCurrentPreferences();
      }
      return;
    }

    if (target === sizeInput) {
      const validGrid = validateGridColumns(Number(target.value));
      if (!validGrid) {
        target.value = String(state.viewport.columns);
        return;
      }
      pendingGrid = validGrid;
      flushGridResize();
      saveCurrentPreferences();
    }
  });

  // Pan without requiring board focus, while leaving form controls their arrow keys.
  document.addEventListener('keydown', (event) => {
    const delta = ARROW_DELTAS[event.key];
    const target = event.target;
    if (
      !delta || event.defaultPrevented ||
      event.ctrlKey || event.altKey || event.metaKey ||
      (target instanceof Element && (target.closest('input, select, textarea') || target.isContentEditable))
    ) {
      return;
    }
    event.preventDefault();
    cancelActiveGesture();
    const step = event.shiftKey ? PAN_BUTTON_STEP : 1;
    panViewport(delta[0] * step, delta[1] * step);
  });

  // Scrolling over the board resizes it, regardless of keyboard focus.
  function resizeWithWheel(event) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.deltaY === 0) {
      return;
    }
    event.preventDefault();
    const currentColumns = pendingGrid?.columns ?? state.viewport.columns;
    const nextColumns = clamp(
      currentColumns + Math.sign(event.deltaY) * SIMULATOR_LIMITS.columnStep,
      SIMULATOR_LIMITS.minColumns,
      SIMULATOR_LIMITS.maxColumns
    );
    const grid = validateGridColumns(nextColumns);
    if (grid && nextColumns !== currentColumns) {
      if (sizeInput instanceof HTMLInputElement) {
        sizeInput.value = String(nextColumns);
      }
      queueGridResize(grid);
      scheduleGridPreferenceSave();
    }
  }

  const boardViewport = boardTable.closest('.board-viewport');
  boardViewport?.addEventListener('wheel', resizeWithWheel, { passive: false });

  boardTable.addEventListener('contextmenu', (event) => event.preventDefault());

  function invalidateGeometryAndHover() {
    board.invalidateMetrics();
    syncHoveredPosition();
  }

  function trackHoveredPosition(event) {
    if (event.pointerType === 'touch') {
      return;
    }
    hoveredPointer = { x: event.clientX, y: event.clientY };
    syncHoveredPosition();
  }

  boardTable.addEventListener('pointerenter', trackHoveredPosition);
  boardTable.addEventListener('pointermove', trackHoveredPosition);
  boardTable.addEventListener('pointerleave', () => {
    hoveredPointer = null;
    syncHoveredPosition();
  });

  window.addEventListener('scroll', invalidateGeometryAndHover, { passive: true });
  window.addEventListener('resize', invalidateGeometryAndHover);
  siteHeader?.addEventListener('transitionend', invalidateGeometryAndHover);

  // Pointer/touch gestures for drawing strokes and panning.
  boardTable.addEventListener('pointerdown', (event) => {
    if (activeGesture !== null) {
      return;
    }
    if (event.button !== 0 && event.button !== 2) {
      return;
    }
    const gestureType = event.button === 2 ? 'pan' : 'draw';
    boardTable.focus({ preventScroll: true });
    board.invalidateMetrics();
    const metrics = board.getMetrics();
    if (!metrics) {
      return;
    }
    const coords = gridCellFromPointer(event.clientX, event.clientY, metrics);

    activeGesture = {
      pointerId: event.pointerId,
      type: gestureType,
      startX: event.clientX,
      startY: event.clientY,
      lastCol: coords.col,
      lastRow: coords.row,
      startOriginX: state.viewport.originX,
      startOriginY: state.viewport.originY,
      metrics,
      hasDragged: false
    };
    boardTable.setPointerCapture(event.pointerId);
    if (gestureType === 'draw') {
      toggleGridCell(coords.col, coords.row);
    }
  });

  function moveGesture(event) {
    if (!activeGesture || event.pointerId !== activeGesture.pointerId) {
      return;
    }

    const dxPx = event.clientX - activeGesture.startX;
    const dyPx = event.clientY - activeGesture.startY;

    if (activeGesture.type === 'draw') {
      const nextCell = gridCellFromPointer(event.clientX, event.clientY, activeGesture.metrics);
      if (nextCell.col !== activeGesture.lastCol || nextCell.row !== activeGesture.lastRow) {
        activeGesture.hasDragged = true;
        paintLineAlive(activeGesture.lastCol, activeGesture.lastRow, nextCell.col, nextCell.row);
        activeGesture.lastCol = nextCell.col;
        activeGesture.lastRow = nextCell.row;
      }
      return;
    }

    if (!activeGesture.hasDragged) {
      if (Math.hypot(dxPx, dyPx) < DRAG_THRESHOLD_PX) {
        return;
      }
      activeGesture.hasDragged = true;
      boardTable.classList.add('is-panning');
    }

    if (activeGesture.type === 'pan') {
      const deltaCols = Math.round(dxPx / activeGesture.metrics.stepX);
      const deltaRows = Math.round(dyPx / activeGesture.metrics.stepY);
      const targetOriginX = activeGesture.startOriginX - deltaCols;
      const targetOriginY = activeGesture.startOriginY - deltaRows;

      if (
        Number.isSafeInteger(targetOriginX) &&
        Number.isSafeInteger(targetOriginY)
      ) {
        pendingPanOrigin = { x: targetOriginX, y: targetOriginY };
        if (panRafId === null) {
          panRafId = window.requestAnimationFrame(flushPendingPan);
        }
      }
    }
  }

  window.addEventListener('pointermove', moveGesture);

  function finishGesture(event) {
    if (!activeGesture || event.pointerId !== activeGesture.pointerId) {
      return;
    }

    if (event.type === 'pointerup') {
      moveGesture(event);
    }

    cancelActiveGesture();
  }

  window.addEventListener('pointerup', finishGesture);
  window.addEventListener('pointercancel', finishGesture);
  boardTable.addEventListener('lostpointercapture', finishGesture);
  window.addEventListener('blur', cancelActiveGesture);

  // Page visibility & exit lifecycle cleanup (ARCHITECTURE.md 8).
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearScheduledTick();
      resetTickProgress();
    } else if (state.running && timerId === null) {
      scheduleNextTick();
    }
  });

  window.addEventListener('pagehide', () => {
    flushGridResize();
    window.clearTimeout(resizeSaveTimerId);
    saveCurrentPreferences();
    clearScheduledTick();
    resetTickProgress();
    cancelActiveGesture();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSimulatorPage, { once: true });
} else {
  initSimulatorPage();
}
