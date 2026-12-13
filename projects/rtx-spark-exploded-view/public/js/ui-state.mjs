// UI state persistence for the RTX Spark exploded view (subtask 06).
//
// Only the two keys in KEYS are ever written. Storage is passed in as a parameter, so
// test/ui-state.test.mjs can use plain-object fakes. Every storage call is inside try/catch,
// so blocked or throwing storage leaves the page working with defaults.
//
// validIds is { components: string[], comparisonGpus: string[] }: the ids that exist in specs.json.

export const KEYS = Object.freeze({
  selectedPart: 'rtxSpark.selectedPart',
  comparisonGpu: 'rtxSpark.comparisonGpu',
});

function idList(list) {
  return Array.isArray(list) ? list : [];
}

// Defaults: no selected part, and the first ComparisonGPU id.
export function defaultState(validIds) {
  return {
    selectedPart: null,
    comparisonGpu: idList(validIds?.comparisonGpus)[0] ?? null,
  };
}

function readKey(storage, key) {
  try {
    const value = storage.getItem(key);
    return typeof value === 'string' ? value : null;
  } catch {
    return null;
  }
}

function writeKey(storage, key, value) {
  try {
    if (value === null || value === undefined) {
      storage.removeItem(key);
    } else {
      storage.setItem(key, String(value));
    }
  } catch {
    // Blocked or full storage: the page keeps working with the current in-memory state.
  }
}

// Restores both values. A stored value is used only if it matches an existing id; otherwise the default is used.
export function loadState(storage, validIds) {
  const defaults = defaultState(validIds);
  const storedPart = readKey(storage, KEYS.selectedPart);
  const storedGpu = readKey(storage, KEYS.comparisonGpu);
  return {
    selectedPart: idList(validIds?.components).includes(storedPart) ? storedPart : defaults.selectedPart,
    comparisonGpu: idList(validIds?.comparisonGpus).includes(storedGpu) ? storedGpu : defaults.comparisonGpu,
  };
}

// Saves both values. A null selectedPart clears its key, so only the two R09 keys are touched.
export function saveState(storage, state) {
  writeKey(storage, KEYS.selectedPart, state?.selectedPart ?? null);
  writeKey(storage, KEYS.comparisonGpu, state?.comparisonGpu ?? null);
}
