export { createMatchingWorker, type MatchingWorkerPort } from './lib/createMatchingWorker';
export {
  createMatchingSession,
  type MatchingSession,
  type MatchingSessionCallbacks,
} from './lib/matchingSession';
export { ShapeBitmapMatcher } from './lib/shapeBitmapMatcher';
export { parseDataset, parseIndex, parseMetadata, parseManifest } from './lib/validateDataset';
export { sameDataset } from './worker/handler';

export type {
  IconIndex,
  IconMatcher,
  Manifest,
  MatchOptions,
  MatchResult,
  NormalizedSignature,
  RequestMessage,
  ResponseMessage,
} from './types';
