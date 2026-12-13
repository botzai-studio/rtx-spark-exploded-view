import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COMPARISON_ROWS, NOT_LISTED, buildRows } from '../public/js/compare.mjs';

// Fixtures for the cell rule. Figures are allowed in tests; public/js holds none.
const laptopFixture = {
  name: 'Fixture laptop',
  gpuCores: 6144,
  unifiedMemoryGB: 128,
  memoryType: 'LPDDR5X unified',
  memoryBus: '256-bit',
  memoryBandwidth: 'Up to 300 GB/s (theoretical)',
  powerDraw: '45-80 W TDP',
  aiPerformance: '1 petaflop (FP4)',
};

const gpuFixture = {
  name: 'Fixture GPU',
  gpuCores: 10496,
  vramGB: 24,
  memoryType: 'GDDR7 (dedicated to the GPU)',
  memoryBus: '256-bit',
  memoryBandwidth: '896 GB/s',
  tgp: null,
  aiPerformance: '1824 AI TOPS',
};

test('buildRows returns seven rows in COMPARISON_ROWS order', () => {
  const rows = buildRows(laptopFixture, gpuFixture);
  assert.equal(COMPARISON_ROWS.length, 7);
  assert.equal(rows.length, 7);
  assert.deepEqual(
    rows.map((row) => row.label),
    COMPARISON_ROWS.map((row) => row.label),
  );
});

test('buildRows renders a null tgp as "Not listed"', () => {
  const rows = buildRows(laptopFixture, gpuFixture);
  const power = rows.find((row) => row.label === 'Power');
  assert.equal(power.gpu, NOT_LISTED);
  assert.equal(power.gpu, 'Not listed');
});

test('buildRows renders unifiedMemoryGB 128 as "128 GB" from a fixture', () => {
  const rows = buildRows(laptopFixture, gpuFixture);
  const memorySize = rows.find((row) => row.label === 'Memory size');
  assert.equal(memorySize.laptop, '128 GB');
  assert.equal(memorySize.gpu, '24 GB');
});

test('buildRows leaves string values unchanged', () => {
  const rows = buildRows(laptopFixture, gpuFixture);
  const byLabel = Object.fromEntries(rows.map((row) => [row.label, row]));
  assert.equal(byLabel['Memory type'].laptop, laptopFixture.memoryType);
  assert.equal(byLabel['Memory type'].gpu, gpuFixture.memoryType);
  assert.equal(byLabel['Memory bus'].laptop, '256-bit');
  assert.equal(byLabel['Memory bandwidth'].gpu, '896 GB/s');
  assert.equal(byLabel['AI performance'].laptop, '1 petaflop (FP4)');
});
