import { SHAPE_VERSION, SIGNATURE_LENGTH } from '../../../core/shape/constants';
import {
  blurSignature,
  computeDistanceField,
  extractActiveOffsets,
  extractHog,
  HOG_LENGTH,
  l2Norm,
  relaxAspectSignature,
  rotateSignature,
} from '../../../core/shape/shapeFeatures';
import { vectorNorm } from '../../../core/shape/vectorNorm';
import type { IconIndex, IconMatcher, MatchOptions, MatchResult } from '../types';
import { parseIndex } from './validateDataset';

const VARIANT_DAMPING = 0.96;
const STAGE2_POOL = 120;

type QueryVariant = {
  blur: Float32Array;
  blurNorm: number;
  hog: Float32Array;
  hogNorm: number;
  activeOffsets: Uint16Array;
  distField: Float32Array;
  weight: number;
};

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

function buildQueryVariant(
  signature: Float32Array,
  weight: number,
  includeChamfer: boolean,
): QueryVariant {
  const blur = blurSignature(signature);
  const hog = extractHog(signature);
  const activeOffsets = includeChamfer ? extractActiveOffsets(signature) : new Uint16Array(0);
  const distField = includeChamfer
    ? computeDistanceField(signature, activeOffsets)
    : new Float32Array(0);
  return {
    blur,
    blurNorm: l2Norm(blur),
    hog,
    hogNorm: l2Norm(hog),
    activeOffsets,
    distField,
    weight,
  };
}

export class ShapeBitmapMatcher implements IconMatcher {
  readonly version = SHAPE_VERSION;
  private readonly ids: string[];
  private readonly blurVectors: Float32Array;
  private readonly blurNorms: Float64Array;
  private readonly hogVectors: Float32Array;
  private readonly hogNorms: Float64Array;
  private readonly distFields: Float32Array;
  private readonly iconOffsets: Uint16Array[];

  constructor(index: IconIndex) {
    const validated = parseIndex(index);
    this.ids = validated.entries.map((entry) => entry.iconId);
    this.blurVectors = new Float32Array(validated.count * SIGNATURE_LENGTH);
    this.blurNorms = new Float64Array(validated.count);
    this.hogVectors = new Float32Array(validated.count * HOG_LENGTH);
    this.hogNorms = new Float64Array(validated.count);
    this.distFields = new Float32Array(validated.count * SIGNATURE_LENGTH);
    this.iconOffsets = new Array(validated.count);

    const raw = new Float32Array(SIGNATURE_LENGTH);
    validated.entries.forEach((entry, i) => {
      raw.set(entry.vector);
      const blurred = blurSignature(raw);
      const hog = extractHog(raw);
      const offsets = extractActiveOffsets(raw);
      this.blurVectors.set(blurred, i * SIGNATURE_LENGTH);
      this.blurNorms[i] = l2Norm(blurred);
      this.hogVectors.set(hog, i * HOG_LENGTH);
      this.hogNorms[i] = l2Norm(hog);
      this.iconOffsets[i] = offsets;
      this.distFields.set(computeDistanceField(raw, offsets), i * SIGNATURE_LENGTH);
    });
  }

  async init(): Promise<void> {
    // Construction validates and prepares smoothed, HOG, and distance-field buffers.
  }

