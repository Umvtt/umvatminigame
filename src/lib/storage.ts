/** localStorage helpers that never throw (private mode, blocked storage, bad JSON). */
export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: the game still works, it just won't remember */
  }
}

export const readNumber = (key: string) => {
  const v = Number(readJSON<unknown>(key, 0));
  return Number.isFinite(v) ? v : 0;
};
