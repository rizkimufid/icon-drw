import { SHAPE_VERSION, SIGNATURE_LENGTH } from '../../../core/shape/constants';
import {
  blurSignature,
  extractHog,
  HOG_LENGTH,
  l2Norm,
  relaxAspectSignature,
} from '../../../core/shape/shapeFeatures';
import { vectorNorm } from '../../../core/shape/vectorNorm';
import type { IconIndex, IconMatcher, MatchOptions, MatchResult } from '../types';
import { parseIndex } from './validateDataset';

const ASPECT_RELAX_DAMPING = 0.95;

function cosineAt(
  query: Float32Array,
  queryNorm: number,
  target: Float32Array,
  offset: number,
  targetNorm: number,
): number {
  if (queryNorm === 0 || targetNorm === 0) return 0;
  let dot = 0;
  for (let j = 0; j < query.length; j++) {
    dot += (query[j] ?? 0) * (target[offset + j] ?? 0);
  }
  return Math.min(1, Math.max(0, dot / (queryNorm * targetNorm)));
}

export class ShapeBitmapMatcher implements IconMatcher {
  readonly version = SHAPE_VERSION;
  private readonly ids: string[];
  private readonly blurVectors: Float32Array;
  private readonly blurNorms: Float64Array;
  private readonly hogVectors: Float32Array;
  private readonly hogNorms: Float64Array;

  constructor(index: IconIndex) {
    const validated = parseIndex(index);
    this.ids = validated.entries.map((entry) => entry.iconId);
    this.blurVectors = new Float32Array(validated.count * SIGNATURE_LENGTH);
    this.blurNorms = new Float64Array(validated.count);
    this.hogVectors = new Float32Array(validated.count * HOG_LENGTH);
    this.hogNorms = new Float64Array(validated.count);

    const raw = new Float32Array(SIGNATURE_LENGTH);
    validated.entries.forEach((entry, i) => {
      raw.set(entry.vector);
      const blurred = blurSignature(raw);
      const hog = extractHog(raw);
      this.blurVectors.set(blurred, i * SIGNATURE_LENGTH);
      this.blurNorms[i] = l2Norm(blurred);
      this.hogVectors.set(hog, i * HOG_LENGTH);
      this.hogNorms[i] = l2Norm(hog);
    });
  }

  async init(): Promise<void> {
    // Construction validates and prepares smoothed + HOG buffers; repeated init is safe.
  }

  async match(input: Float32Array, options: MatchOptions = {}): Promise<MatchResult[]> {
    if (!(input instanceof Float32Array)) throw new TypeError('Expected a Float32 signature');
    const norm = vectorNorm(input);
    const limit = options.limit ?? 20;
    if (!Number.isSafeInteger(limit) || limit < 0) {
      throw new RangeError('Limit must be a nonnegative safe integer');
    }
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

    const qBlur = blurSignature(input);
    const qBlurNorm = l2Norm(qBlur);
    const qHog = extractHog(input);
    const qHogNorm = l2Norm(qHog);

    const relaxed = relaxAspectSignature(input);
    const qRelBlur = relaxed ? blurSignature(relaxed) : null;
    const qRelBlurNorm = qRelBlur ? l2Norm(qRelBlur) : 0;
    const qRelHog = relaxed ? extractHog(relaxed) : null;
    const qRelHogNorm = qRelHog ? l2Norm(qRelHog) : 0;

    const results: MatchResult[] = [];
    this.ids.forEach((iconId, i) => {
      if (allowed && !allowed.has(iconId)) return;
      const blurOffset = i * SIGNATURE_LENGTH;
      const hogOffset = i * HOG_LENGTH;
      const targetBlurNorm = this.blurNorms[i] ?? 0;
      const targetHogNorm = this.hogNorms[i] ?? 0;

      const rawScore =
        0.5 * cosineAt(qBlur, qBlurNorm, this.blurVectors, blurOffset, targetBlurNorm) +
        0.5 * cosineAt(qHog, qHogNorm, this.hogVectors, hogOffset, targetHogNorm);

      let score = rawScore;
      if (qRelBlur && qRelHog) {
        const relaxedScore =
          ASPECT_RELAX_DAMPING *
          (0.5 * cosineAt(qRelBlur, qRelBlurNorm, this.blurVectors, blurOffset, targetBlurNorm) +
            0.5 * cosineAt(qRelHog, qRelHogNorm, this.hogVectors, hogOffset, targetHogNorm));
        if (relaxedScore > score) score = relaxedScore;
      }

      results.push({ iconId, score: Math.min(1, Math.max(0, score)) });
    });

    results.sort(
      (a, b) => b.score - a.score || (a.iconId < b.iconId ? -1 : a.iconId > b.iconId ? 1 : 0),
    );
    return results.slice(0, limit);
  }
}
