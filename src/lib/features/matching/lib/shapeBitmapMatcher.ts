import { SHAPE_VERSION, SIGNATURE_LENGTH } from '../../../core/shape/constants';
import { vectorNorm } from '../../../core/shape/vectorNorm';
import type { IconIndex, IconMatcher, MatchOptions, MatchResult } from '../types';
import { parseIndex } from './validateDataset';

export class ShapeBitmapMatcher implements IconMatcher {
  readonly version = SHAPE_VERSION;
  private readonly ids: string[];
  private readonly vectors: Float32Array;
  private readonly norms: Float64Array;

  constructor(index: IconIndex) {
    const validated = parseIndex(index);
    this.ids = validated.entries.map((entry) => entry.iconId);
    this.vectors = new Float32Array(validated.count * SIGNATURE_LENGTH);
    this.norms = new Float64Array(validated.count);
    validated.entries.forEach((entry, i) => {
      const offset = i * SIGNATURE_LENGTH;
      this.vectors.set(entry.vector, offset);
      this.norms[i] = vectorNorm(this.vectors.subarray(offset, offset + SIGNATURE_LENGTH));
    });
  }

  async init(): Promise<void> {
    // Construction validates and snapshots the index; repeated initialization is safe.
  }

  async match(input: Float32Array, options: MatchOptions = {}): Promise<MatchResult[]> {
    if (!(input instanceof Float32Array)) throw new TypeError('Expected a Float32 signature');
    const norm = vectorNorm(input);
    const limit = options.limit ?? 20;
    if (!Number.isSafeInteger(limit) || limit < 0)
      throw new RangeError('Limit must be a nonnegative safe integer');
    if (
      options.allowedIconIds !== undefined &&
      (!Array.isArray(options.allowedIconIds) ||
        !options.allowedIconIds.every((id) => typeof id === 'string'))
    ) {
      throw new TypeError('allowedIconIds must be an array of strings');
    }
    const allowed =
      options.allowedIconIds === undefined ? undefined : new Set(options.allowedIconIds);
    if (norm === 0 || limit === 0 || allowed?.size === 0) return [];
    const results: MatchResult[] = [];
    this.ids.forEach((iconId, i) => {
      if (allowed && !allowed.has(iconId)) return;
      let dot = 0;
      const offset = i * SIGNATURE_LENGTH;
      for (let j = 0; j < SIGNATURE_LENGTH; j++) {
        dot += (input[j] ?? 0) * (this.vectors[offset + j] ?? 0);
      }
      const score = Math.min(1, Math.max(0, dot / (norm * (this.norms[i] ?? 1))));
      results.push({ iconId, score });
    });
    results.sort(
      (a, b) => b.score - a.score || (a.iconId < b.iconId ? -1 : a.iconId > b.iconId ? 1 : 0),
    );
    return results.slice(0, limit);
  }
}
