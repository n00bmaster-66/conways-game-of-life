'use strict';

import { loadPatternCatalog } from './data.js';
import { nextGeneration, parseKey, toKey } from './life.js';

// Verified Gosper glider gun fallback for local file previews where fetch is blocked.
const LOCAL_GUN = [
  [24, 0], [22, 1], [24, 1], [12, 2], [13, 2], [20, 2], [21, 2], [34, 2], [35, 2],
  [11, 3], [15, 3], [20, 3], [21, 3], [34, 3], [35, 3], [0, 4], [1, 4], [10, 4],
  [16, 4], [20, 4], [21, 4], [0, 5], [1, 5], [10, 5], [14, 5], [16, 5], [17, 5],
  [22, 5], [24, 5], [10, 6], [16, 6], [24, 6], [11, 7], [15, 7], [12, 8], [13, 8]
];

const COLUMNS = 72;
const ROWS = 40;
const CELL_SIZE = 8;
const LOGICAL_WIDTH = COLUMNS * CELL_SIZE;
const LOGICAL_HEIGHT = ROWS * CELL_SIZE;
const REPLAY_GENERATIONS = 180;
const STEP_MS = 95;

/**
 * Decode a trusted "x,y" coordinate string without regex overhead.
 * @param {string} key
 * @returns {[number, number]}
 */
function fastCoords(key) {
  const comma = key.indexOf(',');
  if (comma === -1) {
    const parsed = parseKey(key);
    return [parsed.x, parsed.y];
  }
  return [Number(key.slice(0, comma)), Number(key.slice(comma + 1))];
}

