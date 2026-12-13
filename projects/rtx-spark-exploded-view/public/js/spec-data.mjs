// Spec data for the RTX Spark exploded view.
//
// validateSpecs(data) is pure. It takes parsed specs.json and returns an array of
// error strings; an empty array means the data is valid. It makes no DOM or fetch
// calls, so node:test can import it directly.
//
// loadSpecs() is the only code that fetches specs.json. It validates the data before
// returning it, and throws an Error that lists every problem when the data is invalid.

export const SPECS_PATH = '/data/specs.json';
export const MEMORY_COMPONENT_ID = 'memory';

// Field name to type. Only ComparisonGPU.tgp may be null (see the nullable list in validateSpecs).
const LAPTOP_FIELDS = Object.freeze({
  id: 'string',
  name: 'string',
  cpu: 'string',
  gpu: 'string',
  gpuCores: 'number',
  unifiedMemoryGB: 'number',
  memoryType: 'string',
  memoryBus: 'string',
  memoryBandwidth: 'string',
  powerDraw: 'string',
  aiPerformance: 'string',
  sourceUrl: 'url',
  secondarySourceUrl: 'url',
  checkedOn: 'string',
});

const COMPONENT_FIELDS = Object.freeze({
  id: 'string',
  label: 'string',
  description: 'string',
  size: 'vector',
  position: 'vector',
  explodeOffset: 'vector',
  color: 'colour',
  laptopId: 'string',
});

const COMPARISON_GPU_FIELDS = Object.freeze({
  id: 'string',
  name: 'string',
  gpuCores: 'number',
  vramGB: 'number',
  memoryType: 'string',
  memoryBus: 'string',
  memoryBandwidth: 'string',
  tgp: 'string',
  aiPerformance: 'string',
  sourceUrl: 'url',
  secondarySourceUrl: 'url',
  checkedOn: 'string',
});

const HEX_COLOUR = /^#[0-9a-fA-F]{6}$/;

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function isHttpUrl(value) {
  try {
    const { protocol } = new URL(value);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}

const TYPE_CHECKS = {
  string: (value) => typeof value === 'string' && value.trim() !== '',
  number: isFiniteNumber,
  url: (value) => typeof value === 'string' && isHttpUrl(value),
  vector: (value) => Array.isArray(value) && value.length === 3 && value.every(isFiniteNumber),
  colour: (value) => typeof value === 'string' && HEX_COLOUR.test(value),
};

const TYPE_NAMES = {
  string: 'a non-empty string',
  number: 'a finite number',
  url: 'an http(s) URL string',
  vector: 'an array of 3 finite numbers [x, y, z]',
  colour: 'a #rrggbb colour',
};

function checkRecord(record, fields, path, errors, nullableFields = []) {
  if (!isPlainObject(record)) {
    errors.push(`${path} must be an object`);
    return;
  }
  for (const [key, type] of Object.entries(fields)) {
    const fieldPath = `${path}.${key}`;
    if (!(key in record)) {
      errors.push(`${fieldPath} is required`);
    } else if (record[key] === null) {
      if (!nullableFields.includes(key)) {
        errors.push(`${fieldPath} must not be null`);
      }
    } else if (!TYPE_CHECKS[type](record[key])) {
      errors.push(`${fieldPath} must be ${TYPE_NAMES[type]}`);
    }
  }
}

function checkUniqueIds(records, listPath, errors) {
  const seen = new Set();
  records.forEach((record, index) => {
    if (!isPlainObject(record) || typeof record.id !== 'string') {
      return;
    }
    if (seen.has(record.id)) {
      errors.push(`${listPath}[${index}].id "${record.id}" is duplicated`);
    }
    seen.add(record.id);
  });
}

function checkComponents(components, errors) {
  components.forEach((component, index) => {
    checkRecord(component, COMPONENT_FIELDS, `components[${index}]`, errors);
  });
  checkUniqueIds(components, 'components', errors);
  const memoryCount = components.filter(
    (component) => isPlainObject(component) && component.id === MEMORY_COMPONENT_ID,
  ).length;
  if (memoryCount !== 1) {
    errors.push(
      `components must contain exactly one component with id "${MEMORY_COMPONENT_ID}" (found ${memoryCount})`,
    );
  }
}

// Pure validator. Returns an array of error strings; an empty array means valid.
export function validateSpecs(data) {
  if (!isPlainObject(data)) {
    return ['specs must be an object'];
  }
  const errors = [];

  if ('laptop' in data) {
    checkRecord(data.laptop, LAPTOP_FIELDS, 'laptop', errors);
  } else {
    errors.push('laptop is required');
  }

  if (!('components' in data)) {
    errors.push('components is required');
  } else if (!Array.isArray(data.components)) {
    errors.push('components must be an array');
  } else {
    checkComponents(data.components, errors);
  }

  if (!('comparisonGpus' in data)) {
    errors.push('comparisonGpus is required');
  } else if (!Array.isArray(data.comparisonGpus)) {
    errors.push('comparisonGpus must be an array');
  } else if (data.comparisonGpus.length === 0) {
    errors.push('comparisonGpus must not be empty');
  } else {
    data.comparisonGpus.forEach((gpu, index) => {
      checkRecord(gpu, COMPARISON_GPU_FIELDS, `comparisonGpus[${index}]`, errors, ['tgp']);
    });
    checkUniqueIds(data.comparisonGpus, 'comparisonGpus', errors);
  }

  return errors;
}

// Fetches specs.json, validates it, and returns the parsed data.
// Throws if the request fails or the data is invalid.
export async function loadSpecs() {
  const response = await fetch(SPECS_PATH);
  if (!response.ok) {
    throw new Error(`Could not load spec data (HTTP ${response.status})`);
  }
  const data = await response.json();
  const errors = validateSpecs(data);
  if (errors.length > 0) {
    throw new Error(`Invalid spec data:\n- ${errors.join('\n- ')}`);
  }
  return data;
}
