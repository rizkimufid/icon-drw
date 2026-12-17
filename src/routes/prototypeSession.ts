import { SHAPE_VERSION } from '$lib/core/shape/constants';
import type { Dataset } from '$lib/features/icons';
import type { MatchResult, RequestMessage, ResponseMessage } from '$lib/features/matching';
import { sameDataset } from '$lib/features/matching/worker/handler';

export interface PrototypeWorker {
  onmessage: ((event: MessageEvent<ResponseMessage>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  onmessageerror: ((event: MessageEvent) => void) | null;
  postMessage(message: RequestMessage): void;
  terminate(): void;
}

type Input = { requestId: number; signature: Float32Array; ids: string[] };
export function createPrototypeSession(
  worker: PrototypeWorker,
  dataset: Dataset,
  callbacks: {
    ready: () => void;
    results: (results: MatchResult[]) => void;
    error: () => void;
  },
): { update: (signature: Float32Array | null, ids: string[]) => void; dispose: () => void } {
  let revision = 0;
  let ready = false;
  let disposed = false;
  let active: number | null = null;
  let waiting: Input | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const dispose = (): void => {
    disposed = true;
    clearTimeout(timer);
    waiting = null;
    worker.onmessage = null;
    worker.onerror = null;
    worker.onmessageerror = null;
    worker.terminate();
  };
  const fail = (): void => {
    if (!disposed) {
      dispose();
      callbacks.error();
    }
  };
  const pump = (): void => {
    if (disposed || !ready || active !== null || !waiting || timer !== undefined) return;
    const input = waiting;
    waiting = null;
    active = input.requestId;
    try {
      worker.postMessage({
        type: 'match',
        requestId: input.requestId,
        signature: input.signature,
        options: { limit: 20, allowedIconIds: input.ids },
      });
    } catch {
      fail();
    }
  };
  worker.onerror = fail;
  worker.onmessageerror = fail;
  worker.onmessage = ({ data }) => {
    if (disposed) return;
    if (data.type === 'ready') {
      if (!sameDataset(data.dataset, dataset) || data.version !== SHAPE_VERSION) {
        fail();
        return;
      }
      ready = true;
      callbacks.ready();
      pump();
    } else if (data.type === 'error' && data.requestId === null) {
      fail();
    } else if (data.requestId === active) {
      active = null;
      if (data.requestId === revision) {
        if (data.type === 'error') {
          fail();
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
    fail();
  }
  return {
    update(signature, ids) {
      if (disposed) return;
      revision++;
      clearTimeout(timer);
      timer = undefined;
      waiting = signature ? { requestId: revision, signature, ids } : null;
      if (waiting)
        timer = setTimeout(() => {
          timer = undefined;
          pump();
        }, 150);
    },
    dispose,
  };
}
