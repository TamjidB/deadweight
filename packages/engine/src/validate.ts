import { isOrdered } from './range';
import type { Problem, Project, Range } from './types';

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

const isRange = (v: unknown): v is Range =>
  !!v && typeof v === 'object' && isNum((v as Range).low) && isNum((v as Range).central) && isNum((v as Range).high);

function checkRange(problems: Problem[], path: string, r: unknown, opts: { min?: number; max?: number; integer?: boolean } = {}) {
  if (!isRange(r)) {
    problems.push({ path, message: 'needs low, central and high numbers' });
    return;
  }
  if (!isOrdered(r)) problems.push({ path, message: 'low must be ≤ central ≤ high' });
  for (const v of [r.low, r.central, r.high]) {
    if (opts.min !== undefined && v < opts.min) {
      problems.push({ path, message: `values must be at least ${opts.min}` });
      break;
    }
    if (opts.max !== undefined && v > opts.max) {
      problems.push({ path, message: `values must be at most ${opts.max}` });
      break;
    }
    if (opts.integer && !Number.isInteger(v)) {
      problems.push({ path, message: 'values must be whole numbers' });
      break;
    }
  }
}

/** Structural and range checks. An empty list means the project can be calculated. */
export function validateProject(p: Project): Problem[] {
  const problems: Problem[] = [];
  if (p.schema !== 1) problems.push({ path: 'schema', message: 'unsupported project file version' });
  if (!Number.isInteger(p.priceYear)) problems.push({ path: 'priceYear', message: 'must be a year' });
  checkRange(problems, 'discountRate', p.discountRate, { min: 0, max: 1 });

  const ids = new Set<string>();
  const unique = (path: string, id: string) => {
    if (ids.has(id)) problems.push({ path, message: `duplicate id "${id}"` });
    ids.add(id);
  };

  const stakeholderIds = new Set(p.stakeholders.map((s) => s.id));
  p.stakeholders.forEach((s, i) => unique(`stakeholders[${i}]`, s.id));

  p.inputs.forEach((input, i) => {
    unique(`inputs[${i}]`, input.id);
    if (!isNum(input.amount) || input.amount < 0) problems.push({ path: `inputs[${i}].amount`, message: 'must be zero or more' });
    if (input.stakeholderId && !stakeholderIds.has(input.stakeholderId)) {
      problems.push({ path: `inputs[${i}].stakeholderId`, message: 'unknown stakeholder' });
    }
  });

  p.outcomes.forEach((o, i) => {
    const at = `outcomes[${i}]`;
    unique(at, o.id);
    if (!stakeholderIds.has(o.stakeholderId)) problems.push({ path: `${at}.stakeholderId`, message: 'unknown stakeholder' });
    checkRange(problems, `${at}.quantity`, o.quantity, { min: 0 });
    checkRange(problems, `${at}.duration`, o.duration, { min: 1, integer: true });
    for (const adj of ['deadweight', 'displacement', 'attribution', 'dropOff'] as const) {
      checkRange(problems, `${at}.${adj}`, o[adj], { min: 0, max: 1 });
    }
    if (o.proxy) {
      checkRange(problems, `${at}.proxy.value`, o.proxy.value, { min: 0 });
      if (!Number.isInteger(o.proxy.priceYear)) problems.push({ path: `${at}.proxy.priceYear`, message: 'must be a year' });
    }
  });

  return problems;
}

/** Parses a project file. Returns problems instead of throwing, so the UI can show them. */
export function parseProject(json: unknown): { project: Project | null; problems: Problem[] } {
  if (!json || typeof json !== 'object') return { project: null, problems: [{ path: '', message: 'not a project file' }] };
  const p = json as Partial<Project>;
  const missing = (['title', 'type', 'priceYear', 'discountRate', 'stakeholders', 'inputs', 'outcomes'] as const).filter(
    (k) => p[k] === undefined,
  );
  if (missing.length) return { project: null, problems: missing.map((k) => ({ path: k, message: 'missing' })) };
  if (!Array.isArray(p.stakeholders) || !Array.isArray(p.inputs) || !Array.isArray(p.outcomes)) {
    return { project: null, problems: [{ path: '', message: 'stakeholders, inputs and outcomes must be lists' }] };
  }
  const project = p as Project;
  return { project, problems: validateProject(project) };
}
