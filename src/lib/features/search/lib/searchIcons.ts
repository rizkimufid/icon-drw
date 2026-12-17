import type { IconMeta } from '../../icons/index';

export function searchIcons(
  icons: readonly IconMeta[],
  query: string,
  filters: { set?: string; style?: string } = {},
): IconMeta[] {
  const needle = query.trim().toLowerCase();
  const ranked: { icon: IconMeta; rank: number }[] = [];
  for (const icon of icons) {
    if (filters.set !== undefined && icon.set !== filters.set) continue;
    if (filters.style !== undefined && icon.style !== filters.style) continue;
    const name = icon.name.toLowerCase();
    const rank =
      !needle || name === needle
        ? 0
        : name.startsWith(needle)
          ? 1
          : name.includes(needle)
            ? 2
            : icon.tags.some((tag) => tag.toLowerCase().includes(needle))
              ? 3
              : -1;
    if (rank >= 0) ranked.push({ icon, rank });
  }
  ranked.sort(
    (a, b) => a.rank - b.rank || compare(a.icon.name, b.icon.name) || compare(a.icon.id, b.icon.id),
  );
  return ranked.map(({ icon }) => icon);
}

function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
