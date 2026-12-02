export function readJson(key, fallback, storage = globalThis.localStorage) {
  if (!storage) return fallback;

  try {
    const rawValue = storage.getItem(key);
    return rawValue === null ? fallback : JSON.parse(rawValue);
  } catch {
    return fallback;
  }
}

export function writeJson(key, value, storage = globalThis.localStorage) {
  if (!storage) return false;
  storage.setItem(key, JSON.stringify(value));
  return true;
}

export function clearSavedPlans(storage = globalThis.localStorage) {
  if (!storage) return 0;

  const planKeys = Object.keys(storage).filter((key) => key.startsWith('cfg_'));
  planKeys.forEach((key) => storage.removeItem(key));
  return planKeys.length;
}
