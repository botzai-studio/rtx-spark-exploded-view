// Hand-drawn Canvas 2D viewer for the exploded laptop. Owns the canvas, pointer and wheel input, box drawing,
// labels, the selection glow, and the optional leader line. Geometry lives in render3d.mjs and camera and explode
// maths in scene-math.mjs. Reads sizes, positions, offsets, and colours only from the component records it is given.
import { boxFaces, project, projectFaces, shade, sortFaces } from './render3d.mjs';
import { clamp01, clampDistance, clampPitch, explodedPosition } from './scene-math.mjs';

const ACCENT = '#76b900';
const LABEL_TEXT = '#e6edf3';
const LABEL_BACKGROUND = 'rgba(5, 7, 10, 0.82)';
const EDGE_COLOUR = 'rgba(5, 7, 10, 0.6)';
const LABEL_FONT = '600 13px system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const LABEL_PAD_X = 6;
const LABEL_HEIGHT = 20;
const LABEL_OFFSET = 12;
const CAMERA_FOV_DEG = 45;
const CAMERA_START_DISTANCE = 24;
const CAMERA_START_YAW = 35;
const CAMERA_START_PITCH = 25;
const CAMERA_TARGET = [0, 4, 0];
const DRAG_DEGREES_PER_PX = 0.4;
const DRAG_SLOP_PX = 4;
const WHEEL_UNITS_PER_PX = 0.02;
const WHEEL_PX_PER_LINE = 16;
const GLOW_BLUR_PX = 18;

