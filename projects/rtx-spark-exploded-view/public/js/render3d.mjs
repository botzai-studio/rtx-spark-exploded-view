// Pure geometry for the hand-drawn Canvas 2D viewer: rotate, project, cull, sort, shade, and hit-test.
// No DOM access and no imports, so node:test can import it directly.
//
// Coordinates: world space is +x right, +y up, +z toward the default viewing side.
// A camera looks at `target`. Points are first rotated by yaw (about Y) and then by pitch (about X),
// both in degrees. Positive pitch tips the top of the model toward the viewer. After rotation the
// camera sits `distance` units along +z and looks down -z.

const LIGHT_DIRECTION = normalise([0.4, 0.8, 0.45]);
const AMBIENT = 0.35;
const DIFFUSE = 0.65;
const FALLBACK_RGB = [0x55, 0x60, 0x7a];

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

function normalise(vector) {
  const length = Math.hypot(vector[0], vector[1], vector[2]) || 1;
  return [vector[0] / length, vector[1] / length, vector[2] / length];
}

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function subtract(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function averagePoint(points) {
  const sum = points.reduce(
    (total, point) => [total[0] + point[0], total[1] + point[1], total[2] + point[2]],
    [0, 0, 0],
  );
  return sum.map((value) => value / points.length);
}

function parseColour(value) {
  const match = /^#([0-9a-f]{6})$/i.exec(typeof value === 'string' ? value.trim() : '');
  if (!match) {
    return FALLBACK_RGB;
  }
  const packed = Number.parseInt(match[1], 16);
  return [(packed >> 16) & 255, (packed >> 8) & 255, packed & 255];
}

// Rotates a point (or a direction) about Y by yawDeg, then about X by pitchDeg.
export function rotate(point, yawDeg = 0, pitchDeg = 0) {
  const [x, y, z] = point;
  const yaw = toRadians(yawDeg);
  const pitch = toRadians(pitchDeg);
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);

  const x1 = x * cosYaw + z * sinYaw;
  const z1 = z * cosYaw - x * sinYaw;
  const y2 = y * cosPitch - z1 * sinPitch;
  const z2 = y * sinPitch + z1 * cosPitch;
  return [x1, y2, z2];
}

// Projects a world point to canvas pixels. camera = {distance, fovDeg, width, height, yaw?, pitch?, target?}.
// depth is the distance in front of the camera; points with depth <= 0 are behind it.
export function project(point, camera) {
  const target = camera.target ?? [0, 0, 0];
  const [x, y, z] = rotate(subtract(point, target), camera.yaw ?? 0, camera.pitch ?? 0);
  const depth = camera.distance - z;
  const focal = camera.height / 2 / Math.tan(toRadians(camera.fovDeg) / 2);
  const scale = depth > 0 ? focal / depth : 0;
  return {
    x: camera.width / 2 + x * scale,
    y: camera.height / 2 - y * scale,
    depth,
  };
}

// Six quads for an axis-aligned box centred on `centre` with edge lengths `size`.
// Each quad has an outward unit normal and four world-space corners.
export function boxFaces(id, centre, size) {
  const half = size.map((edge) => edge / 2);
  const faces = [];
  for (let axis = 0; axis < 3; axis += 1) {
    const [first, second] = [0, 1, 2].filter((index) => index !== axis);
    for (const sign of [-1, 1]) {
      const normal = [0, 0, 0];
      normal[axis] = sign;
      const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([u, v]) => {
        const offset = [0, 0, 0];
        offset[axis] = sign * half[axis];
        offset[first] = u * half[first];
        offset[second] = v * half[second];
        return [centre[0] + offset[0], centre[1] + offset[1], centre[2] + offset[2]];
      });
      faces.push({ id, normal, corners });
    }
  }
  return faces;
}

// Flat colour for a face: the base colour scaled by ambient plus diffuse light from the fixed direction.
export function shade(color, normal) {
  const [red, green, blue] = parseColour(color);
  const lambert = Math.max(0, dot(normalise(normal), LIGHT_DIRECTION));
  const factor = AMBIENT + DIFFUSE * lambert;
  return `rgb(${Math.round(red * factor)}, ${Math.round(green * factor)}, ${Math.round(blue * factor)})`;
}

// Rotates and projects faces, drops back faces and faces with any corner behind the camera.
// Each returned face keeps its input fields and adds points (canvas x, y, depth) and a mean depth.
export function projectFaces(faces, camera) {
  const target = camera.target ?? [0, 0, 0];
  const yaw = camera.yaw ?? 0;
  const pitch = camera.pitch ?? 0;
  const eye = [0, 0, camera.distance];
  const visible = [];
  for (const face of faces) {
    const viewCentre = rotate(subtract(averagePoint(face.corners), target), yaw, pitch);
    const viewNormal = rotate(face.normal, yaw, pitch);
    if (dot(viewNormal, subtract(eye, viewCentre)) <= 0) {
      continue;
    }
    const points = face.corners.map((corner) => project(corner, camera));
    if (points.some((point) => !(point.depth > 0))) {
      continue;
    }
    const depth = points.reduce((sum, point) => sum + point.depth, 0) / points.length;
    visible.push({ ...face, points, depth });
  }
  return visible;
}

// Far-to-near order: the largest depth (farthest from the camera) comes first. Returns a new array.
export function sortFaces(faces) {
  return [...faces].sort((a, b) => b.depth - a.depth);
}

function containsPoint(points, x, y) {
  let sign = 0;
  for (let index = 0; index < points.length; index += 1) {
    const a = points[index];
    const b = points[(index + 1) % points.length];
    const cross = (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
    if (cross === 0) {
      continue;
    }
    const side = Math.sign(cross);
    if (sign === 0) {
      sign = side;
    } else if (side !== sign) {
      return false;
    }
  }
  return sign !== 0;
}

// Returns the id of the front-most projected face that contains (x, y), or null when none does.
export function hitTest(projectedFaces, x, y) {
  let best = null;
  for (const face of projectedFaces) {
    if (!containsPoint(face.points, x, y)) {
      continue;
    }
    if (best === null || face.depth < best.depth) {
      best = face;
    }
  }
  return best === null ? null : best.id;
}
