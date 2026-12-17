import type { RequestMessage, ResponseMessage } from '../types';

export interface MatchingWorkerPort {
  onmessage: ((event: MessageEvent<ResponseMessage>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  onmessageerror: ((event: MessageEvent) => void) | null;
  postMessage(message: RequestMessage): void;
  terminate(): void;
}

export function createMatchingWorker(): MatchingWorkerPort {
  return new Worker(new URL('../worker/matching.worker.ts', import.meta.url), {
    type: 'module',
  });
}