// Mounts the viewer on canvas. Returns null when the canvas has no 2D context (the caller shows the fallback).
export function createScene(canvas, components) {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }

  const boxes = components.map((component) => ({
    id: component.id,
    label: component.label,
    size: component.size,
    position: component.position,
    explodeOffset: component.explodeOffset,
    color: component.color,
  }));

  const camera = {
    fovDeg: CAMERA_FOV_DEG,
    distance: CAMERA_START_DISTANCE,
    yaw: CAMERA_START_YAW,
    pitch: CAMERA_START_PITCH,
    target: CAMERA_TARGET,
    width: 1,
    height: 1,
  };
  let explodeT = 0;
  let selectedId = null;
  let leaderSource = null;
  let loopHandle = 0;
  let drag = null;
  let dragMoved = false;
  let visibleFaces = [];

  function boxCentre(box) {
    return explodedPosition(box.position, box.explodeOffset, explodeT);
  }

  function buildFaces() {
    const faces = [];
    for (const box of boxes) {
      const selected = box.id === selectedId;
      for (const face of boxFaces(box.id, boxCentre(box), box.size)) {
        faces.push({ ...face, fill: shade(box.color, face.normal), selected });
      }
    }
    return faces;
  }

  function drawFace(face) {
    ctx.beginPath();
    face.points.forEach((point, index) => {
      if (index === 0) {
        ctx.moveTo(point.x, point.y);
      } else {
        ctx.lineTo(point.x, point.y);
      }
    });
    ctx.closePath();

    ctx.fillStyle = face.fill;
    ctx.shadowColor = face.selected ? ACCENT : 'transparent';
    ctx.shadowBlur = face.selected ? GLOW_BLUR_PX : 0;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';

    ctx.lineWidth = face.selected ? 2.5 : 1;
    ctx.strokeStyle = face.selected ? ACCENT : EDGE_COLOUR;
    ctx.stroke();
  }

  function drawLabels() {
    ctx.save();
    ctx.font = LABEL_FONT;
    ctx.textBaseline = 'middle';
    for (const box of boxes) {
      const point = project(boxCentre(box), camera);
      if (!(point.depth > 0)) {
        continue;
      }
      const x = point.x + LABEL_OFFSET;
      const y = point.y - LABEL_OFFSET - LABEL_HEIGHT;
      const width = ctx.measureText(box.label).width + LABEL_PAD_X * 2;
      ctx.fillStyle = LABEL_BACKGROUND;
      ctx.fillRect(x, y, width, LABEL_HEIGHT);
      ctx.fillStyle = LABEL_TEXT;
      ctx.fillText(box.label, x + LABEL_PAD_X, y + LABEL_HEIGHT / 2);
    }
    ctx.restore();
  }

  function drawLeader() {
    if (leaderSource === null) {
      return;
    }
    const segment = leaderSource();
    if (!segment) {
      return;
    }
    ctx.save();
    ctx.strokeStyle = ACCENT;
    ctx.fillStyle = ACCENT;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(segment.from.x, segment.from.y);
    ctx.lineTo(segment.to.x, segment.to.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(segment.to.x, segment.to.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Redraws the whole scene: boxes far-to-near, then the leader line, then the labels.
  function draw() {
    const dpr = globalThis.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, camera.width, camera.height);
    visibleFaces = sortFaces(projectFaces(buildFaces(), camera));
    for (const face of visibleFaces) {
      drawFace(face);
    }
    drawLeader();
    drawLabels();
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    camera.width = Math.max(1, rect.width);
    camera.height = Math.max(1, rect.height);
    const dpr = globalThis.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(camera.width * dpr));
    canvas.height = Math.max(1, Math.round(camera.height * dpr));
    draw();
  }

  // Keeps drawing each frame while a leader source is set, so the line follows layout changes.
  function startLeaderLoop() {
    if (loopHandle !== 0 || leaderSource === null) {
      return;
    }
    const tick = () => {
      loopHandle = 0;
      if (leaderSource === null) {
        return;
      }
      draw();
      loopHandle = globalThis.requestAnimationFrame(tick);
    };
    loopHandle = globalThis.requestAnimationFrame(tick);
  }

  function onPointerDown(event) {
    if (event.button !== 0) {
      return;
    }
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
    };
    dragMoved = false;
    if (typeof canvas.setPointerCapture === 'function') {
      canvas.setPointerCapture(event.pointerId);
    }
  }

  function onPointerMove(event) {
    if (drag === null || event.pointerId !== drag.id) {
      return;
    }
    const dx = event.clientX - drag.lastX;
    const dy = event.clientY - drag.lastY;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > DRAG_SLOP_PX) {
      dragMoved = true;
    }
    camera.yaw += dx * DRAG_DEGREES_PER_PX;
    camera.pitch = clampPitch(camera.pitch + dy * DRAG_DEGREES_PER_PX);
    draw();
  }

  function onPointerEnd(event) {
    if (drag !== null && event.pointerId === drag.id) {
      drag = null;
    }
  }

  function onWheel(event) {
    event.preventDefault();
    const pixels = event.deltaMode === 1 ? event.deltaY * WHEEL_PX_PER_LINE : event.deltaY;
    camera.distance = clampDistance(camera.distance + pixels * WHEEL_UNITS_PER_PX);
    draw();
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerEnd);
  canvas.addEventListener('pointercancel', onPointerEnd);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  if (typeof globalThis.ResizeObserver === 'function') {
    new globalThis.ResizeObserver(resize).observe(canvas);
  } else {
    globalThis.addEventListener('resize', resize);
  }
  resize();

  return {
    canvas,

    // Sets the explode fraction (slider value / 100) and redraws.
    setExplode(t) {
      explodeT = clamp01(t);
      draw();
    },

    // Sets the selected Component id (or null) and redraws with the accent outline and glow.
    setSelected(id) {
      selectedId = id ?? null;
      draw();
    },

    getSelected() {
      return selectedId;
    },

    // Front-facing projected faces from the most recent draw, in far-to-near order.
    faces() {
      return visibleFaces;
    },

    // True when the last press on the canvas moved far enough to count as a drag rather than a click.
    didDrag() {
      return dragMoved;
    },

    // Projected canvas centre of a Component's current (exploded) box, or null when it is behind the camera.
    projectComponent(id) {
      const box = boxes.find((item) => item.id === id);
      if (!box) {
        return null;
      }
      const point = project(boxCentre(box), camera);
      return point.depth > 0 ? { x: point.x, y: point.y } : null;
    },

    // Sets a function that returns {from: {x, y}, to: {x, y}} in canvas CSS pixels, or null. Pass null to clear.
    setLeader(source) {
      leaderSource = typeof source === 'function' ? source : null;
      draw();
      startLeaderLoop();
    },
  };
}
