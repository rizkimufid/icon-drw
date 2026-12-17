import type { Dataset } from '$lib/features/icons';
import type { IconIndex, IconMatcher, RequestMessage, ResponseMessage } from '../types';

export type WorkerDependencies = {
  load: () => Promise<{ dataset: Dataset; index: IconIndex }>;
  createMatcher: (index: IconIndex) => IconMatcher;
  post: (message: ResponseMessage) => void;
};

export function sameDataset(a: Dataset, b: Dataset): boolean {
  return (
    a.schemaVersion === b.schemaVersion &&
    a.datasetVersion === b.datasetVersion &&
    a.count === b.count
  );
}

export function createWorkerHandler(
  deps: WorkerDependencies,
): (message: RequestMessage) => Promise<void> {
  let matcher: IconMatcher | undefined;
  let generation = 0;
  return async (message) => {
    if (message.type === 'init') {
      const current = ++generation;
      matcher = undefined;
      try {
        const { dataset, index } = await deps.load();
        if (current !== generation) return;
        if (!sameDataset(dataset, message.dataset) || index.version !== message.version) {
          deps.post({ type: 'error', requestId: null, code: 'INDEX' });
          return;
        }
        const next = deps.createMatcher(index);
        await next.init();
        if (current !== generation) return;
        matcher = next;
        deps.post({ type: 'ready', dataset, version: next.version });
      } catch {
        if (current === generation) deps.post({ type: 'error', requestId: null, code: 'INIT' });
      }
      return;
    }
    const current = generation;
    try {
      if (!matcher) throw new Error('Matcher is not ready');
      const results = await matcher.match(message.signature, message.options);
      if (current === generation)
        deps.post({ type: 'result', requestId: message.requestId, results });
    } catch {
      if (current === generation)
        deps.post({ type: 'error', requestId: message.requestId, code: 'MATCH' });
    }
  };
}
