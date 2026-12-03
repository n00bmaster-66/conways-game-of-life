'use strict';

export const PREFERENCES_STORAGE_KEY = 'conway-life:preferences:v1';

export const DEFAULT_PREFERENCES = Object.freeze({
  speed: 5,
  columns: 80,
  rows: 40
});

export const SIMULATOR_LIMITS = Object.freeze({
  minSpeed: 1,
  maxSpeed: 30,
  minColumns: 20,
  maxColumns: 120,
  columnStep: 2
});

const CATALOG_LIMITS = Object.freeze({
  version: 1,
  maxPatterns: 32,
  maxIdLength: 40,
  maxNameLength: 80,
  maxCells: 4096,
  maxOffset: 1024
});

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/;

/**
 * Check whether a value is a non-null plain object (not an array).
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validate a simulation speed integer within [minSpeed, maxSpeed].
 * @param {unknown} value
 * @returns {number | null}
 */
export function validateSpeed(value) {
  if (!Number.isSafeInteger(value)) {
    return null;
  }
  if (value < SIMULATOR_LIMITS.minSpeed || value > SIMULATOR_LIMITS.maxSpeed) {
    return null;
  }
  return value;
}

/**
 * Validate a visible grid column count and derive its 2:1 row count.
 * @param {unknown} value
 * @returns {{ columns: number, rows: number } | null}
 */
export function validateGridColumns(value) {
  if (!Number.isSafeInteger(value)) {
    return null;
  }
  if (
    value < SIMULATOR_LIMITS.minColumns ||
    value > SIMULATOR_LIMITS.maxColumns ||
    value % SIMULATOR_LIMITS.columnStep !== 0
  ) {
    return null;
  }
  return {
    columns: value,
    rows: value / 2
  };
}

/**
 * Validate a preferences payload against schema version 1 and approved bounds.
 * @param {unknown} raw
 * @returns {{ speed: number, columns: number, rows: number } | null}
 */
export function validatePreferences(raw) {
  if (!isPlainObject(raw) || raw.version !== 1) {
    return null;
  }

  const speed = validateSpeed(raw.speed);
  const grid = validateGridColumns(raw.columns);

  if (speed === null || grid === null || raw.rows !== grid.rows) {
    return null;
  }

  return {
    speed,
    columns: grid.columns,
    rows: grid.rows
  };
}

/**
 * Load and validate user preferences from localStorage, falling back to defaults.
 * @param {Storage | null} [storage]
 * @returns {{ speed: number, columns: number, rows: number }}
 */
