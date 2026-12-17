import type { SHAPE_ALGORITHM, SHAPE_VERSION, SIGNATURE_SIZE } from '$lib/core/shape/constants';
import type { Dataset } from '$lib/features/icons';

/** JSON boundary format; validate before converting vectors to Float32Array. */
export type IconIndex = Dataset & {
  version: typeof SHAPE_VERSION;
  algo: typeof SHAPE_ALGORITHM;
  size: typeof SIGNATURE_SIZE;
  entries: { iconId: string; vector: number[] }[];
};

export type Manifest = Dataset & {
  version: IconIndex['version'];
  algo: IconIndex['algo'];
  size: IconIndex['size'];
  encoding: 'json-float32';
  sourceVersions: Record<string, string>;
  sha256: { metadata: string; index: string };
};

/** Row-major ink coverage: 576 finite values in [0, 1], validated at boundaries. */
export type NormalizedSignature = Float32Array;

export type MatchResult = { iconId: string; score: number };

export type MatchOptions = {
  limit?: number;
  /** Omitted means all candidates; an empty array means none. */
  allowedIconIds?: string[];
};

export interface IconMatcher {
  readonly version: string;
  init(): Promise<void>;
  match(input: NormalizedSignature, options?: MatchOptions): Promise<MatchResult[]>;
}

export type RequestMessage =
  | { type: 'init'; dataset: Dataset; version: string }
  | {
      type: 'match';
      requestId: number;
      signature: NormalizedSignature;
      options: MatchOptions;
    };

export type ResponseMessage =
  | { type: 'ready'; dataset: Dataset; version: string }
  | { type: 'result'; requestId: number; results: MatchResult[] }
  | { type: 'error'; requestId: number | null; code: 'INIT' | 'INDEX' | 'MATCH' };
