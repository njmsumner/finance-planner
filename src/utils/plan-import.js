export function parsePlanImport(jsonText) {
  const parsed = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
  const plans = Array.isArray(parsed) ? parsed : [parsed];

  if (plans.length === 0) throw new TypeError('The import does not contain any saved plans.');

  for (const [index, plan] of plans.entries()) {
    const safeName = plan?.user?.safe_name;
    if (!plan || typeof plan !== 'object' || typeof safeName !== 'string' || safeName.trim() === '') {
      throw new TypeError(`Plan ${index + 1} must include user.safe_name.`);
    }
  }

  return plans;
}

export function importPlans(jsonText, storage = globalThis.localStorage) {
  if (!storage) throw new Error('Browser storage is unavailable.');

  const plans = parsePlanImport(jsonText);
  plans.forEach((plan) => {
    storage.setItem(`cfg_${plan.user.safe_name}`, JSON.stringify(plan));
  });

  return plans.length;
}
