import { z } from 'zod';

import {
  SHAPE_ALGORITHM,
  SHAPE_VERSION,
  SIGNATURE_SIZE,
  SIGNATURE_LENGTH,
} from '../../../core/shape/constants';
import { vectorNorm } from '../../../core/shape/vectorNorm';
import type { Metadata } from '../../icons/index';
import type { IconIndex, Manifest } from '../types';

const text = z.string().refine((value) => value.trim().length > 0, 'Must not be blank');
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const iconId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*:[a-z0-9]+(?:-[a-z0-9]+)*$/);
const sha = z.string().regex(/^[a-f0-9]{40}$/);
const hash = z.string().regex(/^[a-f0-9]{64}$/);
const url = z.url().refine((value) => {
  const parsed = new URL(value);
  return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
}, 'Expected an HTTPS source URL without credentials');
const dataset = {
  schemaVersion: z.literal(1),
  datasetVersion: hash,
  count: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
};
const algorithm = {
  version: z.literal(SHAPE_VERSION),
  algo: z.literal(SHAPE_ALGORITHM),
  size: z.literal(SIGNATURE_SIZE),
};
const metadataSchema = z.strictObject({
  ...dataset,
  sources: z.array(
    z.strictObject({
      set: slug,
      repository: url,
      sourceVersion: sha,
      notices: z
        .record(text, z.strictObject({ identifier: text, text }))
        .refine((notices) => Object.keys(notices).length > 0, 'Source must include notices'),
    }),
  ),
  icons: z.array(
    z.strictObject({
      id: iconId,
      name: text,
      set: slug,
      style: z.enum(['outline', 'filled', 'mixed']).optional(),
      tags: z.array(text),
      licenses: z.array(text).min(1),
      source: url,
      svgPath: z.string().regex(/^icons\/[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*\.svg$/),
      viewBox: text.refine((value) => {
        const parts = value
          .trim()
          .split(/[\s,]+/)
          .map(Number);
        return (
          parts.length === 4 &&
          parts.every(Number.isFinite) &&
          (parts[2] ?? 0) > 0 &&
          (parts[3] ?? 0) > 0
        );
      }, 'Invalid SVG viewBox'),
    }),
  ),
});
const indexSchema = z.strictObject({
  ...dataset,
  ...algorithm,
  entries: z.array(
    z.strictObject({
      iconId,
      vector: z.array(z.number().min(0).max(1)).length(SIGNATURE_LENGTH),
    }),
  ),
});
const manifestSchema = z.strictObject({
  ...dataset,
  ...algorithm,
  encoding: z.literal('json-float32'),
  sourceVersions: z.record(slug, sha),
  sha256: z.strictObject({ metadata: hash, index: hash }),
});

function requireUnique(values: readonly string[], label: string): void {
  if (new Set(values).size !== values.length) throw new Error(`Duplicate ${label}`);
}

export function parseMetadata(value: unknown): Metadata {
  const parsed = metadataSchema.parse(value);
  if (parsed.count !== parsed.icons.length) throw new Error('Metadata count mismatch');
  requireUnique(
    parsed.icons.map((icon) => icon.id),
    'metadata icon ID',
  );
  requireUnique(
    parsed.sources.map((source) => source.set),
    'source set',
  );
  const sources = new Map(parsed.sources.map((source) => [source.set, source]));
  for (const icon of parsed.icons) {
    const source = sources.get(icon.set);
    if (!source) throw new Error(`Unknown source set for ${icon.id}`);
    if (!icon.id.startsWith(`${icon.set}:`) || !icon.svgPath.startsWith(`icons/${icon.set}/`)) {
      throw new Error(`Icon ID or asset path does not match set: ${icon.id}`);
    }
    requireUnique(icon.licenses, `license reference for ${icon.id}`);
    for (const notice of icon.licenses) {
      if (!Object.hasOwn(source.notices, notice))
        throw new Error(`Unknown notice ${notice} for ${icon.id}`);
    }
    const repository = new URL(source.repository);
    const origin = new URL(icon.source);
    if (
      origin.origin !== repository.origin ||
      !origin.pathname.startsWith(`${repository.pathname.replace(/\/$/, '')}/`) ||
      !origin.pathname.split('/').includes(source.sourceVersion)
    ) {
      throw new Error(`Source URL is not pinned to the source repository revision: ${icon.id}`);
    }
  }
  // Omit absent optional fields rather than returning an explicit undefined.
  const icons = parsed.icons.map(({ style, ...icon }) =>
    style === undefined ? icon : { ...icon, style },
  );
  return { ...parsed, icons };
}

export function parseIndex(value: unknown): IconIndex {
  const index = indexSchema.parse(value);
  if (index.count !== index.entries.length) throw new Error('Index count mismatch');
  requireUnique(
    index.entries.map((entry) => entry.iconId),
    'index icon ID',
  );
  for (const entry of index.entries) {
    if (vectorNorm(entry.vector, true) === 0) {
      throw new Error(`Zero Float32 norm for ${entry.iconId}`);
    }
  }
  return index;
}

export function parseManifest(value: unknown): Manifest {
  return manifestSchema.parse(value);
}

/** Validates relationships; byte-level artifact hashes are verified by the build pipeline. */
export function parseDataset(
  metadata: unknown,
  index: unknown,
  manifest: unknown,
): {
  metadata: Metadata;
  index: IconIndex;
  manifest: Manifest;
} {
  const parsed = {
    metadata: parseMetadata(metadata),
    index: parseIndex(index),
    manifest: parseManifest(manifest),
  };
  for (const artifact of [parsed.metadata, parsed.index]) {
    if (
      artifact.datasetVersion !== parsed.manifest.datasetVersion ||
      artifact.count !== parsed.manifest.count ||
      artifact.schemaVersion !== parsed.manifest.schemaVersion
    )
      throw new Error('Dataset version or count mismatch');
  }
  const ids = new Set(parsed.metadata.icons.map((icon) => icon.id));
  for (const entry of parsed.index.entries) {
    if (!ids.has(entry.iconId)) throw new Error(`Unpaired index ID: ${entry.iconId}`);
  }
  if (Object.keys(parsed.manifest.sourceVersions).length !== parsed.metadata.sources.length) {
    throw new Error('Source version count mismatch');
  }
  for (const source of parsed.metadata.sources) {
    if (
      !Object.hasOwn(parsed.manifest.sourceVersions, source.set) ||
      parsed.manifest.sourceVersions[source.set] !== source.sourceVersion
    )
      throw new Error(`Source version mismatch: ${source.set}`);
  }
  return parsed;
}
