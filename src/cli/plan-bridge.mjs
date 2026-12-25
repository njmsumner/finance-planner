import { calculatePlan } from '../plan/plan-calculator.js';

const savedPlanJson = process.argv[2];
if (savedPlanJson === undefined) {
  throw new TypeError('Pass one saved-plan JSON string as the first argument.');
}

const results = calculatePlan(savedPlanJson);

process.stdout.write(JSON.stringify({ result: results }, null, 2));
