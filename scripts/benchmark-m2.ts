import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

import { Resvg } from '@resvg/resvg-js';

import {
  RASTER_SIZE,
  SHAPE_ALGORITHM,
  SHAPE_VERSION,
  SIGNATURE_LENGTH,
} from '../src/lib/core/shape/constants';
import { normalizeRgba } from '../src/lib/core/shape/normalizeRgba';
import { ShapeBitmapMatcher } from '../src/lib/features/matching/lib/shapeBitmapMatcher';
import { parseDataset } from '../src/lib/features/matching/lib/validateDataset';
import type { IconIndex } from '../src/lib/features/matching/types';

type SketchSpec = {
  concept: string;
  relevantIds: string[];
  /** Rough stroke paths in 320x320 logical CanvasBoard coordinates (brush 3 px -> scaled to 128). */
  svg320: string;
};

// Frozen 10 concepts from docs/testing-and-benchmark.md (arrow=right, file/folder=folder).
const SKETCHES: SketchSpec[] = [
  {
    concept: 'house',
    relevantIds: ['lucide:house'],
    svg320:
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320" fill="none" stroke="black" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M70 150 L160 72 L250 150 M90 138 L90 250 L230 250 L230 138 M140 250 L140 190 L180 190 L180 250"/></svg>',
  },
  {
    concept: 'search',
    relevantIds: ['lucide:search'],
    svg320:
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320" fill="none" stroke="black" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><circle cx="142" cy="142" r="64"/><path d="M188 188 L248 248"/></svg>',
  },
  {
    concept: 'user',
    relevantIds: ['lucide:user', 'lucide:user-round'],
    svg320:
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320" fill="none" stroke="black" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><circle cx="160" cy="108" r="38"/><path d="M88 246 C92 194 228 194 232 246"/></svg>',
  },
  {
    concept: 'settings',
    relevantIds: ['lucide:settings', 'lucide:cog'],
    svg320:
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320" fill="none" stroke="black" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><circle cx="160" cy="160" r="34"/><circle cx="160" cy="160" r="76"/><path d="M160 66 L160 86 M160 234 L160 254 M66 160 L86 160 M234 160 L254 160 M94 94 L108 108 M212 212 L226 226 M226 94 L212 108 M108 212 L94 226"/></svg>',
  },
  {
    concept: 'arrow-right',
    relevantIds: ['lucide:arrow-right'],
    svg320:
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320" fill="none" stroke="black" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M76 160 L244 160 M184 102 L244 160 L184 218"/></svg>',
  },
  {
    concept: 'heart',
    relevantIds: ['lucide:heart'],
    svg320:
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320" fill="none" stroke="black" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M160 246 C115 208 68 170 68 124 C68 92 94 74 122 74 C142 74 154 88 160 100 C166 88 178 74 198 74 C226 74 252 92 252 124 C252 170 205 208 160 246 Z"/></svg>',
  },
  {
    concept: 'plus',
    relevantIds: ['lucide:plus'],
    svg320:
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320" fill="none" stroke="black" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M160 80 L160 240 M80 160 L240 160"/></svg>',
  },
  {
    concept: 'close (x)',
    relevantIds: ['lucide:x'],
    svg320:
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320" fill="none" stroke="black" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M88 88 L232 232 M232 88 L88 232"/></svg>',
  },
  {
    concept: 'menu',
    relevantIds: ['lucide:menu'],
    svg320:
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320" fill="none" stroke="black" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M76 106 L244 106 M76 160 L244 160 M76 214 L244 214"/></svg>',
  },
  {
    concept: 'folder',
    relevantIds: ['lucide:folder'],
    svg320:
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320" fill="none" stroke="black" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M68 96 L132 96 L152 122 L252 122 L252 230 L68 230 Z"/></svg>',
  },
];

function percentile(values: readonly number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.max(0, Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1));
  return sorted[idx] ?? 0;
}

function makeSyntheticIndex(count: number, seed: number): IconIndex {
  let state = seed >>> 0;
  const nextFloat = (): number => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
  const entries = Array.from({ length: count }, (_, i) => {
    const vector = new Array<number>(SIGNATURE_LENGTH).fill(0);
    for (let j = 0; j < SIGNATURE_LENGTH; j++) {
      vector[j] = j % 7 === i % 7 ? Math.fround(0.2 + 0.8 * nextFloat()) : 0;
    }
    return { iconId: `synthetic:icon-${i}`, vector };
  });
  return {
    schemaVersion: 1,
    datasetVersion: '0'.repeat(64),
    count,
    version: SHAPE_VERSION,
    algo: SHAPE_ALGORITHM,
    size: 24,
    entries,
  };
}

