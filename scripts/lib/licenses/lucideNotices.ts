import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { z } from 'zod';

import type { Source } from '../../../src/lib/features/icons/types';

export const iconSourcesSchema = z.strictObject({
  lucide: z.strictObject({
    repository: z.url(),
    revision: z.string().regex(/^[a-f0-9]{40}$/),
    licenseFile: z.literal('licenses/lucide.txt'),
    licenseSha256: z.string().regex(/^[a-f0-9]{64}$/),
  }),
});

export type IconSourcesConfig = z.infer<typeof iconSourcesSchema>;

export type LucideNoticeBundle = {
  config: IconSourcesConfig;
  licenseSha256: string;
  iscNotice: string;
  mitFeatherNotice: string;
  featherNames: Set<string>;
  source: Source;
};

export async function loadIconSources(repoRoot: string): Promise<IconSourcesConfig> {
  const raw = await readFile(resolve(repoRoot, 'scripts/icon-sources.json'), 'utf8');
  return iconSourcesSchema.parse(JSON.parse(raw));
}

export async function loadLucideNoticeBundle(repoRoot: string): Promise<LucideNoticeBundle> {
  const config = await loadIconSources(repoRoot);
  const licenseBytes = await readFile(resolve(repoRoot, config.lucide.licenseFile));
  const licenseSha256 = createHash('sha256').update(licenseBytes).digest('hex');
  if (licenseSha256 !== config.lucide.licenseSha256) {
    throw new Error(
      `License file SHA-256 mismatch: expected ${config.lucide.licenseSha256}, got ${licenseSha256}`,
    );
  }

  const text = licenseBytes.toString('utf8').replace(/\r\n/g, '\n');
  const separator = '\n---\n';
  const splitIndex = text.indexOf(separator);
  if (splitIndex === -1) {
    throw new Error('Could not split ISC and Feather MIT sections in licenses/lucide.txt');
  }

  const iscNotice = text.slice(0, splitIndex).trim();
  const tail = text.slice(splitIndex + separator.length).trim();

  const featherListMatch =
    /The following Lucide icons are derived from the Feather project:\s*\n\s*\n([^\n]+)/.exec(tail);
  if (!featherListMatch || !featherListMatch[1]) {
    throw new Error('Could not parse Feather derivative list in licenses/lucide.txt');
  }
  const featherNames = new Set(
    featherListMatch[1]
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0),
  );

  const mitMarker = 'The MIT License (MIT)';
  const mitStart = tail.indexOf(mitMarker);
  if (mitStart === -1) {
    throw new Error('Could not find MIT license text in licenses/lucide.txt');
  }
  const mitFeatherNotice = tail.slice(mitStart).trim();

  if (!iscNotice.includes('ISC License') || !mitFeatherNotice.includes('Cole Bemis')) {
    throw new Error('Parsed license notices are incomplete');
  }

  const source: Source = {
    set: 'lucide',
    repository: config.lucide.repository,
    sourceVersion: config.lucide.revision,
    notices: {
      isc: { identifier: 'ISC', text: iscNotice },
      'mit-feather': { identifier: 'MIT', text: mitFeatherNotice },
    },
  };

  return {
    config,
    licenseSha256,
    iscNotice,
    mitFeatherNotice,
    featherNames,
    source,
  };
}

export function resolveLucideIconLicenses(
  slug: string,
  aliases: readonly string[],
  bundle: LucideNoticeBundle,
): { licenses: string[]; commentNotice: string } {
  const isFeatherDerivative =
    bundle.featherNames.has(slug) || aliases.some((alias) => bundle.featherNames.has(alias));

  if (isFeatherDerivative) {
    return {
      licenses: ['isc', 'mit-feather'],
      commentNotice: `${bundle.iscNotice}\n\n${bundle.mitFeatherNotice}`,
    };
  }

  return {
    licenses: ['isc'],
    commentNotice: bundle.iscNotice,
  };
}
