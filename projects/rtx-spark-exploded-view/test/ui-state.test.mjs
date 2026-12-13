import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KEYS, loadState, saveState } from '../public/js/ui-state.mjs';

const validIds = {
  components: ['chassis', 'battery', 'memory'],
  comparisonGpus: ['rtx-5090-laptop', 'rtx-5070-ti-laptop'],
};

// Plain in-memory storage with the same method names as Storage.
function memoryStorage() {
  const items = new Map();
  return {
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: (key) => items.delete(key),
    keys: () => [...items.keys()],
  };
}

test('round-trip: saved selection and comparison GPU are restored with an in-memory storage', () => {
  const storage = memoryStorage();
  saveState(storage, { selectedPart: 'battery', comparisonGpu: 'rtx-5070-ti-laptop' });
  assert.deepEqual(loadState(storage, validIds), {
    selectedPart: 'battery',
    comparisonGpu: 'rtx-5070-ti-laptop',
  });
  assert.deepEqual(storage.keys().sort(), [KEYS.comparisonGpu, KEYS.selectedPart].sort());
});

test('an unknown stored id falls back to the default', () => {
  const storage = memoryStorage();
  storage.setItem(KEYS.selectedPart, 'not-a-component');
  storage.setItem(KEYS.comparisonGpu, 'not-a-gpu');
  assert.deepEqual(loadState(storage, validIds), {
    selectedPart: null,
    comparisonGpu: 'rtx-5090-laptop',
  });
});

test('a storage whose getItem and setItem throw leaves defaults and does not throw', () => {
  const broken = {
    getItem() {
      throw new Error('storage blocked');
    },
    setItem() {
      throw new Error('storage blocked');
    },
    removeItem() {
      throw new Error('storage blocked');
    },
  };
  assert.doesNotThrow(() => {
    assert.deepEqual(loadState(broken, validIds), {
      selectedPart: null,
      comparisonGpu: 'rtx-5090-laptop',
    });
    saveState(broken, { selectedPart: 'battery', comparisonGpu: 'rtx-5070-ti-laptop' });
  });
});
