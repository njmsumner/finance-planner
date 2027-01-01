import demoPlanFixture from './fixtures/demo-plan.json';

const EXACT_PLANNER_KEYS = new Set([
  'user',
  'advanced',
  'current_plan',
  'data_start',
  'data_end',
  'results_html',
  'results_json',
  'sortOrder',
  'tool_defaults_version',
]);
const ENTITY_KEY_PATTERN = /^(?:account|loan|property|event)-?\d+$/;

function requireStorage(storage) {
  if (!storage) throw new Error('Finance Planner browser automation requires localStorage.');
  return storage;
}

function storageKeys(storage) {
  return Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter(
    (key) => typeof key === 'string',
  );
}

export function isFinancePlannerStorageKey(key) {
  return (
    EXACT_PLANNER_KEYS.has(key) ||
    ENTITY_KEY_PATTERN.test(key) ||
    (key.startsWith('cfg_') && key.length > 4) ||
    (key.startsWith('tool_') && key.length > 5)
  );
}

export function readPlannerState(storage = globalThis.localStorage) {
  const target = requireStorage(storage);
  const keys = storageKeys(target).filter(isFinancePlannerStorageKey).sort();
  return Object.fromEntries(keys.map((key) => [key, target.getItem(key)]));
}

export function resetPlannerState(storage = globalThis.localStorage) {
  const target = requireStorage(storage);
  const removedKeys = storageKeys(target).filter(isFinancePlannerStorageKey).sort();
  removedKeys.forEach((key) => target.removeItem(key));
  const remainingState = readPlannerState(target);

  return { removedKeys, remainingState };
}

export function setupDemoPlan(storage = globalThis.localStorage) {
  const target = requireStorage(storage);
  resetPlannerState(target);

  for (const [key, value] of Object.entries(demoPlanFixture)) {
    target.setItem(key, JSON.stringify(value));
  }

  const state = readPlannerState(target);
  const expectedState = Object.fromEntries(
    Object.entries(demoPlanFixture)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, value]) => [key, JSON.stringify(value)]),
  );
  if (JSON.stringify(state) !== JSON.stringify(expectedState)) {
    throw new Error('Finance Planner demo setup did not persist the expected state.');
  }

  return state;
}
