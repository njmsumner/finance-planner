function isPlanRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parsePlanImport(jsonText) {
  const parsed = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
  const plans = Array.isArray(parsed) ? parsed : [parsed];

  if (plans.length === 0) throw new TypeError('The import does not contain any saved plans.');

  for (const [index, plan] of plans.entries()) {
    const safeName = isPlanRecord(plan) && isPlanRecord(plan.user) ? plan.user.safe_name : null;
    if (typeof safeName !== 'string' || safeName.trim() === '') {
      throw new TypeError(`Plan ${index + 1} must include user.safe_name.`);
    }
  }

  return plans;
}

export function previewPlanImport(jsonText, storage = globalThis.localStorage) {
  const issues = [];
  let parsed;

  try {
    parsed = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return {
        plans: [],
        issues: [{ record: null, message: 'The pasted content is not valid JSON.' }],
        recordCount: 0,
        invalidRecordCount: 0,
        canImport: false,
      };
    }
    throw error;
  }

  const records = Array.isArray(parsed) ? parsed : [parsed];
  if (records.length === 0) {
    return {
      plans: [],
      issues: [
        {
          record: null,
          message: 'The import does not contain any saved plans.',
        },
      ],
      recordCount: 0,
      invalidRecordCount: 0,
      canImport: false,
    };
  }

  const plans = [];
  const seenKeys = new Set();

  records.forEach((plan, index) => {
    const recordNumber = index + 1;
    if (
      !isPlanRecord(plan) ||
      !isPlanRecord(plan.user) ||
      typeof plan.user.safe_name !== 'string' ||
      plan.user.safe_name.trim() === ''
    ) {
      issues.push({
        record: recordNumber,
        message: `Plan ${recordNumber} must be a JSON object with a non-empty user.safe_name.`,
      });
      return;
    }

    plans.push(plan);
    const key = `cfg_${plan.user.safe_name}`;
    if (seenKeys.has(key)) {
      issues.push({
        record: recordNumber,
        message: `Plan ${recordNumber} uses duplicate saved-plan key "${key}".`,
      });
      return;
    }

    seenKeys.add(key);
    if (storage) {
      try {
        if (storage.getItem(key) !== null) {
          issues.push({
            record: recordNumber,
            message: `Saved-plan key "${key}" already exists. Rename or remove it before importing.`,
          });
        }
      } catch {
        issues.push({
          record: null,
          message: 'Unable to check saved-plan storage. Check browser storage access and try again.',
        });
      }
    }
  });

  const invalidRecordCount = new Set(issues.filter((issue) => issue.record !== null).map((issue) => issue.record)).size;
  return {
    plans,
    issues,
    recordCount: records.length,
    invalidRecordCount,
    canImport: plans.length === records.length && issues.length === 0,
  };
}

export function importPlans(jsonText, storage = globalThis.localStorage) {
  if (!storage) throw new Error('Browser storage is unavailable.');

  const preview = previewPlanImport(jsonText, storage);
  if (!preview.canImport) throw new TypeError(preview.issues.map((issue) => issue.message).join(' '));

  const writtenKeys = [];
  try {
    preview.plans.forEach((plan) => {
      const key = `cfg_${plan.user.safe_name}`;
      storage.setItem(key, JSON.stringify(plan));
      writtenKeys.push(key);
    });
  } catch (error) {
    writtenKeys.reverse().forEach((key) => {
      try {
        storage.removeItem(key);
      } catch {
        // Preserve the original storage error if rollback is unavailable.
      }
    });
    throw error;
  }

  return preview.plans.length;
}
