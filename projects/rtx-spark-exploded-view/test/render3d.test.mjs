import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  boxFaces,
  hitTest,
  project,
  shade,
  sortFaces,
} from '../public/js/render3d.mjs';

const CAMERA = { distance: 24, fovDeg: 45, width: 800, height: 600 };

function square(x0, y0, size = 10) {
  return [
    { x: x0, y: y0 },
    { x: x0 + size, y: y0 },
    { x: x0 + size, y: y0 + size },
    { x: x0, y: y0 + size },
  ];
}

test('a point at the origin projects to the canvas centre', () => {
  const point = project([0, 0, 0], CAMERA);
  assert.equal(point.x, 400);
  assert.equal(point.y, 300);
  assert.equal(point.depth, 24);
});

test('a nearer face sorts after a farther one', () => {
  const near = { id: 'near', depth: 5 };
  const far = { id: 'far', depth: 20 };
  assert.deepEqual(
    sortFaces([near, far]).map((face) => face.id),
    ['far', 'near'],
  );
});

test('hitTest returns the front-most of two overlapping faces and null for an empty point', () => {
  const faces = [
    { id: 'back', depth: 20, points: square(0, 0) },
    { id: 'front', depth: 5, points: square(5, 5) },
  ];
  assert.equal(hitTest(faces, 7, 7), 'front');
  assert.equal(hitTest(faces, 2, 2), 'back');
  assert.equal(hitTest(faces, 100, 100), null);
});

test('boxFaces returns six quads with unit outward normals', () => {
  const faces = boxFaces('box', [0, 0, 0], [2, 2, 2]);
  assert.equal(faces.length, 6);
  for (const face of faces) {
    assert.equal(face.corners.length, 4);
    const length = Math.hypot(...face.normal);
    assert.ok(Math.abs(length - 1) < 1e-9, 'normal should be a unit vector');
  }
});

test('shade returns a darker colour for a face turned away from the light', () => {
  const lit = shade('#ffffff', [0, 1, 0]);
  const unlit = shade('#ffffff', [0, -1, 0]);
  assert.notEqual(lit, unlit);
  assert.equal(unlit, 'rgb(89, 89, 89)');
});
