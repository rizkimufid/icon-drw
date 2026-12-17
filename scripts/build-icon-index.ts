import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Resvg } from '@resvg/resvg-js';

import {
  RASTER_SIZE,
  SHAPE_ALGORITHM,
  SHAPE_VERSION,
  SIGNATURE_SIZE,
} from '../src/lib/core/shape/constants';
import { normalizeRgba } from '../src/lib/core/shape/normalizeRgba';
import { vectorNorm } from '../src/lib/core/shape/vectorNorm';
import {
  parseDataset,
  parseIndex,
  parseManifest,
  parseMetadata,
} from '../src/lib/features/matching/lib/validateDataset';
import type { IconIndex, Manifest } from '../src/lib/features/matching/types';
import { resolveUnderRoot, sha256Hex } from './lib/schema/datasetBuild';

async function main(): Promise<void> {
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const dataDir = resolve(repoRoot, 'src/lib/data');
  const staticRoot = resolve(repoRoot, 'static');

  const metadataBytes = await readFile(resolve(dataDir, 'icons.meta.json'));
  const metadata = parseMetadata(JSON.parse(metadataBytes.toString('utf8')));
  const metadataSha256 = sha256Hex(metadataBytes);

  const entries: { iconId: string; vector: number[] }[] = [];

  for (const icon of metadata.icons) {
    const svgPath = resolveUnderRoot(
      resolve(staticRoot, 'icons'),
      icon.svgPath.replace(/^icons\//, ''),
    );
    const svgContent = await readFile(svgPath, 'utf8');
    const rendered = new Resvg(svgContent, {
      fitTo: { mode: 'width', value: RASTER_SIZE },
      font: { loadSystemFonts: false },
    }).render();

    if (rendered.width !== RASTER_SIZE || rendered.height !== RASTER_SIZE) {
      throw new Error(
        `Unexpected raster dimensions for ${icon.id}: ${rendered.width}x${rendered.height}`,
      );
    }

    const signature = normalizeRgba(rendered.pixels, rendered.width, rendered.height);
    if (vectorNorm(signature, true) === 0) {
      throw new Error(`Zero shape signature norm for ${icon.id}`);
    }

    entries.push({
      iconId: icon.id,
      vector: Array.from(signature),
    });
  }

  const index: IconIndex = parseIndex({
    schemaVersion: metadata.schemaVersion,
    datasetVersion: metadata.datasetVersion,
    count: metadata.count,
    version: SHAPE_VERSION,
    algo: SHAPE_ALGORITHM,
    size: SIGNATURE_SIZE,
    entries,
  });

  const indexString = JSON.stringify(index);
  const indexBytes = Buffer.from(indexString, 'utf8');
  const indexSha256 = sha256Hex(indexBytes);

  const sourceVersions: Record<string, string> = {};
  for (const source of metadata.sources) {
    sourceVersions[source.set] = source.sourceVersion;
  }

  const manifest: Manifest = parseManifest({
    schemaVersion: metadata.schemaVersion,
    datasetVersion: metadata.datasetVersion,
    count: metadata.count,
    version: SHAPE_VERSION,
    algo: SHAPE_ALGORITHM,
    size: SIGNATURE_SIZE,
    encoding: 'json-float32',
    sourceVersions,
    sha256: {
      metadata: metadataSha256,
      index: indexSha256,
    },
  });

  parseDataset(metadata, index, manifest);

  await writeFile(resolve(dataDir, 'icons.index.v3.json'), indexBytes);
  await writeFile(
    resolve(dataDir, 'manifest.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );

  console.info(
    `Built shape index (${index.count} icons, ${(indexBytes.byteLength / (1024 * 1024)).toFixed(2)} MiB, version=${index.version}, datasetVersion=${manifest.datasetVersion}).`,
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
