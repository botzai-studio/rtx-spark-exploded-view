// Spec comparison table for the RTX Spark exploded view (subtask 05).
//
// COMPARISON_ROWS holds field names and labels only, never figures. buildRows is pure, so
// test/compare.test.mjs can import it without a DOM. The render functions take their
// elements as parameters and write every figure from the specs.json records they are given.

export const NOT_LISTED = 'Not listed';

export const COMPARISON_NOTE =
  'AI figures are shown as each vendor publishes them and may use different precisions.';

export const SOURCES_CLOSING = 'Check the linked sources before quoting these figures.';

// The seven comparison rows, in display order. unit is '' when the value has no unit.
export const COMPARISON_ROWS = Object.freeze([
  Object.freeze({ label: 'GPU cores', laptopField: 'gpuCores', gpuField: 'gpuCores', unit: '' }),
  Object.freeze({ label: 'Memory size', laptopField: 'unifiedMemoryGB', gpuField: 'vramGB', unit: 'GB' }),
  Object.freeze({ label: 'Memory type', laptopField: 'memoryType', gpuField: 'memoryType', unit: '' }),
  Object.freeze({ label: 'Memory bus', laptopField: 'memoryBus', gpuField: 'memoryBus', unit: '' }),
  Object.freeze({
    label: 'Memory bandwidth',
    laptopField: 'memoryBandwidth',
    gpuField: 'memoryBandwidth',
    unit: '',
  }),
  Object.freeze({ label: 'Power', laptopField: 'powerDraw', gpuField: 'tgp', unit: '' }),
  Object.freeze({ label: 'AI performance', laptopField: 'aiPerformance', gpuField: 'aiPerformance', unit: '' }),
]);

// Cell rule: a null or missing value shows NOT_LISTED; a number with a unit shows "<number> <unit>";
// every other value is shown as its string unchanged.
export function formatCell(value, unit) {
  if (value === null || value === undefined) {
    return NOT_LISTED;
  }
  if (typeof value === 'number' && unit) {
    return `${value} ${unit}`;
  }
  return String(value);
}

// Pure row builder. Returns one { label, laptop, gpu } object per row definition, in row order.
export function buildRows(laptop, gpu, rows = COMPARISON_ROWS) {
  return rows.map((row) => ({
    label: row.label,
    laptop: formatCell(laptop?.[row.laptopField], row.unit),
    gpu: formatCell(gpu?.[row.gpuField], row.unit),
  }));
}

function linkCell(text, href) {
  const link = document.createElement('a');
  link.href = href;
  link.textContent = text;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

// Writes the header row (Spec, the Laptop name, the selected GPU name, each name linked to its sourceUrl)
// and one body row per COMPARISON_ROWS entry into the table element.
export function renderComparison(table, laptop, gpu) {
  const headRow = document.createElement('tr');

  const specHead = document.createElement('th');
  specHead.scope = 'col';
  specHead.textContent = 'Spec';

  const laptopHead = document.createElement('th');
  laptopHead.scope = 'col';
  laptopHead.append(linkCell(laptop.name, laptop.sourceUrl));

  const gpuHead = document.createElement('th');
  gpuHead.scope = 'col';
  gpuHead.append(linkCell(gpu.name, gpu.sourceUrl));

  headRow.append(specHead, laptopHead, gpuHead);
  const thead = document.createElement('thead');
  thead.append(headRow);

  const tbody = document.createElement('tbody');
  for (const row of buildRows(laptop, gpu)) {
    const tr = document.createElement('tr');

    const labelCell = document.createElement('th');
    labelCell.scope = 'row';
    labelCell.textContent = row.label;

    const laptopCell = document.createElement('td');
    laptopCell.textContent = row.laptop;

    const gpuCell = document.createElement('td');
    gpuCell.textContent = row.gpu;

    tr.append(labelCell, laptopCell, gpuCell);
    tbody.append(tr);
  }

  table.replaceChildren(thead, tbody);
}

// Fills the dropdown with the ComparisonGPU records by name, in file order, and selects selectedId.
export function fillGpuSelect(select, gpus, selectedId) {
  const options = gpus.map((gpu) => {
    const option = document.createElement('option');
    option.value = gpu.id;
    option.textContent = gpu.name;
    return option;
  });
  select.replaceChildren(...options);
  select.value = selectedId;
}

export function renderNote(noteEl) {
  noteEl.textContent = COMPARISON_NOTE;
}

// Lists the Laptop and every ComparisonGPU with both source links and the checkedOn date.
export function renderSources(footerEl, specs) {
  const records = [specs.laptop, ...specs.comparisonGpus];
  const items = records.map((record) => {
    const item = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = `${record.name}: `;
    item.append(
      name,
      linkCell(record.sourceUrl, record.sourceUrl),
      ' and ',
      linkCell(record.secondarySourceUrl, record.secondarySourceUrl),
      ` (checked on ${record.checkedOn})`,
    );
    return item;
  });

  const list = document.createElement('ul');
  list.className = 'sources-list';
  list.append(...items);

  const closing = document.createElement('p');
  closing.className = 'sources-closing';
  closing.textContent = SOURCES_CLOSING;

  footerEl.replaceChildren(list, closing);
}
