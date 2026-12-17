import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Resvg } from '@resvg/resvg-js';

import { RASTER_SIZE, SIGNATURE_LENGTH, SIGNATURE_SIZE } from '../src/lib/core/shape/constants';
import { normalizeRgba } from '../src/lib/core/shape/normalizeRgba';
import { ShapeBitmapMatcher } from '../src/lib/features/matching/lib/shapeBitmapMatcher';
import { parseDataset } from '../src/lib/features/matching/lib/validateDataset';

type ConceptSpec = {
  concept: string;
  relevantIds: string[];
  svg320: string;
};

// 30 concepts for comparative algorithm experimentation (procedural multi-variant stress suite,
// NOT real human drawings required for public release AR-004).
const CONCEPTS: ConceptSpec[] = [
  {
    concept: 'house',
    relevantIds: ['lucide:house'],
    svg320:
      '<path d="M70 150 L160 72 L250 150 M90 138 L90 250 L230 250 L230 138 M140 250 L140 190 L180 190 L180 250"/>',
  },
  {
    concept: 'search',
    relevantIds: ['lucide:search'],
    svg320: '<circle cx="142" cy="142" r="64"/><path d="M188 188 L248 248"/>',
  },
  {
    concept: 'user',
    relevantIds: ['lucide:user', 'lucide:user-round'],
    svg320: '<circle cx="160" cy="108" r="38"/><path d="M88 246 C92 194 228 194 232 246"/>',
  },
  {
    concept: 'settings',
    relevantIds: ['lucide:settings', 'lucide:cog'],
    svg320:
      '<circle cx="160" cy="160" r="34"/><circle cx="160" cy="160" r="76"/><path d="M160 66 L160 86 M160 234 L160 254 M66 160 L86 160 M234 160 L254 160 M94 94 L108 108 M212 212 L226 226 M226 94 L212 108 M108 212 L94 226"/>',
  },
  {
    concept: 'arrow-right',
    relevantIds: ['lucide:arrow-right'],
    svg320: '<path d="M76 160 L244 160 M184 102 L244 160 L184 218"/>',
  },
  {
    concept: 'heart',
    relevantIds: ['lucide:heart'],
    svg320:
      '<path d="M160 246 C115 208 68 170 68 124 C68 92 94 74 122 74 C142 74 154 88 160 100 C166 88 178 74 198 74 C226 74 252 92 252 124 C252 170 205 208 160 246 Z"/>',
  },
  {
    concept: 'plus',
    relevantIds: ['lucide:plus'],
    svg320: '<path d="M160 80 L160 240 M80 160 L240 160"/>',
  },
  {
    concept: 'close',
    relevantIds: ['lucide:x'],
    svg320: '<path d="M88 88 L232 232 M232 88 L88 232"/>',
  },
  {
    concept: 'menu',
    relevantIds: ['lucide:menu'],
    svg320: '<path d="M76 106 L244 106 M76 160 L244 160 M76 214 L244 214"/>',
  },
  {
    concept: 'folder',
    relevantIds: ['lucide:folder'],
    svg320: '<path d="M68 96 L132 96 L152 122 L252 122 L252 230 L68 230 Z"/>',
  },
  {
    concept: 'check',
    relevantIds: ['lucide:check'],
    svg320: '<path d="M76 168 L132 224 L246 102"/>',
  },
  {
    concept: 'trash',
    relevantIds: ['lucide:trash'],
    svg320:
      '<path d="M78 106 L242 106 M128 106 L128 80 L192 80 L192 106 M98 106 L108 242 L212 242 L222 106"/>',
  },
  {
    concept: 'mail',
    relevantIds: ['lucide:mail'],
    svg320:
      '<rect x="64" y="96" width="192" height="128" rx="12"/><path d="M68 104 L160 172 L252 104"/>',
  },
  {
    concept: 'bell',
    relevantIds: ['lucide:bell'],
    svg320:
      '<path d="M104 206 L104 146 C104 112 128 88 160 88 C192 88 216 112 216 146 L216 206 M82 206 L238 206 M142 232 C148 244 172 244 178 232"/>',
  },
  {
    concept: 'lock',
    relevantIds: ['lucide:lock'],
    svg320:
      '<rect x="82" y="148" width="156" height="104" rx="14"/><path d="M112 148 L112 114 C112 86 132 68 160 68 C188 68 208 86 208 114 L208 148"/>',
  },
  {
    concept: 'star',
    relevantIds: ['lucide:star'],
    svg320:
      '<polygon points="160,62 188,124 256,132 206,178 220,246 160,212 100,246 114,178 64,132 132,124"/>',
  },
  {
    concept: 'camera',
    relevantIds: ['lucide:camera'],
    svg320:
      '<path d="M68 116 L112 116 L128 88 L192 88 L208 116 L252 116 L252 232 L68 232 Z"/><circle cx="160" cy="172" r="34"/>',
  },
  {
    concept: 'clock',
    relevantIds: ['lucide:clock'],
    svg320: '<circle cx="160" cy="160" r="88"/><path d="M160 108 L160 160 L198 182"/>',
  },
  {
    concept: 'calendar',
    relevantIds: ['lucide:calendar'],
    svg320:
      '<rect x="74" y="92" width="172" height="156" rx="14"/><path d="M74 138 L246 138 M120 70 L120 104 M200 70 L200 104"/>',
  },
  {
    concept: 'download',
    relevantIds: ['lucide:download'],
    svg320: '<path d="M160 72 L160 198 M112 152 L160 198 L208 152 M72 236 L248 236"/>',
  },
  {
    concept: 'upload',
    relevantIds: ['lucide:upload'],
    svg320: '<path d="M160 198 L160 72 M112 118 L160 72 L208 118 M72 236 L248 236"/>',
  },
  {
    concept: 'eye',
    relevantIds: ['lucide:eye'],
    svg320:
      '<path d="M56 160 C88 104 128 92 160 92 C192 92 232 104 264 160 C232 216 192 228 160 228 C128 228 88 216 56 160 Z"/><circle cx="160" cy="160" r="28"/>',
  },
  {
    concept: 'cloud',
    relevantIds: ['lucide:cloud'],
    svg320:
      '<path d="M104 220 L218 220 C244 220 260 200 260 176 C260 152 242 134 218 134 C212 98 182 76 146 76 C108 76 80 106 82 142 C60 148 48 168 48 188 C48 208 66 220 104 220 Z"/>',
  },
  {
    concept: 'sun',
    relevantIds: ['lucide:sun'],
    svg320:
      '<circle cx="160" cy="160" r="40"/><path d="M160 66 L160 92 M160 228 L160 254 M66 160 L92 160 M228 160 L254 160 M94 94 L112 112 M208 208 L226 226 M226 94 L208 112 M112 208 L94 226"/>',
  },
  {
    concept: 'moon',
    relevantIds: ['lucide:moon'],
    svg320:
      '<path d="M214 196 C168 208 122 178 116 130 C112 98 128 72 152 58 C102 62 66 108 72 162 C78 216 128 254 182 244 C198 240 208 222 214 196 Z"/>',
  },
  {
    concept: 'bookmark',
    relevantIds: ['lucide:bookmark'],
    svg320: '<path d="M100 68 L220 68 L220 250 L160 206 L100 250 Z"/>',
  },
  {
    concept: 'filter',
    relevantIds: ['lucide:funnel'],
    svg320: '<polygon points="68,84 252,84 182,166 182,238 138,220 138,166"/>',
  },
  {
    concept: 'globe',
    relevantIds: ['lucide:globe'],
    svg320:
      '<circle cx="160" cy="160" r="88"/><ellipse cx="160" cy="160" rx="40" ry="88"/><path d="M72 160 L248 160"/>',
  },
  {
    concept: 'scissors',
    relevantIds: ['lucide:scissors'],
    svg320:
      '<circle cx="106" cy="108" r="24"/><circle cx="106" cy="212" r="24"/><path d="M126 124 L244 214 M126 196 L244 106"/>',
  },
  {
    concept: 'zap',
    relevantIds: ['lucide:zap'],
    svg320: '<polygon points="174,64 82,172 154,172 142,256 238,144 166,144"/>',
  },
];

