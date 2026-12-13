// DOM wiring for the exploded view: loads specs and mounts the canvas scene, then wires the explode slider,
// the inspect panel, the unified memory callout, the no-canvas fallback, the spec comparison (05), and the
// remembered UI state (06).
import { loadSpecs } from './spec-data.mjs';
import { createScene } from './scene.mjs';
import { selectPart, selection, wireInspect } from './inspect.mjs';
import { leaderSegment, renderMemoryCallout } from './memory-callout.mjs';
import { fillGpuSelect, renderComparison, renderNote, renderSources } from './compare.mjs';
import { loadState, saveState } from './ui-state.mjs';

const SLIDER_ID = 'explode-slider';
const SLIDER_MAX = 100;
const FALLBACK_TEXT = 'This browser cannot draw the 3D view. The specs below still work.';

function showNotice(host, message) {
  if (!host) {
    return;
  }
  const notice = document.createElement('p');
  notice.className = 'notice';
  notice.setAttribute('role', 'alert');
  notice.textContent = message;
  host.append(notice);
}

// Maps the slider value (0 to 100) onto the explode fraction t = value / 100 and redraws on every input event.
function wireExplodeSlider(scene) {
  const slider = document.getElementById(SLIDER_ID);
  if (!slider) {
    return;
  }
  const apply = () => {
    scene.setExplode(Number(slider.value) / SLIDER_MAX);
  };
  slider.addEventListener('input', apply);
  apply();
}

// Plain list of part buttons. Each button opens the same detail panel as a canvas click, and saves the selection.
function fillPartList(list, context) {
  if (!list) {
    return;
  }
  const items = context.components.map((component) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'part-button';
    button.textContent = component.label;
    button.addEventListener('click', () => {
      const next = selectPart(context, component.id);
      context.onSelect?.(next);
    });
    item.append(button);
    return item;
  });
  list.replaceChildren(...items);
  list.hidden = false;
}

// R10: the canvas is hidden, the fallback text is shown, and the part list keeps the detail panel working.
function showFallback(canvas, context) {
  if (canvas) {
    canvas.hidden = true;
  }
  const sliderRow = document.querySelector('.explode-control');
  if (sliderRow) {
    sliderRow.hidden = true;
  }
  const fallback = document.getElementById('viewer-fallback');
  if (fallback) {
    fallback.textContent = FALLBACK_TEXT;
    fallback.hidden = false;
  }
  fillPartList(document.getElementById('part-list'), context);
}

// 06 state: reads localStorage inside try/catch, because reading the property itself can throw when storage is blocked.
function readLocalStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

// 05 compare: fills the GPU dropdown, renders the restored or default GPU, and re-renders on change.
function mountComparison({ specs, selectedGpuId, onGpuChange }) {
  const select = document.getElementById('gpu-select');
  const table = document.getElementById('comparison-table');
  const note = document.getElementById('comparison-note');
  const footer = document.getElementById('sources');
  const { laptop, comparisonGpus } = specs;

  if (note) {
    renderNote(note);
  }
  if (footer) {
    renderSources(footer, specs);
  }
  if (!select || !table) {
    return;
  }

  const initial = comparisonGpus.find((gpu) => gpu.id === selectedGpuId) ?? comparisonGpus[0];
  fillGpuSelect(select, comparisonGpus, initial.id);
  renderComparison(table, laptop, initial);

  select.addEventListener('change', () => {
    const gpu = comparisonGpus.find((record) => record.id === select.value);
    if (!gpu) {
      return;
    }
    renderComparison(table, laptop, gpu);
    onGpuChange(gpu.id);
  });
}

async function init() {
  const viewer = document.getElementById('viewer');
  if (!viewer) {
    return;
  }

  let specs;
  try {
    specs = await loadSpecs();
  } catch (error) {
    showNotice(viewer, `The 3D view could not load its spec data. ${error.message}`);
    showNotice(document.getElementById('comparison'), `The spec comparison is unavailable. ${error.message}`);
    return;
  }

  const { components, laptop, comparisonGpus } = specs;
  const canvas = document.getElementById('scene');
  const panel = document.getElementById('detail-panel');
  const calloutEl = document.getElementById('memory-callout');

  // 06 state: restore the saved choices. Only ids that exist in specs.json are used; otherwise the default applies.
  const storage = readLocalStorage();
  const state = loadState(storage, {
    components: components.map((component) => component.id),
    comparisonGpus: comparisonGpus.map((gpu) => gpu.id),
  });
  let comparisonGpuId = state.comparisonGpu;
  // Saves both values. Called on every part selection and every GPU change.
  const persist = (selectedPart) => saveState(storage, { selectedPart, comparisonGpu: comparisonGpuId });

  // 03 viewer
  let scene = null;
  if (canvas) {
    try {
      scene = createScene(canvas, components);
    } catch (error) {
      console.error('The 3D exploded view could not start:', error);
      scene = null;
    }
  }
  const context = { scene, components, panel, onSelect: persist };

  if (scene === null) {
    showFallback(canvas, context);
  } else {
    wireExplodeSlider(scene);
  }

  // 06 state: re-apply the restored part selection.
  if (state.selectedPart !== null) {
    selectPart(context, state.selectedPart);
  }

  // 04 inspect
  renderMemoryCallout(calloutEl, laptop);
  if (scene !== null) {
    scene.setLeader(() => leaderSegment(scene, calloutEl));
    wireInspect(scene, components, persist);
  }

  // 05 compare
  mountComparison({
    specs,
    selectedGpuId: state.comparisonGpu,
    onGpuChange: (id) => {
      comparisonGpuId = id;
      persist(selection.selectedPart);
    },
  });
}

init().catch((error) => {
  console.error('Exploded view failed to initialise:', error);
});
