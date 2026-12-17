import { SHAPE_VERSION } from '$lib/core/shape/constants';
import type { Dataset } from '$lib/features/icons';
import type { MatchResult } from '../types';
import { sameDataset } from '../worker/handler';
import type { MatchingWorkerPort } from './createMatchingWorker';

type PendingInput = {
  requestId: number;
  signature: Float32Array;
  allowedIconIds: string[];
};

export type MatchingSessionCallbacks = {
  ready: () => void;
  matching: () => void;
  results: (results: MatchResult[]) => void;
  error: (code: 'INIT' | 'INDEX' | 'MATCH') => void;
};

export type MatchingSession = {
  update: (signature: Float32Array | null, allowedIconIds: string[]) => void;
  dispose: () => void;
};

const DEFAULT_DEBOUNCE_MS = 150;
const DEFAULT_LIMIT = 20;

export function createMatchingSession(
  worker: MatchingWorkerPort,
  dataset: Dataset,
  callbacks: MatchingSessionCallbacks,
  debounceMs = DEFAULT_DEBOUNCE_MS,
): MatchingSession {
  let revision = 0;
  let isReady = false;
  let isDisposed = false;
  let activeRequestId: number | null = null;
  let waiting: PendingInput | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const dispose = (): void => {
    isDisposed = true;
    clearTimeout(timer);
    timer = undefined;
    waiting = null;
    activeRequestId = null;
    worker.onmessage = null;
    worker.onerror = null;
    worker.onmessageerror = null;
    worker.terminate();
  };

  const fail = (code: 'INIT' | 'INDEX' | 'MATCH'): void => {
    if (isDisposed) return;
    dispose();
    callbacks.error(code);
  };

  const pump = (): void => {
    if (isDisposed || !isReady || activeRequestId !== null || !waiting || timer !== undefined) {
      return;
    }
    const next = waiting;
    waiting = null;
    activeRequestId = next.requestId;
    callbacks.matching();
    try {
      worker.postMessage({
        type: 'match',
        requestId: next.requestId,
        signature: next.signature,
        options: { limit: DEFAULT_LIMIT, allowedIconIds: next.allowedIconIds },
      });
    } catch {
      fail('MATCH');
    }
  };

  worker.onerror = () => fail('INIT');
  worker.onmessageerror = () => fail('MATCH');
  worker.onmessage = ({ data }) => {
    if (isDisposed) return;
    if (data.type === 'ready') {
      if (!sameDataset(data.dataset, dataset) || data.version !== SHAPE_VERSION) {
        fail('INDEX');
        return;
      }
      isReady = true;
      callbacks.ready();
      pump();
      return;
    }

    if (data.type === 'error' && data.requestId === null) {
      fail(data.code);
      return;
    }

    if (data.requestId === activeRequestId) {
      activeRequestId = null;
      if (data.requestId === revision) {
        if (data.type === 'error') {
          fail(data.code);
          return;
        }
        callbacks.results(data.results);
      }
      pump();
    }
  };

  try {
    worker.postMessage({ type: 'init', dataset, version: SHAPE_VERSION });
  } catch {
    fail('INIT');
  }

  return {
    update(signature, allowedIconIds) {
      if (isDisposed) return;
      revision++;
      clearTimeout(timer);
      timer = undefined;
      waiting = signature ? { requestId: revision, signature, allowedIconIds } : null;
      if (waiting) {
        timer = setTimeout(() => {
          timer = undefined;
          pump();
        }, debounceMs);
      }
    },
    dispose,
  };
}