function softenSignature(
  sig: Float32Array,
  centerWeight = 0.6,
  neighborWeight = 0.4,
): Float32Array {
  const out = new Float32Array(SIGNATURE_LENGTH);
  for (let y = 0; y < SIGNATURE_SIZE; y++) {
    for (let x = 0; x < SIGNATURE_SIZE; x++) {
      const center = sig[y * SIGNATURE_SIZE + x] ?? 0;
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < SIGNATURE_SIZE && ny >= 0 && ny < SIGNATURE_SIZE) {
            sum += sig[ny * SIGNATURE_SIZE + nx] ?? 0;
            count++;
          }
        }
      }
      const neighborAvg = count > 0 ? sum / count : 0;
      out[y * SIGNATURE_SIZE + x] = Math.min(
        1,
        center * centerWeight + neighborAvg * neighborWeight,
      );
    }
  }
  return out;
}

function iouScore(a: Float32Array, b: Float32Array): number {
  let inter = 0;
  let union = 0;
  for (let i = 0; i < SIGNATURE_LENGTH; i++) {
    const ba = (a[i] ?? 0) >= 0.5 ? 1 : 0;
    const bb = (b[i] ?? 0) >= 0.5 ? 1 : 0;
    if (ba && bb) inter++;
    if (ba || bb) union++;
  }
  return union === 0 ? 0 : inter / union;
}

