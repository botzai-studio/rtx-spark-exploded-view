import { test } from 'node:test';
import assert from 'node:assert/strict';
import { panelContent } from '../public/js/inspect.mjs';

const components = [
  {
    id: 'n1x',
    label: 'RTX Spark N1X superchip',
    description: 'Superchip description.',
    size: [2.4, 0.2, 2.4],
    position: [-1.5, 0.75, -1.9],
    explodeOffset: [-1.5, 2.5, 0],
    color: '#76b900',
  },
  {
    id: 'memory',
    label: 'LPDDR5X unified memory',
    description: 'Memory description.',
    size: [2.4, 0.15, 1.2],
    position: [1.5, 0.72, -1.9],
    explodeOffset: [1.5, 2.5, 0],
    color: '#00c2ff',
  },
];

test('panelContent returns the memory record label and description', () => {
  assert.deepEqual(panelContent(components, 'memory'), {
    label: 'LPDDR5X unified memory',
    description: 'Memory description.',
  });
});

test('panelContent returns null for an unknown id', () => {
  assert.equal(panelContent(components, 'does-not-exist'), null);
  assert.equal(panelContent(components, null), null);
});

test('panelContent does not mutate its input', () => {
  const snapshot = JSON.parse(JSON.stringify(components));
  panelContent(components, 'memory');
  panelContent(components, 'does-not-exist');
  assert.deepEqual(components, snapshot);
});