export async function initHomeDemo(doc = document) {
  const figure = doc.querySelector('[data-home-demo]');
  const canvas = figure?.querySelector('canvas');
  const toggle = figure?.querySelector('[data-demo-toggle]');
  const counterEl = figure?.querySelector('[data-demo-counter]');
  const view = doc.defaultView;
  if (!figure || !canvas || !toggle || !view) return;

  let context;
  try {
    context = canvas.getContext('2d', { alpha: false });
  } catch {
    canvas.hidden = true;
    return;
  }
  if (!context) {
    canvas.hidden = true;
    return;
  }

  let seed = LOCAL_GUN;
  if (view.location.protocol !== 'file:') {
    const result = await loadPatternCatalog();
    const pattern = result.ok && result.patterns.find((item) => item.id === 'gosper-glider-gun');
    if (pattern) seed = pattern.cells;
  }

  // Read CSS custom properties once instead of forcing style recalculation every frame.
  const styles = view.getComputedStyle(canvas);
  const palette = {
    dead: styles.getPropertyValue('--color-cell-dead').trim() || '#faf8f3',
    grid: styles.getPropertyValue('--color-cell-grid').trim() || '#ddd6c7',
    alive: styles.getPropertyValue('--color-cell-alive').trim() || '#181816',
    trail1: styles.getPropertyValue('--color-cell-trail-1').trim() || 'rgba(184, 52, 32, 0.28)',
    trail2: styles.getPropertyValue('--color-cell-trail-2').trim() || 'rgba(184, 52, 32, 0.15)'
  };

  // Size canvas for sharp HiDPI output and pre-render the static drafting grid once.
  const dpr = Math.min(view.devicePixelRatio || 1, 2);
  canvas.width = Math.round(LOGICAL_WIDTH * dpr);
  canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
  context.setTransform(dpr, 0, 0, dpr, 0, 0);

  const gridCanvas = doc.createElement('canvas');
  gridCanvas.width = canvas.width;
  gridCanvas.height = canvas.height;
  const gridCtx = gridCanvas.getContext('2d', { alpha: false });
  if (gridCtx) {
    gridCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gridCtx.fillStyle = palette.dead;
    gridCtx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    gridCtx.strokeStyle = palette.grid;
    gridCtx.lineWidth = 0.75;
    gridCtx.beginPath();
    for (let x = 1; x < COLUMNS; x += 1) {
      const px = x * CELL_SIZE + 0.5;
      gridCtx.moveTo(px, 0);
      gridCtx.lineTo(px, LOGICAL_HEIGHT);
    }
    for (let y = 1; y < ROWS; y += 1) {
      const py = y * CELL_SIZE + 0.5;
      gridCtx.moveTo(0, py);
      gridCtx.lineTo(LOGICAL_WIDTH, py);
    }
    gridCtx.stroke();
  }

  const initialCells = new Set(seed.map(([x, y]) => toKey(x + 4, y + 6)));
  let cells = new Set(initialCells);
  let trail1 = new Set();
  let trail2 = new Set();
  let generation = 0;

  // Respect prefers-reduced-motion: play by default unless reduced motion is requested.
  const motionPreference = view.matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !motionPreference.matches;
  let visible = true;
  let rafId = null;
  let lastTimestamp = null;
  let accumulator = 0;

  function updateCounter() {
    if (!counterEl) return;
    const padded = String(generation).padStart(3, '0');
    counterEl.textContent = `Gen ${padded} / ${REPLAY_GENERATIONS}`;
  }

  function paintSet(set, fillStyle, inset) {
    if (set.size === 0) return;
    context.fillStyle = fillStyle;
    const size = CELL_SIZE - inset * 2;
    for (const key of set) {
      const [x, y] = fastCoords(key);
      if (x >= 0 && x < COLUMNS && y >= 0 && y < ROWS) {
        context.fillRect(x * CELL_SIZE + inset, y * CELL_SIZE + inset, size, size);
      }
    }
  }

  function draw() {
    if (gridCtx) {
      context.drawImage(gridCanvas, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    } else {
      context.fillStyle = palette.dead;
      context.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    paintSet(trail2, palette.trail2, 1);
    paintSet(trail1, palette.trail1, 1);
    paintSet(cells, palette.alive, 1);
    updateCounter();
  }

  function stepDemo() {
    if (generation === REPLAY_GENERATIONS) {
      cells = new Set(initialCells);
      trail1.clear();
      trail2.clear();
      generation = 0;
      return;
    }

    const next = nextGeneration(cells);
    const nextTrail2 = new Set();
    const nextTrail1 = new Set();

    for (const key of trail1) {
      if (!next.has(key)) nextTrail2.add(key);
    }
    for (const key of cells) {
      if (!next.has(key)) nextTrail1.add(key);
    }

    cells = next;
    trail1 = nextTrail1;
    trail2 = nextTrail2;
    generation += 1;
  }

  function stopLoop() {
    if (rafId !== null) {
      view.cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTimestamp = null;
    accumulator = 0;
  }

  function frame(timestamp) {
    rafId = null;
    if (!playing || !visible || doc.hidden || !figure.isConnected) {
      lastTimestamp = null;
      return;
    }

    if (lastTimestamp !== null) {
      // Clamp delta so background stalls never trigger catch-up bursts.
      accumulator += Math.min(timestamp - lastTimestamp, STEP_MS * 2);
      if (accumulator >= STEP_MS) {
        accumulator -= STEP_MS;
        stepDemo();
        draw();
      }
    }
    lastTimestamp = timestamp;
    rafId = view.requestAnimationFrame(frame);
  }

  function startLoop() {
    if (rafId !== null || !playing || !visible || doc.hidden || !figure.isConnected) {
      return;
    }
    lastTimestamp = null;
    accumulator = 0;
    rafId = view.requestAnimationFrame(frame);
  }

  function updateToggle() {
    toggle.textContent = playing ? 'Pause' : 'Play';
    toggle.setAttribute(
      'aria-label',
      playing ? 'Pause Gosper glider gun animation' : 'Play Gosper glider gun animation'
    );
  }

  toggle.addEventListener('click', () => {
    playing = !playing;
    updateToggle();
    if (playing) startLoop();
    else stopLoop();
  });

  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) stopLoop();
    else startLoop();
  });

  motionPreference.addEventListener('change', (event) => {
    if (event.matches) {
      playing = false;
      stopLoop();
      updateToggle();
    }
  });

  if ('IntersectionObserver' in view) {
    const observer = new view.IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) startLoop();
      else stopLoop();
    });
    observer.observe(figure);
  }

  draw();
  updateToggle();
  toggle.hidden = false;
  startLoop();
}
