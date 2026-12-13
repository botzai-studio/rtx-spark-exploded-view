// Pure camera and explode maths for the exploded view. No DOM and no imports, so node:test can import it directly.

export const PITCH_LIMIT_DEG = 80;
export const DISTANCE_MIN = 8;
export const DISTANCE_MAX = 40;

// Clamps a number into [min, max]. Non-finite input is treated as 0 before clamping.
function clampRange(value, min, max) {
  const safe = Number.isFinite(value) ? value : 0;
  return Math.min(max, Math.max(min, safe));
}

// Clamps a number into [0, 1]. Non-finite input becomes 0.
export function clamp01(value) {
  return clampRange(value, 0, 1);
}

// Moves each coordinate linearly from position toward position + explodeOffset. t is clamped to 0..1.
export function explodedPosition(position, explodeOffset, t) {
  const fraction = clamp01(t);
  return position.map((value, index) => value + explodeOffset[index] * fraction);
}

// Keeps the view pitch within -80 to 80 degrees.
export function clampPitch(degrees) {
  return clampRange(degrees, -PITCH_LIMIT_DEG, PITCH_LIMIT_DEG);
}

// Keeps the camera distance within 8 to 40 scene units.
export function clampDistance(distance) {
  return clampRange(distance, DISTANCE_MIN, DISTANCE_MAX);
}
