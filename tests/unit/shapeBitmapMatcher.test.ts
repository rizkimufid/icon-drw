import { describe, expect, it } from 'vitest';

import {
  SHAPE_ALGORITHM,
  SHAPE_VERSION,
  SIGNATURE_LENGTH,
  SIGNATURE_SIZE,
} from '../../src/lib/core/shape/constants';
import { ShapeBitmapMatcher } from '../../src/lib/features/matching/lib/shapeBitmapMatcher';
import type { IconIndex } from '../../src/lib/features/matching/types';

function makeVector(activeIndices: number[], value = 1): number[] {
  const vector = new Array<number>(SIGNATURE_LENGTH).fill(0);
  for (const idx of activeIndices) vector[idx] = value;
  return vector;
}

function makeIndex(entries: { iconId: string; vector: number[] }[]): IconIndex {
  return {
    schemaVersion: 1,
    datasetVersion: 'a'.repeat(64),
    count: entries.length,
    version: SHAPE_VERSION,
    algo: SHAPE_ALGORITHM,
    size: SIGNATURE_SIZE,
    entries,
  };
}

describe('ShapeBitmapMatcher', () => {
  it('ranks identical signatures near 1 and disjoint shapes as 0', async () => {
    const matcher = new ShapeBitmapMatcher(
      makeIndex([
        { iconId: 'lucide:disjoint', vector: makeVector([10, 11]) },
        { iconId: 'lucide:match', vector: makeVector([0, 1, 2]) },
        { iconId: 'lucide:partial', vector: makeVector([0, 10]) },
      ]),
    );
    await matcher.init();

    const query = Float32Array.from(makeVector([0, 1, 2]));
    const results = await matcher.match(query);
    expect(results.map((item) => item.iconId)).toEqual([
      'lucide:match',
      'lucide:partial',
      'lucide:disjoint',
    ]);
    expect(results[0]?.score).toBeCloseTo(1, 6);
    expect(results[2]?.score).toBe(0);
  });

  it('breaks score ties deterministically by UTF-16 iconId order', async () => {
    const vector = makeVector([4, 5, 6]);
    const matcher = new ShapeBitmapMatcher(
      makeIndex([
        { iconId: 'lucide:b-icon', vector },
        { iconId: 'lucide:2-icon', vector },
        { iconId: 'lucide:a-icon', vector },
      ]),
    );
    const results = await matcher.match(Float32Array.from(vector));
    expect(results.map((item) => item.iconId)).toEqual([
      'lucide:2-icon',
      'lucide:a-icon',
      'lucide:b-icon',
    ]);
  });

  it('filters allowedIconIds before applying limit and handles empty/zero inputs', async () => {
    const matcher = new ShapeBitmapMatcher(
      makeIndex([
        { iconId: 'lucide:first', vector: makeVector([0, 1]) },
        { iconId: 'lucide:second', vector: makeVector([0]) },
        { iconId: 'lucide:third', vector: makeVector([1, 2]) },
      ]),
    );
    const query = Float32Array.from(makeVector([0, 1]));

    expect((await matcher.match(query, { limit: 1 })).map((r) => r.iconId)).toEqual([
      'lucide:first',
    ]);
    expect(
      (
        await matcher.match(query, { allowedIconIds: ['lucide:third', 'lucide:second'], limit: 1 })
      ).map((r) => r.iconId),
    ).toEqual(['lucide:second']);
    expect(await matcher.match(query, { allowedIconIds: [] })).toEqual([]);
    expect(await matcher.match(new Float32Array(SIGNATURE_LENGTH))).toEqual([]);
  });

  it('rejects non-Float32Array or invalid length signatures', async () => {
    const matcher = new ShapeBitmapMatcher(
      makeIndex([{ iconId: 'lucide:one', vector: makeVector([0]) }]),
    );
    await expect(matcher.match(new Float32Array(10))).rejects.toThrow(/576/);
    // @ts-expect-error testing runtime guard
    await expect(matcher.match([1, 2, 3])).rejects.toThrow(/Float32/);
  });
});
