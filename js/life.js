'use strict';

const CANONICAL_KEY_PATTERN = /^-?(?:0|[1-9]\d*),-?(?:0|[1-9]\d*)$/;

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
 * Decode and validate a canonical "x,y" coordinate key.
 * @param {unknown} key
 * @returns {{ x: number, y: number }}
 */
export function parseKey(key) {
  if (typeof key !== 'string' || !CANONICAL_KEY_PATTERN.test(key)) {
    throw new RangeError(`Invalid coordinate key: ${String(key)}`);
  }

  const commaIndex = key.indexOf(',');
  const x = Number(key.slice(0, commaIndex));
  const y = Number(key.slice(commaIndex + 1));

  return {
    x: assertSafeCoord(x),
    y: assertSafeCoord(y)
  };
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

  if (liveCells.size === 0) {
    return new Set();
  }

  // Parse and validate once, then choose a compact representation when cells
  // occupy a reasonably small area. Far-apart patterns use the sparse path.
  const coordinates = new Float64Array(liveCells.size * 2);
  let coordinateIndex = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let hasNonCanonicalZero = false;

  for (const key of liveCells) {
    const { x, y } = parseKey(key);

    if (
      !Number.isSafeInteger(x - 1) || !Number.isSafeInteger(x + 1) ||
      !Number.isSafeInteger(y - 1) || !Number.isSafeInteger(y + 1)
    ) {
      throw new RangeError('Simulation exceeded safe integer coordinate limits.');
    }

    coordinates[coordinateIndex++] = x;
    coordinates[coordinateIndex++] = y;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    // The public parser accepts -0, so preserve its existing Set semantics.
    hasNonCanonicalZero ||= key.startsWith('-0,') || key.endsWith(',-0');
  }

  const width = maxX - minX + 3;
  const height = maxY - minY + 3;
  const area = width * height;
  if (!hasNonCanonicalZero && area <= liveCells.size * 12 && area <= 4000000) {
    // Low bits contain neighbor counts; bit 4 records a living cell. The
    // one-cell padding keeps all eight neighbors inside the typed array.
    const counts = new Uint8Array(area);
    for (let i = 0; i < coordinates.length; i += 2) {
      const index = (coordinates[i + 1] - minY + 1) * width + (coordinates[i] - minX + 1);
      counts[index] |= 16;
      counts[index - width - 1] += 1;
      counts[index - width] += 1;
      counts[index - width + 1] += 1;
      counts[index - 1] += 1;
      counts[index + 1] += 1;
      counts[index + width - 1] += 1;
      counts[index + width] += 1;
      counts[index + width + 1] += 1;
    }

    const nextCells = new Set();
    for (let row = 0; row < height; row += 1) {
      for (let column = 0; column < width; column += 1) {
        const cell = counts[row * width + column];
        const neighbors = cell & 15;
        if (neighbors === 3 || (neighbors === 2 && (cell & 16))) {
          nextCells.add(`${minX - 1 + column},${minY - 1 + row}`);
        }
      }
    }
    return nextCells;
  }

  // Numeric maps avoid a temporary coordinate string for every neighbor.
  const neighborCounts = new Map();

  for (let i = 0; i < coordinates.length; i += 2) {
    const x = coordinates[i];
    const y = coordinates[i + 1];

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
