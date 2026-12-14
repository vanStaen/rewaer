/**
 * Suggestions for a free-text field, from values the user typed before.
 *
 * Values are trimmed and grouped case-insensitively (the most used spelling
 * wins), sorted by how often they were used, then alphabetically. Only values
 * containing the query are kept, and the query itself is left out once it is
 * typed in full.
 */
export const getSuggestions = (
  values: (string | null | undefined)[],
  query: string = "",
  limit: number = 8,
): string[] => {
  const groups = new Map<string, Map<string, number>>();
  values.forEach((value) => {
    const text = value?.trim();
    if (!text) return;
    const key = text.toLowerCase();
    const spellings = groups.get(key) ?? new Map<string, number>();
    spellings.set(text, (spellings.get(text) ?? 0) + 1);
    groups.set(key, spellings);
  });

  const needle = query.trim().toLowerCase();
  const entries = [...groups.entries()]
    .filter(([key]) => key.includes(needle) && key !== needle)
    .map(([, spellings]) => {
      let total = 0;
      let best = "";
      let bestCount = 0;
      spellings.forEach((count, spelling) => {
        total += count;
        if (count > bestCount) {
          best = spelling;
          bestCount = count;
        }
      });
      return { value: best, count: total };
    });

  entries.sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  return entries.slice(0, limit).map((entry) => entry.value);
};
