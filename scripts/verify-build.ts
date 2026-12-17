import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SHAPE_ALGORITHM } from '../src/lib/core/shape/constants';

const MAX_PRELOAD_CHUNK_BYTES = 200 * 1024;

async function main(): Promise<void> {
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const buildDir = resolve(repoRoot, 'build');

  const [indexHtml, licensesHtml, prototypeHtml] = await Promise.all([
    readFile(resolve(buildDir, 'index.html'), 'utf8'),
    readFile(resolve(buildDir, 'licenses/index.html'), 'utf8'),
    readFile(resolve(buildDir, 'prototype/index.html'), 'utf8'),
  ]);

  assert.ok(indexHtml.includes('id="licenses"'), 'build/index.html must include #licenses anchor');
  assert.ok(
    licensesHtml.includes('Licenses'),
    'build/licenses/index.html must render Licenses heading',
  );
  assert.ok(
    prototypeHtml.includes('Sketch an icon'),
    'build/prototype/index.html must render prototype',
  );
  assert.ok(!indexHtml.includes(SHAPE_ALGORITHM), 'Initial HTML must not embed the shape index');

  const basePath = process.env.BASE_PATH ?? '';
  const licensePath = `${basePath}/licenses/`;
  const hasLicenseLink = [...indexHtml.matchAll(/href="([^"]+)"/g)].some((match) => {
    const href = match[1];
    return (
      href !== undefined &&
      new URL(href, `https://pages.invalid${basePath}/`).pathname === licensePath
    );
  });
  assert.ok(hasLicenseLink, `Root page must link to ${licensePath}`);

  const preloadMatches = [...indexHtml.matchAll(/href="([^"]+\.js)"/g)];
  assert.ok(preloadMatches.length > 0, 'Expected modulepreload JS chunks in build/index.html');

  for (const match of preloadMatches) {
    const href = match[1];
    if (!href) continue;
    const assetUrl = new URL(href, `https://pages.invalid${basePath}/`);
    const pathname = decodeURIComponent(assetUrl.pathname);
    const basePrefix = basePath ? `${basePath}/` : '/';
    assert.ok(pathname.startsWith(basePrefix), `Preload URL is outside the base path: ${href}`);
    const relativePath = pathname.slice(basePrefix.length);
    const info = await stat(resolve(buildDir, relativePath));
    assert.ok(
      info.size <= MAX_PRELOAD_CHUNK_BYTES,
      `Initial chunk ${relativePath} (${info.size} B) exceeds ${MAX_PRELOAD_CHUNK_BYTES} B`,
    );
  }

  const [houseSvg, searchSvg] = await Promise.all([
    readFile(resolve(buildDir, 'icons/lucide/house.svg'), 'utf8'),
    readFile(resolve(buildDir, 'icons/lucide/search.svg'), 'utf8'),
  ]);
  assert.ok(houseSvg.includes('ISC License'), 'house.svg must retain ISC notice');
  assert.ok(
    searchSvg.includes('ISC License') && searchSvg.includes('The MIT License (MIT)'),
    'search.svg must retain both ISC and Feather MIT notices',
  );

  console.info('Verified static build artifacts.', {
    initialPreloadCount: preloadMatches.length,
    maxPreloadChunkBytes: MAX_PRELOAD_CHUNK_BYTES,
    verified: ['routes', 'SVG notices'],
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
