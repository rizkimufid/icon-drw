import { createHash } from 'node:crypto';
import { resolve, sep } from 'node:path';

import type { IconSourcesConfig } from '../licenses/lucideNotices';

export function sha256Hex(content: string | Uint8Array): string {
  return createHash('sha256').update(content).digest('hex');
}

export function resolveUnderRoot(rootDir: string, relativePath: string): string {
  if (relativePath.includes('..') || relativePath.startsWith('/')) {
    throw new Error(`Unsafe relative path: ${relativePath}`);
  }
  const root = resolve(rootDir);
  const target = resolve(root, relativePath);
  if (target !== root && !target.startsWith(`${root}${sep}`)) {
    throw new Error(`Path escapes allowed directory: ${relativePath}`);
  }
  return target;
}

export type SvgDigestEntry = {
  id: string;
  svgSha256: string;
};

/**
 * Computes deterministic datasetVersion from sorted source pins, import config,
 * notice hashes, and final distributed SVG hashes (without timestamps).
 */
export function computeDatasetVersion(input: {
  config: IconSourcesConfig;
  noticeHashes: Record<string, string>;
  svgDigests: readonly SvgDigestEntry[];
}): string {
  const sortedSources = Object.entries(input.config)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([set, value]) => ({
      set,
      repository: value.repository,
      revision: value.revision,
      licenseSha256: value.licenseSha256,
    }));

  const sortedNotices = Object.entries(input.noticeHashes)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, hash]) => ({ key, hash }));

  const sortedSvgs = [...input.svgDigests].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  const payload = JSON.stringify({
    schemaVersion: 1,
    sources: sortedSources,
    notices: sortedNotices,
    svgs: sortedSvgs,
  });

  return sha256Hex(payload);
}
