import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { z } from 'zod';

import type { IconMeta, Metadata } from '../src/lib/features/icons/types';
import { parseMetadata } from '../src/lib/features/matching/lib/validateDataset';
import { loadLucideNoticeBundle, resolveLucideIconLicenses } from './lib/licenses/lucideNotices';
import { computeDatasetVersion, resolveUnderRoot, sha256Hex } from './lib/schema/datasetBuild';
import { ensureLucideSourceDir } from './lib/source/fetchLucideSource';
import { optimizeSvgWithNotice } from './lib/svg/optimizeAndNotice';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const lucideIconMetaJsonSchema = z.object({
  tags: z.array(z.string()).optional(),
  categories: z.array(z.string()).optional(),
  aliases: z
    .array(
      z.union([
        z.string(),
        z.object({
          name: z.string(),
        }),
      ]),
    )
    .optional(),
});

function collectTags(
  slug: string,
  parsedJson: z.infer<typeof lucideIconMetaJsonSchema>,
): { tags: string[]; aliases: string[] } {
  const aliases = (parsedJson.aliases ?? [])
    .map((entry) => (typeof entry === 'string' ? entry : entry.name).trim())
    .filter((value) => value.length > 0);

  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of [...(parsedJson.tags ?? []), ...(parsedJson.categories ?? []), ...aliases]) {
    const trimmed = raw.trim();
    if (!trimmed || trimmed === slug || seen.has(trimmed)) continue;
    seen.add(trimmed);
    tags.push(trimmed);
  }
  return { tags, aliases };
}

async function main(): Promise<void> {
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const bundle = await loadLucideNoticeBundle(repoRoot);
  const sourceDir = await ensureLucideSourceDir(
    repoRoot,
    bundle.config.lucide.repository,
    bundle.config.lucide.revision,
    bundle.config.lucide.licenseSha256,
  );

  const sourceIconsDir = resolve(sourceDir, 'icons');
  const entries = (await readdir(sourceIconsDir))
    .filter((file) => file.endsWith('.svg'))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  const staticIconsRoot = resolve(repoRoot, 'static/icons');
  const lucideOutDir = resolveUnderRoot(staticIconsRoot, 'lucide');
  await rm(lucideOutDir, { recursive: true, force: true });
  await mkdir(lucideOutDir, { recursive: true });

  const icons: IconMeta[] = [];
  const svgDigests: { id: string; svgSha256: string }[] = [];
  const rejected: { file: string; reason: string }[] = [];

  for (const file of entries) {
    const slug = file.slice(0, -4);
    if (!SLUG_RE.test(slug)) {
      rejected.push({ file, reason: `Invalid slug format: ${slug}` });
      continue;
    }

    try {
      const svgPath = resolve(sourceIconsDir, file);
      const jsonPath = resolve(sourceIconsDir, `${slug}.json`);
      const [rawSvg, rawMeta] = await Promise.all([
        readFile(svgPath, 'utf8'),
        readFile(jsonPath, 'utf8'),
      ]);
      const parsedJson = lucideIconMetaJsonSchema.parse(JSON.parse(rawMeta));
      const { tags, aliases } = collectTags(slug, parsedJson);
      const { licenses, commentNotice } = resolveLucideIconLicenses(slug, aliases, bundle);
      const distributed = optimizeSvgWithNotice(rawSvg, commentNotice);

      const relativeAssetPath = `icons/lucide/${slug}.svg`;
      const outPath = resolveUnderRoot(resolve(repoRoot, 'static'), relativeAssetPath);
      await writeFile(outPath, distributed.svg, 'utf8');

      const id = `lucide:${slug}`;
      const cleanRepo = bundle.config.lucide.repository.replace(/\/$/, '');
      icons.push({
        id,
        name: slug,
        set: 'lucide',
        style: 'outline',
        tags,
        licenses,
        source: `${cleanRepo}/blob/${bundle.config.lucide.revision}/icons/${slug}.svg`,
        svgPath: relativeAssetPath,
        viewBox: distributed.validated.viewBox,
      });
      svgDigests.push({ id, svgSha256: sha256Hex(distributed.svg) });
    } catch (error) {
      rejected.push({
        file,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  }

  if (rejected.length > 0) {
    for (const item of rejected) {
      console.error(`Rejected ${item.file}: ${item.reason}`);
    }
    throw new Error(
      `Icon import failed: ${rejected.length} of ${entries.length} source SVGs rejected`,
    );
  }

  if (icons.length === 0) {
    throw new Error('No icons imported');
  }

  icons.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  const datasetVersion = computeDatasetVersion({
    config: bundle.config,
    noticeHashes: {
      lucide: bundle.licenseSha256,
      isc: sha256Hex(bundle.iscNotice),
      'mit-feather': sha256Hex(bundle.mitFeatherNotice),
    },
    svgDigests,
  });

  const metadata: Metadata = parseMetadata({
    schemaVersion: 1,
    datasetVersion,
    count: icons.length,
    sources: [bundle.source],
    icons,
  });

  const dataDir = resolve(repoRoot, 'src/lib/data');
  await mkdir(dataDir, { recursive: true });
  await writeFile(
    resolve(dataDir, 'icons.meta.json'),
    `${JSON.stringify(metadata, null, 2)}\n`,
    'utf8',
  );

  console.info(
    `Imported ${metadata.count} valid Lucide icons (source=${entries.length}, passed=${icons.length}, rejected=${rejected.length}, datasetVersion=${datasetVersion}).`,
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
