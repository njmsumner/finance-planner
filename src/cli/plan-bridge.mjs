import { calculatePlan } from '../plan/plan-calculator.js';

const USAGE_ERROR = 'Pass one saved-plan JSON string as the first argument.';
const INVALID_JSON_ERROR = 'Invalid JSON input:';

const getSavedPlanJson = () => {
  const arg = process.argv[2];
  if (arg === undefined || typeof arg !== 'string') {
    throw new TypeError(USAGE_ERROR);
  }
  const trimmed = arg.trim();
  if (trimmed === '') {
    throw new TypeError(USAGE_ERROR);
  }
  return trimmed;
};

const validateJson = (jsonStr) => {
  try {
    JSON.parse(jsonStr);
  } catch {
    throw new SyntaxError(`${INVALID_JSON_ERROR} ${jsonStr}`);
  }
};

const main = () => {
  const jsonStr = getSavedPlanJson();

  validateJson(jsonStr);

  let results;
  try {
    results = calculatePlan(jsonStr);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`Error during plan calculation: ${msg}`);
    process.exit(1);
  }

  const output = JSON.stringify({ result: results }, null, 2);
  process.stdout.write(output);
};

try {
  main();
} catch (err) {
  console.error(err);
  process.exit(1);
}