function activeCoords(sig: Float32Array): [number, number][] {
  const pts: [number, number][] = [];
  for (let y = 0; y < SIGNATURE_SIZE; y++) {
    for (let x = 0; x < SIGNATURE_SIZE; x++) {
      if ((sig[y * SIGNATURE_SIZE + x] ?? 0) >= 0.5) pts.push([x, y]);
    }
  }
  return pts;
}

function symmetricChamferScore(
  aPts: readonly [number, number][],
  bPts: readonly [number, number][],
): number {
  if (aPts.length === 0 || bPts.length === 0) return 0;
  const meanNearest = (
    src: readonly [number, number][],
    dst: readonly [number, number][],
  ): number => {
    let total = 0;
    for (const [sx, sy] of src) {
      let best = Infinity;
      for (const [dx, dy] of dst) {
        const d = (sx - dx) * (sx - dx) + (sy - dy) * (sy - dy);
        if (d < best) best = d;
      }
      total += Math.sqrt(best);
    }
    return total / src.length;
  };
  const d = (meanNearest(aPts, bPts) + meanNearest(bPts, aPts)) / 2;
  return 1 / (1 + d);
}

function hogVector(sig: Float32Array): Float32Array {
  // 6x6 cells (4 cells x 4 cells per 24x24 signature? Wait: 24/6 = 4x4 cells, 2x2 blocks -> 3x3 blocks * 4 * 9 = 324 dims)
  const cellSize = 6;
  const grid = SIGNATURE_SIZE / cellSize; // 4
  const bins = 9;
  const cells = new Float64Array(grid * grid * bins);
  for (let y = 0; y < SIGNATURE_SIZE; y++) {
    for (let x = 0; x < SIGNATURE_SIZE; x++) {
      const left = x > 0 ? (sig[y * SIGNATURE_SIZE + (x - 1)] ?? 0) : 0;
      const right = x + 1 < SIGNATURE_SIZE ? (sig[y * SIGNATURE_SIZE + (x + 1)] ?? 0) : 0;
      const up = y > 0 ? (sig[(y - 1) * SIGNATURE_SIZE + x] ?? 0) : 0;
      const down = y + 1 < SIGNATURE_SIZE ? (sig[(y + 1) * SIGNATURE_SIZE + x] ?? 0) : 0;
      const gx = right - left;
      const gy = down - up;
      const mag = Math.hypot(gx, gy);
      if (mag === 0) continue;
      let angle = (Math.atan2(gy, gx) * 180) / Math.PI;
      if (angle < 0) angle += 180;
      const bin = Math.min(bins - 1, Math.floor((angle / 180) * bins));
      const cy = Math.floor(y / cellSize);
      const cx = Math.floor(x / cellSize);
      const idx = (cy * grid + cx) * bins + bin;
      cells[idx] = (cells[idx] ?? 0) + mag;
    }
  }
  const blockGrid = grid - 1; // 3
  const out = new Float32Array(blockGrid * blockGrid * 4 * bins);
  let outPos = 0;
  for (let by = 0; by < blockGrid; by++) {
    for (let bx = 0; bx < blockGrid; bx++) {
      const block = new Float64Array(4 * bins);
      let k = 0;
      let normSq = 0;
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const base = ((by + dy) * grid + (bx + dx)) * bins;
          for (let b = 0; b < bins; b++) {
            const v = cells[base + b] ?? 0;
            block[k++] = v;
            normSq += v * v;
          }
        }
      }
      const norm = Math.sqrt(normSq);
      for (let i = 0; i < block.length; i++) {
        out[outPos++] = norm === 0 ? 0 : (block[i] ?? 0) / norm;
      }
    }
  }
  return out;
}

function cosineArray(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    dot += va * vb;
    na += va * va;
    nb += vb * vb;
  }
  return na === 0 || nb === 0 ? 0 : dot / (Math.sqrt(na) * Math.sqrt(nb));
}

