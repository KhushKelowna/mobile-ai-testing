/**
 * Checks that something is still true for a while. Needed when the bug would be a late change:
 * a check that passes at once would miss it. Returns the first wrong value, or null if it held.
 */
export async function firstChange<T>(read: () => Promise<T>, expected: T, forMs: number, now: () => number = Date.now): Promise<T | null> {
  const end = now() + forMs;
  do {
    const value = await read();
    if (JSON.stringify(value) !== JSON.stringify(expected)) return value;
  } while (now() < end);
  return null;
}
