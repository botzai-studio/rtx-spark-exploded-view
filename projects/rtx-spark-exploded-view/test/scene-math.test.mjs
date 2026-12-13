import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clamp01, clampDistance, clampPitch, explodedPosition } from '../public/js/scene-math.mjs';

test('explodedPosition gives the collapsed position at t = 0, the midpoint at t = 0.5, and the exploded position at t = 1', () => {
  const position = [1, 2, 3];
  const offset = [0, 4, -2];
  assert.deepEqual(explodedPosition(position, offset, 0), [1, 2, 3]);
  assert.deepEqual(explodedPosition(position, offset, 0.5), [1, 4, 2]);
  assert.deepEqual(explodedPosition(position, offset, 1), [1, 6, 1]);
});

test('explodedPosition clamps t outside 0..1', () => {
  const position = [1, 2, 3];
  const offset = [0, 4, -2];
  assert.deepEqual(explodedPosition(position, offset, -1), [1, 2, 3]);
  assert.deepEqual(explodedPosition(position, offset, 3), [1, 6, 1]);
});

test('clamp01 keeps values in [0, 1] and maps non-finite input to 0', () => {
  assert.equal(clamp01(-0.5), 0);
  assert.equal(clamp01(0.25), 0.25);
  assert.equal(clamp01(2), 1);
  assert.equal(clamp01(Number.NaN), 0);
});

test('clampPitch keeps pitch within -80 to 80 degrees', () => {
  assert.equal(clampPitch(25), 25);
  assert.equal(clampPitch(90), 80);
  assert.equal(clampPitch(-100), -80);
  assert.equal(clampPitch(-80), -80);
});

test('clampDistance keeps camera distance within 8 to 40 scene units', () => {
  assert.equal(clampDistance(24), 24);
  assert.equal(clampDistance(4), 8);
  assert.equal(clampDistance(50), 40);
  assert.equal(clampDistance(40), 40);
});
