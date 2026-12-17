import { Resvg } from '@resvg/resvg-js';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  RASTER_SIZE,
  SHAPE_ALGORITHM,
  SHAPE_VERSION,
  SIGNATURE_SIZE,
} from '../../src/lib/core/shape/constants';
import { normalizeRgba } from '../../src/lib/core/shape/normalizeRgba';
import { ShapeBitmapMatcher } from '../../src/lib/features/matching/lib/shapeBitmapMatcher';
import type {
  IconIndex,
  RequestMessage,
  ResponseMessage,
} from '../../src/lib/features/matching/types';
import { createWorkerHandler } from '../../src/lib/features/matching/worker/handler';
import { createPrototypeSession, type PrototypeWorker } from '../../src/routes/prototypeSession';

function makeCrossIndex(): IconIndex {
  const cross = new Resvg(
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2"><path d="M12 4v16M4 12h16"/></svg>',
    { fitTo: { mode: 'width', value: RASTER_SIZE }, font: { loadSystemFonts: false } },
  ).render();
  const box = new Resvg(
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2"><rect x="4" y="4" width="16" height="16"/></svg>',
    { fitTo: { mode: 'width', value: RASTER_SIZE }, font: { loadSystemFonts: false } },
  ).render();

  return {
    schemaVersion: 1,
    datasetVersion: 'd'.repeat(64),
    count: 2,
    version: SHAPE_VERSION,
    algo: SHAPE_ALGORITHM,
    size: SIGNATURE_SIZE,
    entries: [
      {
        iconId: 'lucide:square',
        vector: Array.from(normalizeRgba(Uint8Array.from(box.pixels), box.width, box.height)),
      },
      {
        iconId: 'lucide:plus',
        vector: Array.from(normalizeRgba(Uint8Array.from(cross.pixels), cross.width, cross.height)),
      },
    ],
  };
}

describe('matching parity and worker contract', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('produces identical 576 values from Resvg RGBA buffer and runtime core after JSON round-trip', () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/></svg>';
    const rendered = new Resvg(svg, {
      fitTo: { mode: 'width', value: RASTER_SIZE },
      font: { loadSystemFonts: false },
    }).render();
    const buildVec = normalizeRgba(
      Uint8Array.from(rendered.pixels),
      rendered.width,
      rendered.height,
    );
    const runtimeVec = normalizeRgba(
      Uint8ClampedArray.from(rendered.pixels),
      rendered.width,
      rendered.height,
    );
    const roundTripped = Float32Array.from(JSON.parse(JSON.stringify(Array.from(buildVec))));
    expect(buildVec).toEqual(runtimeVec);
    expect(roundTripped).toEqual(buildVec);
  });

  it('matches direct ShapeBitmapMatcher order through worker handler and rejects wrong versions', async () => {
    const index = makeCrossIndex();
    const direct = new ShapeBitmapMatcher(index);
    await direct.init();

    const posted: ResponseMessage[] = [];
    const handle = createWorkerHandler({
      load: async () => ({
        dataset: {
          schemaVersion: index.schemaVersion,
          datasetVersion: index.datasetVersion,
          count: index.count,
        },
        index,
      }),
      createMatcher: (idx) => new ShapeBitmapMatcher(idx),
      post: (msg) => posted.push(msg),
    });

    await handle({
      type: 'init',
      dataset: {
        schemaVersion: index.schemaVersion,
        datasetVersion: index.datasetVersion,
        count: index.count,
      },
      version: 'shape-v0-wrong',
    });
    expect(posted.at(-1)).toEqual({ type: 'error', requestId: null, code: 'INDEX' });

    await handle({
      type: 'init',
      dataset: {
        schemaVersion: index.schemaVersion,
        datasetVersion: index.datasetVersion,
        count: index.count,
      },
      version: SHAPE_VERSION,
    });
    expect(posted.at(-1)?.type).toBe('ready');

    const plusEntry = index.entries[1];
    if (!plusEntry) throw new Error('Missing plus entry');
    const query = Float32Array.from(plusEntry.vector);
    await handle({ type: 'match', requestId: 1, signature: query, options: { limit: 20 } });
    const workerMsg = posted.at(-1);
    expect(workerMsg?.type).toBe('result');
    if (workerMsg?.type === 'result') {
      const directResults = await direct.match(query, { limit: 20 });
      expect(workerMsg.results).toEqual(directResults);
    }
  });

  it('ignores stale worker results after clear or newer revisions', () => {
    vi.useFakeTimers();
    const index = makeCrossIndex();
    const dataset = {
      schemaVersion: index.schemaVersion,
      datasetVersion: index.datasetVersion,
      count: index.count,
    };
    const sent: RequestMessage[] = [];
    const worker: PrototypeWorker = {
      onmessage: null,
      onerror: null,
      onmessageerror: null,
      postMessage: (msg) => sent.push(msg),
      terminate: vi.fn(),
    };

    const onReady = vi.fn();
    const onResults = vi.fn();
    const onError = vi.fn();
    const session = createPrototypeSession(worker, dataset, {
      ready: onReady,
      results: onResults,
      error: onError,
    });

    worker.onmessage?.({
      data: { type: 'ready', dataset, version: SHAPE_VERSION },
    } as MessageEvent<ResponseMessage>);
    expect(onReady).toHaveBeenCalledTimes(1);

    const plusEntry = index.entries[1];
    if (!plusEntry) throw new Error('Missing plus entry');
    const sig = Float32Array.from(plusEntry.vector);
    session.update(sig, ['lucide:plus', 'lucide:square']);
    vi.advanceTimersByTime(150);

    const firstMatch = sent.find((m) => m.type === 'match');
    expect(firstMatch?.type).toBe('match');

    // User clears canvas while first match is still in flight
    session.update(null, ['lucide:plus', 'lucide:square']);

    if (firstMatch?.type === 'match') {
      worker.onmessage?.({
        data: {
          type: 'result',
          requestId: firstMatch.requestId,
          results: [{ iconId: 'lucide:plus', score: 1 }],
        },
      } as MessageEvent<ResponseMessage>);
    }

    expect(onResults).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    session.dispose();
  });
});
