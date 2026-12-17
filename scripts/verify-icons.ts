import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseDataset } from '../src/lib/features/matching/lib/validateDataset';
import { loadLucideNoticeBundle } from './lib/licenses/lucideNotices';
import { computeDatasetVersion, resolveUnderRoot, sha256Hex } from './lib/schema/datasetBuild';
import { validateSvg } from './lib/svg/validateSvg';

async function main(): Promise<void> {
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const dataDir = resolve(repoRoot, 'src/lib/data');
  const staticIconsDir = resolve(repoRoot, 'static/icons');

  const bundle = await loadLucideNoticeBundle(repoRoot);

  const [metaBytes, indexBytes, manifestBytes] = await Promise.all([
    readFile(resolve(dataDir, 'icons.meta.json')),
    readFile(resolve(dataDir, 'icons.index.v3.json')),
    readFile(resolve(dataDir, 'manifest.json')),
  ]);

  const parsed = parseDataset(
    JSON.parse(metaBytes.toString('utf8')),
    JSON.parse(indexBytes.toString('utf8')),
    JSON.parse(manifestBytes.toString('utf8')),
  );

  assert.equal(sha256Hex(metaBytes), parsed.manifest.sha256.metadata, 'Metadata SHA-256 mismatch');
  assert.equal(sha256Hex(indexBytes), parsed.manifest.sha256.index, 'Index SHA-256 mismatch');

  const lucideSource = parsed.metadata.sources.find((source) => source.set === 'lucide');
  assert.ok(lucideSource, 'Missing lucide source in metadata');
  assert.equal(lucideSource.repository, bundle.config.lucide.repository);
  assert.equal(lucideSource.sourceVersion, bundle.config.lucide.revision);

  const expectedFiles = new Set<string>();
  const svgDigests: { id: string; svgSha256: string }[] = [];
  let iscOnlyCount = 0;
  let featherMitCount = 0;

  for (const icon of parsed.metadata.icons) {
    assert.ok(icon.svgPath.startsWith('icons/lucide/'), `Unexpected svgPath: ${icon.svgPath}`);
    const relativeToIcons = icon.svgPath.replace(/^icons\//, '');
    expectedFiles.add(relativeToIcons);

    const diskPath = resolveUnderRoot(staticIconsDir, relativeToIcons);
    const svgText = await readFile(diskPath, 'utf8');
    const validated = validateSvg(svgText);
    assert.equal(validated.viewBox, icon.viewBox, `viewBox mismatch for ${icon.id}`);

    const commentsJoined = validated.comments.join('\n');
    assert.ok(
      commentsJoined.includes(bundle.iscNotice),
      `Missing ISC license notice XML comment in ${icon.svgPath}`,
    );

    if (icon.licenses.includes('mit-feather')) {
      assert.ok(
        commentsJoined.includes(bundle.mitFeatherNotice),
        `Missing MIT Feather notice XML comment in ${icon.svgPath}`,
      );
      featherMitCount++;
    } else {
      iscOnlyCount++;
    }

    svgDigests.push({ id: icon.id, svgSha256: sha256Hex(svgText) });
  }

  const lucideDirFiles = (await readdir(resolveUnderRoot(staticIconsDir, 'lucide')))
    .filter((entry) => entry.endsWith('.svg'))
    .map((entry) => `lucide/${entry}`);

  assert.equal(
    lucideDirFiles.length,
    expectedFiles.size,
    `Mismatch between disk SVG files (${lucideDirFiles.length}) and metadata (${expectedFiles.size})`,
  );
  for (const file of lucideDirFiles) {
    assert.ok(expectedFiles.has(file), `Unlisted SVG file on disk: ${file}`);
  }

  const expectedDatasetVersion = computeDatasetVersion({
    config: bundle.config,
    noticeHashes: {
      lucide: bundle.licenseSha256,
      isc: sha256Hex(bundle.iscNotice),
      'mit-feather': sha256Hex(bundle.mitFeatherNotice),
    },
    svgDigests,
  });
  assert.equal(
    parsed.metadata.datasetVersion,
    expectedDatasetVersion,
    'Deterministic datasetVersion mismatch',
  );

  assert.ok(
    iscOnlyCount > 0 && featherMitCount > 0,
    'Expected both ISC-only and Feather MIT icons',
  );
  console.info(
    `Verified ${parsed.metadata.count} icons (${iscOnlyCount} ISC-only, ${featherMitCount} ISC+MIT Feather), 1:1 SVG/metadata/index parity, SHA-256 manifest, and datasetVersion=${parsed.metadata.datasetVersion}.`,
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
