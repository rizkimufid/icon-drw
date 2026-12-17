import type { IconStyle } from '$lib/features/icons';

/** Text, set and optional style restrict candidates before shape ranking. */
export type SearchFilters = {
  query: string;
  /** Omitted means all sets. */
  set?: string;
  /** Omitted means all styles. */
  style?: IconStyle;
};
