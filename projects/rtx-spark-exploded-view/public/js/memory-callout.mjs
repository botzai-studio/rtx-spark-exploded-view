// Unified memory callout: writes the R06 sentence, the Laptop's memory figures, and the source link, and computes
// the leader line from the callout's anchor on the canvas edge to the projected centre of the memory box.
// Every figure comes from the Laptop record passed in; nothing is hard-coded here.
import { MEMORY_COMPONENT_ID } from './spec-data.mjs';

export const CALLOUT_SENTENCE = 'The CPU and GPU share one unified memory pool.';
export const SOURCE_LINK_TEXT = 'Source for these figures';

// Writes the sentence, the four values, and the source link into el, keeping its heading.
export function renderMemoryCallout(el, laptop) {
  if (!el || !laptop) {
    return;
  }
  const heading = el.querySelector('h2');

  const sentence = document.createElement('p');
  sentence.className = 'memory-sentence';
  sentence.textContent = CALLOUT_SENTENCE;

  const values = document.createElement('dl');
  values.className = 'memory-values';
  const rows = [
    ['Unified memory', `${laptop.unifiedMemoryGB} GB`],
    ['Memory type', laptop.memoryType],
    ['Memory bus', laptop.memoryBus],
    ['Bandwidth', laptop.memoryBandwidth],
  ];
  for (const [term, value] of rows) {
    const dt = document.createElement('dt');
    dt.textContent = term;
    const dd = document.createElement('dd');
    dd.textContent = String(value);
    values.append(dt, dd);
  }

  const link = document.createElement('a');
  link.href = laptop.sourceUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = SOURCE_LINK_TEXT;
  const source = document.createElement('p');
  source.className = 'memory-source';
  source.append(link);

  const nodes = heading ? [heading] : [];
  nodes.push(sentence, values, source);
  el.replaceChildren(...nodes);
}

// Projected canvas centre of the memory box for the current rotation, zoom, and explode, or null if hidden.
export function memoryAnchor(scene) {
  if (!scene) {
    return null;
  }
  return scene.projectComponent(MEMORY_COMPONENT_ID);
}

// The callout's anchor: the canvas right edge at the callout's vertical centre, in canvas CSS pixels.
export function calloutAnchor(canvas, calloutEl) {
  const canvasRect = canvas.getBoundingClientRect();
  const calloutRect = calloutEl.getBoundingClientRect();
  const centreY = calloutRect.top + calloutRect.height / 2 - canvasRect.top;
  return {
    x: canvasRect.width,
    y: Math.min(canvasRect.height, Math.max(0, centreY)),
  };
}

// Leader segment for the scene: from the callout anchor to the memory box centre, or null when either is missing.
export function leaderSegment(scene, calloutEl) {
  if (!scene || !calloutEl) {
    return null;
  }
  const to = memoryAnchor(scene);
  if (!to) {
    return null;
  }
  return { from: calloutAnchor(scene.canvas, calloutEl), to };
}
