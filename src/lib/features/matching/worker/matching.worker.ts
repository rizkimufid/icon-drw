import { parseDataset, ShapeBitmapMatcher } from '../index';
import type { RequestMessage } from '../types';
import { createWorkerHandler } from './handler';

const handle = createWorkerHandler({
  async load() {
    const [metadata, index, manifest] = await Promise.all([
      import('$lib/data/icons.meta.json'),
      import('$lib/data/icons.index.v2.json'),
      import('$lib/data/manifest.json'),
    ]);
    const dataset = parseDataset(metadata.default, index.default, manifest.default);
    return { dataset: dataset.metadata, index: dataset.index };
  },
  createMatcher: (index) => new ShapeBitmapMatcher(index),
  post: (message) => self.postMessage(message),
});

self.onmessage = (event: MessageEvent<RequestMessage>) => {
  void handle(event.data);
};