  private chamferScore(variant: QueryVariant, candidateIndex: number): number {
    const qOffsets = variant.activeOffsets;
    const tOffsets = this.iconOffsets[candidateIndex];
    if (!qOffsets.length || !tOffsets || !tOffsets.length) return 0;

    const fieldOffset = candidateIndex * SIGNATURE_LENGTH;
    let queryToIcon = 0;
    for (let k = 0; k < qOffsets.length; k++) {
      queryToIcon += this.distFields[fieldOffset + (qOffsets[k] ?? 0)] ?? 0;
    }
    queryToIcon /= qOffsets.length;

    let iconToQuery = 0;
    for (let k = 0; k < tOffsets.length; k++) {
      iconToQuery += variant.distField[tOffsets[k] ?? 0] ?? 0;
    }
    iconToQuery /= tOffsets.length;

    return 1 / (1 + 0.5 * (queryToIcon + iconToQuery));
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

    // Stage 1: fast scan with base + optional aspect-relaxed query.
    const baseVariant = buildQueryVariant(input, 1.0, true);
    const relaxedRaw = relaxAspectSignature(input);
    const relaxedVariant = relaxedRaw ? buildQueryVariant(relaxedRaw, VARIANT_DAMPING, true) : null;

    const stage1: { index: number; score: number }[] = [];
    for (let i = 0; i < this.ids.length; i++) {
      const iconId = this.ids[i];
      if (!iconId || (allowed && !allowed.has(iconId))) continue;
      const blurOffset = i * SIGNATURE_LENGTH;
      const hogOffset = i * HOG_LENGTH;
      const targetBlurNorm = this.blurNorms[i] ?? 0;
      const targetHogNorm = this.hogNorms[i] ?? 0;

      let best =
        0.48 *
          cosineAt(
            baseVariant.blur,
            baseVariant.blurNorm,
            this.blurVectors,
            blurOffset,
            targetBlurNorm,
          ) +
        0.52 *
          cosineAt(baseVariant.hog, baseVariant.hogNorm, this.hogVectors, hogOffset, targetHogNorm);

      if (relaxedVariant) {
        const relaxedScore =
          relaxedVariant.weight *
          (0.48 *
            cosineAt(
              relaxedVariant.blur,
              relaxedVariant.blurNorm,
              this.blurVectors,
              blurOffset,
              targetBlurNorm,
            ) +
            0.52 *
              cosineAt(
                relaxedVariant.hog,
                relaxedVariant.hogNorm,
                this.hogVectors,
                hogOffset,
                targetHogNorm,
              ));
        if (relaxedScore > best) best = relaxedScore;
      }

      stage1.push({ index: i, score: best });
    }

    stage1.sort((a, b) => b.score - a.score);
    const poolSize = Math.min(stage1.length, Math.max(STAGE2_POOL, limit));

    // Stage 2: refine top candidates with +/-10deg rotations and Symmetric Chamfer curve distance.
    const stage2Variants: QueryVariant[] = [
      baseVariant,
      buildQueryVariant(rotateSignature(input, -10), VARIANT_DAMPING, true),
      buildQueryVariant(rotateSignature(input, 10), VARIANT_DAMPING, true),
    ];
    if (relaxedVariant) stage2Variants.push(relaxedVariant);

    const results: MatchResult[] = [];
    for (let k = 0; k < poolSize; k++) {
      const entry = stage1[k];
      if (!entry) continue;
      const i = entry.index;
      const iconId = this.ids[i];
      if (!iconId) continue;

      const blurOffset = i * SIGNATURE_LENGTH;
      const hogOffset = i * HOG_LENGTH;
      const targetBlurNorm = this.blurNorms[i] ?? 0;
      const targetHogNorm = this.hogNorms[i] ?? 0;

      let bestScore = 0;
      for (const variant of stage2Variants) {
        const baseSim =
          0.48 *
            cosineAt(variant.blur, variant.blurNorm, this.blurVectors, blurOffset, targetBlurNorm) +
          0.52 * cosineAt(variant.hog, variant.hogNorm, this.hogVectors, hogOffset, targetHogNorm);
        if (baseSim === 0) continue;
        const chamfer = this.chamferScore(variant, i);
        const combined = variant.weight * (0.72 * baseSim + 0.28 * chamfer);
        if (combined > bestScore) bestScore = combined;
      }

      results.push({ iconId, score: Math.min(1, Math.max(0, bestScore)) });
    }

    results.sort(
      (a, b) => b.score - a.score || (a.iconId < b.iconId ? -1 : a.iconId > b.iconId ? 1 : 0),
    );
    return results.slice(0, limit);
  }
}
