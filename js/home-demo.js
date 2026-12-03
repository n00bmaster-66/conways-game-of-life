'use strict';

import { loadPatternCatalog } from './data.js';
import { nextGeneration, parseKey, toKey } from './life.js';

// The validated catalog is the source of truth when served over HTTP. Local
// file previews cannot fetch it, so keep the same Gosper seed as a fallback.
const LOCAL_GUN = [
  [24, 0], [22, 1], [24, 1], [12, 2], [13, 2], [20, 2], [21, 2], [34, 2], [35, 2],
  [11, 3], [15, 3], [20, 3], [21, 3], [34, 3], [35, 3], [0, 4], [1, 4], [10, 4],
  [16, 4], [20, 4], [21, 4], [0, 5], [1, 5], [10, 5], [14, 5], [16, 5], [17, 5],
  [22, 5], [24, 5], [10, 6], [16, 6], [24, 6], [11, 7], [15, 7], [12, 8], [13, 8]
];

const COLUMNS = 72;
const ROWS = 40;
const CELL_SIZE = 8;
const REPLAY_GENERATIONS = 180;
const FRAME_DELAY = 40;

export async function initHomeDemo(doc = document) {
  const figure = doc.querySelector('[data-home-demo]');
  const canvas = figure?.querySelector('canvas');
  const toggle = figure?.querySelector('[data-demo-toggle]');
  const view = doc.defaultView;
  if (!figure || !canvas || !toggle || !view) return;

  let context;
  try {
    context = canvas.getContext('2d');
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

  const initialCells = new Set(seed.map(([x, y]) => toKey(x + 4, y + 6)));
  let cells = new Set(initialCells);
  let generation = 0;
  const motionPreference = view.matchMedia('(prefers-reduced-motion: reduce)');
  let playing = motionPreference.matches;
  let visible = true;
  let timer = null;

  function draw() {
    const tokens = view.getComputedStyle(canvas);
    context.fillStyle = tokens.getPropertyValue('--color-background').trim();
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.strokeStyle = tokens.getPropertyValue('--chrome-line').trim();
    context.lineWidth = 0.5;
    context.beginPath();
    for (let x = 0; x <= COLUMNS; x += 1) {
      context.moveTo(x * CELL_SIZE, 0);
      context.lineTo(x * CELL_SIZE, canvas.height);
    }
    for (let y = 0; y <= ROWS; y += 1) {
      context.moveTo(0, y * CELL_SIZE);
      context.lineTo(canvas.width, y * CELL_SIZE);
    }
    context.stroke();

    context.fillStyle = tokens.getPropertyValue('--color-cell-alive').trim();
    for (const key of cells) {
      const { x, y } = parseKey(key);
      if (x >= 0 && x < COLUMNS && y >= 0 && y < ROWS) {
        context.fillRect(x * CELL_SIZE + 1, y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);
      }
    }
  }

  function schedule() {
    if (timer !== null || !playing || !visible || doc.hidden || !figure.isConnected) return;
    timer = view.setTimeout(() => {
      timer = null;
      if (!playing || !visible || doc.hidden || !figure.isConnected) return;
      if (generation === REPLAY_GENERATIONS) {
        cells = new Set(initialCells);
        generation = 0;
      } else {
        cells = nextGeneration(cells);
        generation += 1;
      }
      draw();
      schedule();
    }, FRAME_DELAY);
  }

  function stopTimer() {
    if (timer !== null) view.clearTimeout(timer);
    timer = null;
  }

  function updateToggle() {
    toggle.textContent = playing ? 'Pause animation' : 'Play animation';
  }

  toggle.addEventListener('click', () => {
    playing = !playing;
    updateToggle();
    if (playing) schedule();
    else stopTimer();
  });
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) stopTimer();
    else schedule();
  });

  // Respect a newly enabled system preference without restarting an animation
  // that the visitor may have deliberately paused when the preference clears.
  motionPreference.addEventListener('change', (event) => {
    if (event.matches) {
      playing = false;
      stopTimer();
      updateToggle();
    }
  });

  if ('IntersectionObserver' in view) {
    const observer = new view.IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) schedule();
      else stopTimer();
    });
    observer.observe(figure);
  }

  draw();
  updateToggle();
  toggle.hidden = false;
  schedule();
}
