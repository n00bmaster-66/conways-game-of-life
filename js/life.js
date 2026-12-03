'use strict';

// Reusable scratch buffers for the dense neighborhood path to eliminate
// per-generation typed-array allocations and GC churn.
let coordBuffer = new Float64Array(512);
let countsBuffer = new Uint8Array(0);
let touchedBuffer = new Int32Array(512);

const MAX_DENSE_AREA = 4_000_000;

/**
 * Normalize -0 to 0 and validate that a coordinate is a safe integer.
 * @param {unknown} value
 * @returns {number}
 */
export function assertSafeCoord(value) {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`Invalid cell coordinate: ${String(value)}`);
  }
  return value === 0 ? 0 : value;
}

/**
 * Encode two integer world coordinates into a canonical "x,y" key.
 * @param {number} x
 * @param {number} y
 * @returns {string}
 */
export function toKey(x, y) {
  const safeX = assertSafeCoord(x);
  const safeY = assertSafeCoord(y);
  return `${safeX},${safeY}`;
}

/**
 * Parse a canonical signed base-10 integer slice [start, end) without RegExp.
 * Accepts "0", "-0", or optional "-" followed by [1-9][0-9]* within safe integer range.
 * @param {string} str
 * @param {number} start
 * @param {number} end
 * @returns {{ value: number, isNegativeZero: boolean } | null}
 */
function parseCanonicalSlice(str, start, end) {
  if (start >= end) {
    return null;
  }

  let idx = start;
  let negative = false;
  if (str.charCodeAt(idx) === 45) {
    negative = true;
    idx += 1;
    if (idx >= end) {
      return null;
    }
  }

  const first = str.charCodeAt(idx);
  if (first < 48 || first > 57) {
    return null;
  }

  // Disallow leading zeros such as "01" or "-00".
  if (first === 48) {
    if (idx + 1 !== end) {
      return null;
    }
    return { value: 0, isNegativeZero: negative };
  }

  let magnitude = first - 48;
  for (idx += 1; idx < end; idx += 1) {
    const code = str.charCodeAt(idx);
    if (code < 48 || code > 57) {
      return null;
    }
    magnitude = magnitude * 10 + (code - 48);
  }

  const value = negative ? -magnitude : magnitude;
  if (!Number.isSafeInteger(value)) {
    return null;
  }
  return { value, isNegativeZero: false };
}

/**
 * Decode and validate a canonical "x,y" coordinate key.
 * @param {unknown} key
 * @returns {{ x: number, y: number }}
 */
export function parseKey(key) {
  if (typeof key !== 'string') {
    throw new RangeError(`Invalid coordinate key: ${String(key)}`);
  }

  const commaIndex = key.indexOf(',');
  if (commaIndex <= 0 || commaIndex === key.length - 1) {
    throw new RangeError(`Invalid coordinate key: ${key}`);
  }

  const parsedX = parseCanonicalSlice(key, 0, commaIndex);
  const parsedY = parseCanonicalSlice(key, commaIndex + 1, key.length);
  if (!parsedX || !parsedY) {
    throw new RangeError(`Invalid coordinate key: ${key}`);
  }

  return { x: parsedX.value, y: parsedY.value };
}

/**
 * Compute the next Conway's Game of Life generation without mutating input.
 * Rules: B3/S23 on an unbounded integer coordinate plane.
 * @param {Set<string>} liveCells
 * @returns {Set<string>}
 */