export function loadPreferences(storage = globalThis.localStorage ?? null) {
  if (!storage || typeof storage.getItem !== 'function') {
    return { ...DEFAULT_PREFERENCES };
  }

  try {
    const rawText = storage.getItem(PREFERENCES_STORAGE_KEY);
    if (typeof rawText !== 'string' || rawText.length === 0 || rawText.length > 512) {
      return { ...DEFAULT_PREFERENCES };
    }
    const parsed = JSON.parse(rawText);
    const validated = validatePreferences(parsed);
    return validated ?? { ...DEFAULT_PREFERENCES };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

/**
 * Persist validated preferences without throwing on restricted storage.
 * @param {{ speed: number, columns: number, rows: number }} prefs
 * @param {Storage | null} [storage]
 * @returns {boolean}
 */
export function savePreferences(prefs, storage = globalThis.localStorage ?? null) {
  if (!storage || typeof storage.setItem !== 'function') {
    return false;
  }

  const validated = validatePreferences({
    version: 1,
    speed: prefs?.speed,
    columns: prefs?.columns,
    rows: prefs?.rows
  });

  if (!validated) {
    return false;
  }

  try {
    storage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        speed: validated.speed,
        columns: validated.columns,
        rows: validated.rows
      })
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Validate one pattern entry and compute its normalized bounding dimensions.
 * @param {unknown} entry
 * @param {Set<string>} seenIds
 * @returns {{ id: string, name: string, width: number, height: number, cells: ReadonlyArray<readonly [number, number]> }}
 */
function validatePatternEntry(entry, seenIds) {
  if (!isPlainObject(entry)) {
    throw new Error('Pattern entry must be an object.');
  }

  const { id, name, cells } = entry;

  if (
    typeof id !== 'string' ||
    id.length === 0 ||
    id.length > CATALOG_LIMITS.maxIdLength ||
    !SLUG_PATTERN.test(id)
  ) {
    throw new Error('Pattern entry contains an invalid identifier.');
  }

  if (seenIds.has(id)) {
    throw new Error(`Duplicate pattern identifier: ${id}`);
  }
  seenIds.add(id);

  if (typeof name !== 'string' || CONTROL_CHAR_PATTERN.test(name)) {
    throw new Error(`Pattern "${id}" contains invalid name characters.`);
  }
  const cleanName = name.trim();
  if (cleanName.length === 0 || cleanName.length > CATALOG_LIMITS.maxNameLength) {
    throw new Error(`Pattern "${id}" name must be between 1 and ${CATALOG_LIMITS.maxNameLength} characters.`);
  }

  if (!Array.isArray(cells) || cells.length === 0 || cells.length > CATALOG_LIMITS.maxCells) {
    throw new Error(`Pattern "${id}" must provide 1 to ${CATALOG_LIMITS.maxCells} cells.`);
  }

  const seenCells = new Set();
  const normalizedCells = [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -1;
  let maxY = -1;

  for (let i = 0; i < cells.length; i += 1) {
    const pair = cells[i];
    if (!Array.isArray(pair) || pair.length !== 2) {
      throw new Error(`Pattern "${id}" contains a malformed coordinate pair.`);
    }

    const [x, y] = pair;
    if (
      !Number.isSafeInteger(x) ||
      !Number.isSafeInteger(y) ||
      x < 0 ||
      x > CATALOG_LIMITS.maxOffset ||
      y < 0 ||
      y > CATALOG_LIMITS.maxOffset
    ) {
      throw new Error(`Pattern "${id}" contains an out-of-range coordinate.`);
    }

    const coordKey = `${x},${y}`;
    if (seenCells.has(coordKey)) {
      throw new Error(`Pattern "${id}" contains duplicate coordinate ${coordKey}.`);
    }
    seenCells.add(coordKey);

    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;

    normalizedCells.push(Object.freeze([x, y]));
  }

  if (minX !== 0 || minY !== 0) {
    throw new Error(`Pattern "${id}" coordinates must be normalized with minimum x and y equal to 0.`);
  }

  return Object.freeze({
    id,
    name: cleanName,
    width: maxX + 1,
    height: maxY + 1,
    cells: Object.freeze(normalizedCells)
  });
}

/**
 * Validate a parsed pattern catalog JSON payload.
 * Rejects malformed entries without partially accepting the catalog.
 * @param {unknown} payload
 * @returns {ReadonlyArray<{ id: string, name: string, width: number, height: number, cells: ReadonlyArray<readonly [number, number]> }>}
 */
export function validatePatternCatalog(payload) {
  if (!isPlainObject(payload) || payload.version !== CATALOG_LIMITS.version) {
    throw new Error('Pattern catalog version is missing or unsupported.');
  }

  if (
    !Array.isArray(payload.patterns) ||
    payload.patterns.length === 0 ||
    payload.patterns.length > CATALOG_LIMITS.maxPatterns
  ) {
    throw new Error('Pattern catalog list must contain 1 to 32 patterns.');
  }

  const seenIds = new Set();
  const validated = payload.patterns.map((entry) => validatePatternEntry(entry, seenIds));
  return Object.freeze(validated);
}

/**
 * Fetch and validate the same-origin pattern catalog.
 * @param {(input: URL | RequestInfo, init?: RequestInit) => Promise<Response>} [fetchImpl]
 * @returns {Promise<{ ok: true, patterns: ReturnType<typeof validatePatternCatalog> } | { ok: false, error: string }>}
 */
export async function loadPatternCatalog(fetchImpl = globalThis.fetch?.bind(globalThis)) {
  if (typeof fetchImpl !== 'function') {
    return { ok: false, error: 'Pattern loading is unavailable in this browser.' };
  }

  try {
    const catalogUrl = new URL('../data/patterns.json', import.meta.url);
    if (globalThis.location && catalogUrl.origin !== globalThis.location.origin) {
      return { ok: false, error: 'Blocked non-same-origin pattern catalog request.' };
    }

    const response = await fetchImpl(catalogUrl, {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' }
    });

    if (!response.ok) {
      return {
        ok: false,
        error: `Could not load predefined patterns (HTTP ${response.status}).`
      };
    }

    const rawJson = await response.json();
    const patterns = validatePatternCatalog(rawJson);
    return { ok: true, patterns };
  } catch {
    return {
      ok: false,
      error: 'Could not load predefined patterns; manual drawing and simulation remain available.'
    };
  }
}