function renderVariant(
  body: string,
  strokeWidth320: number,
  tx: number,
  ty: number,
  scale: number,
): Float32Array {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320" fill="none" stroke="black" stroke-width="${strokeWidth320}" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(${tx} ${ty}) translate(160 160) scale(${scale}) translate(-160 -160)">${body}</g></svg>`;
  const rendered = new Resvg(svg, {
    fitTo: { mode: 'width', value: RASTER_SIZE },
    font: { loadSystemFonts: false },
  }).render();
  return normalizeRgba(rendered.pixels, rendered.width, rendered.height);
}

async function main(): Promise<void> {
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const dataDir = resolve(repoRoot, 'src/lib/data');
  const [metaBytes, indexBytes, manifestBytes] = await Promise.all([
    readFile(resolve(dataDir, 'icons.meta.json')),
    readFile(resolve(dataDir, 'icons.index.v2.json')),
    readFile(resolve(dataDir, 'manifest.json')),
  ]);
  const parsed = parseDataset(
    JSON.parse(metaBytes.toString('utf8')),
    JSON.parse(indexBytes.toString('utf8')),
    JSON.parse(manifestBytes.toString('utf8')),
  );

  const indexIds = new Set(parsed.index.entries.map((e) => e.iconId));
  for (const c of CONCEPTS) {
    for (const id of c.relevantIds) {
      if (!indexIds.has(id)) throw new Error(`Missing relevant ID ${id} for ${c.concept}`);
    }
  }

  const baselineMatcher = new ShapeBitmapMatcher(parsed.index);
  await baselineMatcher.init();

  const rawEntries = parsed.index.entries.map((e) => ({
    iconId: e.iconId,
    vec: Float32Array.from(e.vector),
  }));
  const softEntries = rawEntries.map((e) => ({
    iconId: e.iconId,
    vec: softenSignature(e.vec, 0.6, 0.4),
  }));
  const softIndex = {
    ...parsed.index,
    entries: softEntries.map((e) => ({ iconId: e.iconId, vector: Array.from(e.vec) })),
  };
  const softMatcher = new ShapeBitmapMatcher(softIndex);
  await softMatcher.init();

  const hogEntries = rawEntries.map((e) => ({ iconId: e.iconId, hog: hogVector(e.vec) }));
  const ptEntries = rawEntries.map((e) => ({ iconId: e.iconId, pts: activeCoords(e.vec) }));

  // 10 variants per concept (varying brush stroke width 3..26 on 320px, scale, offset) => 300 test sketches
  const variants = [
    { w: 6, tx: 0, ty: 0, s: 1.0 },
    { w: 12, tx: 0, ty: 0, s: 1.0 },
    { w: 20, tx: 0, ty: 0, s: 1.0 },
    { w: 26, tx: 0, ty: 0, s: 1.0 },
    { w: 16, tx: 10, ty: -8, s: 0.9 },
    { w: 18, tx: -12, ty: 10, s: 1.1 },
    { w: 8, tx: 6, ty: 6, s: 0.95 },
    { w: 22, tx: -8, ty: -6, s: 1.05 },
    { w: 10, tx: 0, ty: 12, s: 0.85 },
    { w: 24, tx: 8, ty: 0, s: 1.12 },
  ];

  const methods = ['baseline-v1', 'soft-cosine', 'iou', 'chamfer', 'hog'] as const;
  type Stats = { h1: number; h5: number; h12: number; h20: number; times: number[] };
  const stats: Record<(typeof methods)[number], Stats> = {
    'baseline-v1': { h1: 0, h5: 0, h12: 0, h20: 0, times: [] },
    'soft-cosine': { h1: 0, h5: 0, h12: 0, h20: 0, times: [] },
    iou: { h1: 0, h5: 0, h12: 0, h20: 0, times: [] },
    chamfer: { h1: 0, h5: 0, h12: 0, h20: 0, times: [] },
    hog: { h1: 0, h5: 0, h12: 0, h20: 0, times: [] },
  };

  let total = 0;
  for (const concept of CONCEPTS) {
    for (const v of variants) {
      total++;
      const q = renderVariant(concept.svg320, v.w, v.tx, v.ty, v.s);

      // 1. baseline-v1
      let t0 = performance.now();
      const baseRes = await baselineMatcher.match(q, { limit: 20 });
      stats['baseline-v1'].times.push(performance.now() - t0);
      const baseIdx = baseRes.findIndex((r) => concept.relevantIds.includes(r.iconId));
      if (baseIdx === 0) stats['baseline-v1'].h1++;
      if (baseIdx >= 0 && baseIdx < 5) stats['baseline-v1'].h5++;
      if (baseIdx >= 0 && baseIdx < 12) stats['baseline-v1'].h12++;
      if (baseIdx >= 0 && baseIdx < 20) stats['baseline-v1'].h20++;

      // 2. soft-cosine
      t0 = performance.now();
      const qSoft = softenSignature(q, 0.6, 0.4);
      const softRes = await softMatcher.match(qSoft, { limit: 20 });
      stats['soft-cosine'].times.push(performance.now() - t0);
      const softIdx = softRes.findIndex((r) => concept.relevantIds.includes(r.iconId));
      if (softIdx === 0) stats['soft-cosine'].h1++;
      if (softIdx >= 0 && softIdx < 5) stats['soft-cosine'].h5++;
      if (softIdx >= 0 && softIdx < 12) stats['soft-cosine'].h12++;
      if (softIdx >= 0 && softIdx < 20) stats['soft-cosine'].h20++;

      // 3. iou
      t0 = performance.now();
      const iouRes = rawEntries
        .map((e) => ({ iconId: e.iconId, score: iouScore(q, e.vec) }))
        .sort((a, b) => b.score - a.score || (a.iconId < b.iconId ? -1 : 1))
        .slice(0, 20);
      stats.iou.times.push(performance.now() - t0);
      const iouIdx = iouRes.findIndex((r) => concept.relevantIds.includes(r.iconId));
      if (iouIdx === 0) stats.iou.h1++;
      if (iouIdx >= 0 && iouIdx < 5) stats.iou.h5++;
      if (iouIdx >= 0 && iouIdx < 12) stats.iou.h12++;
      if (iouIdx >= 0 && iouIdx < 20) stats.iou.h20++;

      // 4. chamfer (run on first 60 sketches due to O(N*P^2) cost)
      if (total <= 60) {
        t0 = performance.now();
        const qPts = activeCoords(q);
        const chamRes = ptEntries
          .map((e) => ({ iconId: e.iconId, score: symmetricChamferScore(qPts, e.pts) }))
          .sort((a, b) => b.score - a.score || (a.iconId < b.iconId ? -1 : 1))
          .slice(0, 20);
        stats.chamfer.times.push(performance.now() - t0);
        const chamIdx = chamRes.findIndex((r) => concept.relevantIds.includes(r.iconId));
        if (chamIdx === 0) stats.chamfer.h1++;
        if (chamIdx >= 0 && chamIdx < 5) stats.chamfer.h5++;
        if (chamIdx >= 0 && chamIdx < 12) stats.chamfer.h12++;
        if (chamIdx >= 0 && chamIdx < 20) stats.chamfer.h20++;
      }

      // 5. hog
      t0 = performance.now();
      const qHog = hogVector(q);
      const hogRes = hogEntries
        .map((e) => ({ iconId: e.iconId, score: cosineArray(qHog, e.hog) }))
        .sort((a, b) => b.score - a.score || (a.iconId < b.iconId ? -1 : 1))
        .slice(0, 20);
      stats.hog.times.push(performance.now() - t0);
      const hogIdx = hogRes.findIndex((r) => concept.relevantIds.includes(r.iconId));
      if (hogIdx === 0) stats.hog.h1++;
      if (hogIdx >= 0 && hogIdx < 5) stats.hog.h5++;
      if (hogIdx >= 0 && hogIdx < 12) stats.hog.h12++;
      if (hogIdx >= 0 && hogIdx < 20) stats.hog.h20++;
    }
  }

  const pct = (n: number, d: number): string => `${((n / d) * 100).toFixed(1)}% (${n}/${d})`;
  const p50 = (arr: number[]): string => {
    const s = [...arr].sort((a, b) => a - b);
    return `${(s[Math.ceil(0.5 * s.length) - 1] ?? 0).toFixed(2)}ms`;
  };
  console.info(
    `=== Matching Experiments (synthetic 30 concepts x 10 variants = ${total} sketches) ===`,
  );
  for (const m of methods) {
    const d = m === 'chamfer' ? 60 : total;
    const s = stats[m];
    console.info(
      `${m.padEnd(12)} Hit@1=${pct(s.h1, d)} | Hit@5=${pct(s.h5, d)} | Hit@12=${pct(s.h12, d)} | Hit@20=${pct(s.h20, d)} | match p50=${p50(s.times)}`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
