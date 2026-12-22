/** Draws one item of a list. `random` is injected so a test can choose the draw. Empty list: null. */
export function draw<T>(
  items: readonly T[],
  random: () => number = Math.random,
): { index: number; value: T } | null {
  if (items.length === 0) return null;
  const index = Math.min(items.length - 1, Math.floor(random() * items.length));
  return { index, value: items[index] as T };
}
