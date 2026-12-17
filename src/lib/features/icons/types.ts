export type IconStyle = 'outline' | 'filled' | 'mixed';

export type IconMeta = {
  /** Stable identifier in set:slug form. */
  id: string;
  name: string;
  set: string;
  style?: IconStyle;
  tags: string[];
  /** Notice IDs in the corresponding source, not just SPDX identifiers. */
  licenses: string[];
  /** Source URL pinned to the imported revision. */
  source: string;
  /** Asset path relative to the site base. */
  svgPath: string;
  viewBox: string;
};

export type Source = {
  set: string;
  repository: string;
  /** Full source commit SHA. */
  sourceVersion: string;
  notices: Record<string, { identifier: string; text: string }>;
};

export type Dataset = {
  schemaVersion: number;
  datasetVersion: string;
  count: number;
};

export type Metadata = Dataset & {
  sources: Source[];
  icons: IconMeta[];
};