async function main(): Promise<void> {
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const dataDir = resolve(repoRoot, 'src/lib/data');

  const [metaBytes, indexBytes, manifestBytes] = await Promise.all([
    readFile(resolve(dataDir, 'icons.meta.json')),
    readFile(resolve(dataDir, 'icons.index.v3.json')),
    readFile(resolve(dataDir, 'manifest.json')),
  ]);
  const gzipBytes = gzipSync(indexBytes);

  const memBefore = process.memoryUsage();
  const parsed = parseDataset(
    JSON.parse(metaBytes.toString('utf8')),
    JSON.parse(indexBytes.toString('utf8')),
    JSON.parse(manifestBytes.toString('utf8')),
  );
  const initStart = performance.now();
  const matcher = new ShapeBitmapMatcher(parsed.index);
  await matcher.init();
  const initMs = performance.now() - initStart;
  const memAfter = process.memoryUsage();

  const indexIds = new Set(parsed.index.entries.map((entry) => entry.iconId));
  for (const sketch of SKETCHES) {
    for (const id of sketch.relevantIds) {
      if (!indexIds.has(id)) {
        throw new Error(`Frozen ground truth ID missing from index: ${id}`);
      }
    }
  }

  const sketchVectors = SKETCHES.map((sketch) => {
    const rendered = new Resvg(sketch.svg320, {
      fitTo: { mode: 'width', value: RASTER_SIZE },
      font: { loadSystemFonts: false },
    }).render();
    return {
      sketch,
      pixels: rendered.pixels,
      width: rendered.width,
      height: rendered.height,
    };
  });

  // Warm-up (5 rounds outside sample)
  for (let w = 0; w < 5; w++) {
    for (const item of sketchVectors) {
      const sig = normalizeRgba(item.pixels, item.width, item.height);
      await matcher.match(sig, { limit: 20 });
    }
  }

  const DEBOUNCE_MS = 150;
  const perSketchEndToEnd: number[] = [];
  const perSketchMatchOnly: number[] = [];
  const rows: {
    concept: string;
    rank: number | null;
    hit12: boolean;
    matchMs: number;
    top3: string[];
  }[] = [];

  for (const item of sketchVectors) {
    const sig = normalizeRgba(item.pixels, item.width, item.height);
    const tMatchStart = performance.now();
    const results = await matcher.match(sig, { limit: 20 });
    const matchMs = performance.now() - tMatchStart;

    const top12 = results.slice(0, 12).map((r) => r.iconId);
    const hitIndex = results.findIndex((r) => item.sketch.relevantIds.includes(r.iconId));
    const rank = hitIndex >= 0 ? hitIndex + 1 : null;

    rows.push({
      concept: item.sketch.concept,
      rank,
      hit12: rank !== null && rank <= 12,
      matchMs,
      top3: top12.slice(0, 3),
    });
  }

  // 10 warm rounds across 10 sketches (n = 100) for latency percentiles
  for (let round = 0; round < 10; round++) {
    for (const item of sketchVectors) {
      const t0 = performance.now();
      const sig = normalizeRgba(item.pixels, item.width, item.height);
      const tMatchStart = performance.now();
      await matcher.match(sig, { limit: 20 });
      const matchMs = performance.now() - tMatchStart;
      const e2eMs = DEBOUNCE_MS + (performance.now() - t0);
      perSketchMatchOnly.push(matchMs);
      perSketchEndToEnd.push(e2eMs);
    }
  }

  const hits12 = rows.filter((row) => row.hit12).length;
  console.info('=== M2 Prototype Benchmark (Lucide MVP Dataset) ===');
  console.info(
    `Dataset: count=${parsed.manifest.count}, version=${parsed.manifest.version}, datasetVersion=${parsed.manifest.datasetVersion}`,
  );
  console.info(
    `Index size: raw=${(indexBytes.byteLength / (1024 * 1024)).toFixed(2)} MiB, gzip=${(gzipBytes.byteLength / (1024 * 1024)).toFixed(2)} MiB, Float32 buffer=${((parsed.manifest.count * SIGNATURE_LENGTH * 4) / (1024 * 1024)).toFixed(2)} MiB`,
  );
  console.info(
    `Init time: ${initMs.toFixed(1)} ms | RSS delta: ${((memAfter.rss - memBefore.rss) / (1024 * 1024)).toFixed(2)} MiB`,
  );
  console.info(`Hit@12: ${hits12}/${rows.length}`);
  for (const row of rows) {
    console.info(
      `  - ${row.concept.padEnd(12)} rank=${row.rank ?? 'miss'} hit12=${row.hit12} matchMs=${row.matchMs.toFixed(2)} top3=[${row.top3.join(', ')}]`,
    );
  }
  console.info(
    `Warm latency (n=${perSketchEndToEnd.length}, includes ${DEBOUNCE_MS}ms debounce): match-only p50=${percentile(perSketchMatchOnly, 0.5).toFixed(2)}ms p95=${percentile(perSketchMatchOnly, 0.95).toFixed(2)}ms | e2e p50=${percentile(perSketchEndToEnd, 0.5).toFixed(2)}ms p95=${percentile(perSketchEndToEnd, 0.95).toFixed(2)}ms`,
  );

  // Synthetic scalability tests (5,000 and 10,000 candidates)
  for (const targetCount of [5000, 10000]) {
    const synIndex = makeSyntheticIndex(targetCount, 42 + targetCount);
    const synInitStart = performance.now();
    const synMatcher = new ShapeBitmapMatcher(synIndex);
    await synMatcher.init();
    const synInitMs = performance.now() - synInitStart;

    const times: number[] = [];
    const firstEntry = synIndex.entries[0];
    if (!firstEntry) throw new Error('Missing synthetic entry');
    const query = Float32Array.from(firstEntry.vector);
    for (let i = 0; i < 20; i++) {
      const start = performance.now();
      await synMatcher.match(query, { limit: 20 });
      times.push(performance.now() - start);
    }
    console.info(
      `Synthetic ${targetCount}: init=${synInitMs.toFixed(1)}ms | match p50=${percentile(times, 0.5).toFixed(2)}ms p95=${percentile(times, 0.95).toFixed(2)}ms`,
    );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