export function nextGeneration(liveCells) {
  if (!(liveCells instanceof Set)) {
    throw new TypeError('liveCells must be a Set of coordinate keys.');
  }

  const population = liveCells.size;
  if (population === 0) {
    return new Set();
  }

  const neededCoords = population * 2;
  if (coordBuffer.length < neededCoords) {
    coordBuffer = new Float64Array(neededCoords * 2);
  }

  let coordIndex = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let hasNonCanonicalZero = false;

  for (const key of liveCells) {
    if (typeof key !== 'string') {
      throw new RangeError(`Invalid coordinate key: ${String(key)}`);
    }
    const commaIndex = key.indexOf(',');
    if (commaIndex <= 0 || commaIndex === key.length - 1) {
      throw new RangeError(`Invalid coordinate key: ${key}`);
    }
    const parsedX = parseCanonicalSlice(key, 0, commaIndex);
    const parsedY = parseCanonicalSlice(key, commaIndex + 1, key.length);
    if (!parsedX || !parsedY) {
      throw new RangeError(`Invalid coordinate key: ${key}`);
    }

    const x = parsedX.value;
    const y = parsedY.value;

    if (
      !Number.isSafeInteger(x - 1) || !Number.isSafeInteger(x + 1) ||
      !Number.isSafeInteger(y - 1) || !Number.isSafeInteger(y + 1)
    ) {
      throw new RangeError('Simulation exceeded safe integer coordinate limits.');
    }

    coordBuffer[coordIndex++] = x;
    coordBuffer[coordIndex++] = y;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (parsedX.isNegativeZero || parsedY.isNegativeZero) {
      hasNonCanonicalZero = true;
    }
  }

  const width = maxX - minX + 3;
  const height = maxY - minY + 3;
  const area = width * height;

  // Fast O(L) dense-indexed path: tracks only touched cells (at most 9 * L),
  // avoiding both full-grid scanning and clearing unused buffer space.
  if (!hasNonCanonicalZero && area <= MAX_DENSE_AREA && area <= Math.max(population * 64, 65536)) {
    if (countsBuffer.length < area) {
      countsBuffer = new Uint8Array(area);
    }
    const maxTouched = population * 9;
    if (touchedBuffer.length < maxTouched) {
      touchedBuffer = new Int32Array(maxTouched * 2);
    }

    const counts = countsBuffer;
    const touched = touchedBuffer;
    let touchedLen = 0;

    for (let i = 0; i < coordIndex; i += 2) {
      const idx = (coordBuffer[i + 1] - minY + 1) * width + (coordBuffer[i] - minX + 1);

      if (counts[idx] === 0) touched[touchedLen++] = idx;
      counts[idx] |= 16;

      const nw = idx - width - 1;
      if (counts[nw] === 0) touched[touchedLen++] = nw;
      counts[nw] += 1;

      const n = idx - width;
      if (counts[n] === 0) touched[touchedLen++] = n;
      counts[n] += 1;

      const ne = idx - width + 1;
      if (counts[ne] === 0) touched[touchedLen++] = ne;
      counts[ne] += 1;

      const w = idx - 1;
      if (counts[w] === 0) touched[touchedLen++] = w;
      counts[w] += 1;

      const e = idx + 1;
      if (counts[e] === 0) touched[touchedLen++] = e;
      counts[e] += 1;

      const sw = idx + width - 1;
      if (counts[sw] === 0) touched[touchedLen++] = sw;
      counts[sw] += 1;

      const s = idx + width;
      if (counts[s] === 0) touched[touchedLen++] = s;
      counts[s] += 1;

      const se = idx + width + 1;
      if (counts[se] === 0) touched[touchedLen++] = se;
      counts[se] += 1;
    }

    const nextCells = new Set();
    const baseX = minX - 1;
    const baseY = minY - 1;

    for (let i = 0; i < touchedLen; i += 1) {
      const idx = touched[i];
      const cell = counts[idx];
      counts[idx] = 0;
      const neighbors = cell & 15;
      if (neighbors === 3 || (neighbors === 2 && (cell & 16))) {
        const row = (idx / width) | 0;
        const col = idx - row * width;
        nextCells.add(`${baseX + col},${baseY + row}`);
      }
    }

    return nextCells;
  }

  // Sparse fallback for arbitrarily far-apart populations or non-canonical -0 keys.
  const neighborCounts = new Map();

  for (let i = 0; i < coordIndex; i += 2) {
    const x = coordBuffer[i];
    const y = coordBuffer[i + 1];

    for (let ny = y - 1; ny <= y + 1; ny += 1) {
      let row = neighborCounts.get(ny);
      if (!row) {
        row = new Map();
        neighborCounts.set(ny, row);
      }

      for (let nx = x - 1; nx <= x + 1; nx += 1) {
        if (nx === x && ny === y) {
          continue;
        }
        row.set(nx, (row.get(nx) ?? 0) + 1);
      }
    }
  }

  const nextCells = new Set();

  for (const [y, row] of neighborCounts) {
    for (const [x, count] of row) {
      if (count === 3) {
        nextCells.add(`${x},${y}`);
      } else if (count === 2) {
        const candidateKey = `${x},${y}`;
        if (liveCells.has(candidateKey)) {
          nextCells.add(candidateKey);
        }
      }
    }
  }

  return nextCells;
}
