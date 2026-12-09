export const COUNTER_KEY = "seo-destroyer-count";

export function computeDailySeedCount(now = new Date()): number {
  const seed =
    now.getFullYear() * 10000 +
    (now.getMonth() + 1) * 100 +
    now.getDate();
  return 847000 + (seed % 100000);
}

/**
 * Strictly read-only: NEVER writes to localStorage on initial page load.
 */
export function getInitialGlobalCount(
  storage: Pick<Storage, "getItem"> | undefined = typeof localStorage !== "undefined" ? localStorage : undefined
): number {
  try {
    const stored = storage?.getItem(COUNTER_KEY);
    if (stored) {
      const parsed = parseInt(stored, 10);
      if (Number.isFinite(parsed) && parsed >= 0) return parsed;
    }
  } catch {
    /* ignore */
  }
  return computeDailySeedCount();
}

export function persistGlobalCount(
  count: number,
  storage: Pick<Storage, "setItem"> | undefined = typeof localStorage !== "undefined" ? localStorage : undefined
): void {
  try {
    storage?.setItem(COUNTER_KEY, String(count));
  } catch {
    /* ignore */
  }
}
