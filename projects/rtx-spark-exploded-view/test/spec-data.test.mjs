import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateSpecs } from '../public/js/spec-data.mjs';

const specsPath = fileURLToPath(new URL('../public/data/specs.json', import.meta.url));
const loadBundled = () => JSON.parse(readFileSync(specsPath, 'utf8'));

test('the bundled specs.json passes validation', () => {
  assert.deepEqual(validateSpecs(loadBundled()), []);
});

test('a missing laptop field fails', () => {
  const data = loadBundled();
  delete data.laptop.name;
  const errors = validateSpecs(data);
  assert.ok(errors.includes('laptop.name is required'), errors.join('\n'));
});

test('a string in gpuCores fails', () => {
  const data = loadBundled();
  data.laptop.gpuCores = '6144';
  const errors = validateSpecs(data);
  assert.ok(errors.includes('laptop.gpuCores must be a finite number'), errors.join('\n'));
});

test('a null outside tgp fails', () => {
  const data = loadBundled();
  data.laptop.memoryType = null;
  const errors = validateSpecs(data);
  assert.ok(errors.includes('laptop.memoryType must not be null'), errors.join('\n'));
});

test('a duplicate component id fails', () => {
  const data = loadBundled();
  data.components[1].id = data.components[0].id;
  const errors = validateSpecs(data);
  assert.ok(
    errors.includes(`components[1].id "${data.components[0].id}" is duplicated`),
    errors.join('\n'),
  );
});
