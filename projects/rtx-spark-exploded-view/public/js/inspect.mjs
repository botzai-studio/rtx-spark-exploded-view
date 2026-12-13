// Click-to-inspect for the exploded view. panelContent is pure and testable; wireInspect uses the render3d hit test
// on canvas clicks, and selectPart is shared by canvas clicks and the fallback part-list buttons.
import { hitTest } from './render3d.mjs';

export const EMPTY_STATE_TEXT = 'Click a part to inspect it.';

// Shared selection state. Other modules read and set selectedPart through this object.
export const selection = { selectedPart: null };

// Returns {label, description} for the Component with this id, or null for an unknown id. Never mutates components.
export function panelContent(components, id) {
  if (!Array.isArray(components)) {
    return null;
  }
  const record = components.find(
    (component) => component !== null && typeof component === 'object' && component.id === id,
  );
  if (!record) {
    return null;
  }
  return { label: record.label, description: record.description };
}

// Replaces the detail panel body with the part's label and description, or the R05 empty-state text.
export function renderPanel(panel, components, id) {
  if (!panel) {
    return;
  }
  const content = panelContent(components, id);
  const nodes = [];
  const heading = panel.querySelector('h2');
  if (heading) {
    nodes.push(heading);
  }
  if (content) {
    const name = document.createElement('h3');
    name.className = 'detail-name';
    name.textContent = content.label;
    const description = document.createElement('p');
    description.className = 'detail-description';
    description.textContent = content.description;
    nodes.push(name, description);
  } else {
    const empty = document.createElement('p');
    empty.className = 'detail-empty';
    empty.textContent = EMPTY_STATE_TEXT;
    nodes.push(empty);
  }
  panel.replaceChildren(...nodes);
}

// Selects a Component by id (or clears the selection for null or an unknown id), updates the scene and the panel.
export function selectPart({ scene = null, components, panel = null }, id) {
  const next = panelContent(components, id) === null ? null : id;
  selection.selectedPart = next;
  if (scene) {
    scene.setSelected(next);
  }
  renderPanel(panel, components, next);
  return next;
}

// Wires canvas clicks: the front-most box under the pointer is selected; empty space clears the selection.
// A click that ends a drag is ignored so rotating the view does not change the selection.
export function wireInspect(scene, components, onSelect) {
  const canvas = scene.canvas;
  const panel = document.getElementById('detail-panel');
  canvas.addEventListener('click', (event) => {
    if (scene.didDrag()) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const id = hitTest(scene.faces(), event.clientX - rect.left, event.clientY - rect.top);
    const next = selectPart({ scene, components, panel }, id);
    if (typeof onSelect === 'function') {
      onSelect(next);
    }
  });
}
