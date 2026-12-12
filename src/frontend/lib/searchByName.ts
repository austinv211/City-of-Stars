const norm = (s: string) => s.trim().toLowerCase();

/** Names containing the query, those starting with it first; at most `limit`. */
export function searchByName<T extends { name: string }>(
  items: readonly T[],
  query: string,
  limit = 12,
): T[] {
  const q = norm(query);
  if (!q) return [];
  const hits = items.filter((e) => norm(e.name).includes(q));
  const starts = (e: T) => (norm(e.name).startsWith(q) ? 0 : 1);
  return hits
    .sort((a, b) => starts(a) - starts(b) || a.name.localeCompare(b.name))
    .slice(0, limit);
}
