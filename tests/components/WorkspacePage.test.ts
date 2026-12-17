// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SHAPE_ALGORITHM, SHAPE_VERSION } from '../../src/lib/core/shape/constants';

const HASH = 'a'.repeat(64);
const SHA = 'b'.repeat(40);

const MOCK_ICONS = Array.from({ length: 45 }, (_, i) => ({
  id: `lucide:icon-${String(i + 1).padStart(2, '0')}`,
  name: i === 0 ? 'house' : i === 1 ? 'heart' : `icon-${String(i + 1).padStart(2, '0')}`,
  set: 'lucide',
  style: 'outline' as const,
  tags: i === 0 ? ['home'] : i === 1 ? ['love'] : ['sample'],
  licenses: ['isc'],
  source: `https://github.com/lucide-icons/lucide/blob/${SHA}/icons/icon-${i + 1}.svg`,
  svgPath: `icons/lucide/icon-${i + 1}.svg`,
  viewBox: '0 0 24 24',
}));

const MOCK_METADATA = {
  schemaVersion: 1,
  datasetVersion: HASH,
  count: MOCK_ICONS.length,
  sources: [
    {
      set: 'lucide',
      repository: 'https://github.com/lucide-icons/lucide',
      sourceVersion: SHA,
      notices: {
        isc: { identifier: 'ISC', text: 'ISC License Copyright (c) 2026 Lucide' },
      },
    },
  ],
  icons: MOCK_ICONS,
};

const MOCK_MANIFEST = {
  schemaVersion: 1,
  datasetVersion: HASH,
  count: MOCK_ICONS.length,
  version: SHAPE_VERSION,
  algo: SHAPE_ALGORITHM,
  size: 24,
  encoding: 'json-float32',
  sourceVersions: { lucide: SHA },
  sha256: { metadata: HASH, index: HASH },
};

let workerInstances: {
  onmessage: ((event: MessageEvent) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  onmessageerror: ((event: MessageEvent) => void) | null;
  postMessage: ReturnType<typeof vi.fn>;
  terminate: ReturnType<typeof vi.fn>;
}[] = [];

vi.mock('$lib/data/icons.meta.json', () => ({ default: MOCK_METADATA }));
vi.mock('$lib/data/manifest.json', () => ({ default: MOCK_MANIFEST }));
vi.mock('$lib/features/matching/lib/createMatchingWorker', () => ({
  createMatchingWorker: () => {
    const port = {
      onmessage: null,
      onerror: null,
      onmessageerror: null,
      postMessage: vi.fn(),
      terminate: vi.fn(),
    };
    workerInstances.push(port);
    return port;
  },
}));

import WorkspacePage from '../../src/routes/+page.svelte';

describe('MVP workspace page', () => {
  beforeEach(() => {
    workerInstances = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      scale: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(128 * 128 * 4) })),
    } as unknown as CanvasRenderingContext2D);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads gallery paged at 40, filters by text and set, and shows attribution', async () => {
    render(WorkspacePage);

    expect(screen.getByText('Draw an icon to search')).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText(/Showing 40 of 45 icons/)).toBeTruthy();
    });

    const loadMoreBtn = screen.getByRole('button', { name: /Load more \(5 remaining\)/ });
    await fireEvent.click(loadMoreBtn);
    expect(screen.getByText(/Showing 45 of 45 icons/)).toBeTruthy();

    const searchInput = screen.getByLabelText('Search icons');
    await fireEvent.input(searchInput, { target: { value: 'home' } });
    expect(screen.getByText(/Showing 1 of 1 matching icons/)).toBeTruthy();
    expect(screen.getByText('house')).toBeTruthy();

    await fireEvent.input(searchInput, { target: { value: 'does-not-exist' } });
    expect(screen.getByText(/No icons matched/)).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(screen.getByText(/Showing 40 of 45 icons/)).toBeTruthy();

    expect(screen.getByRole('heading', { name: 'Licenses & Attribution' })).toBeTruthy();
    expect(screen.getByText('Icon set: lucide')).toBeTruthy();
  });

  it('keeps text search usable when shape index fails and offers reload', async () => {
    render(WorkspacePage);

    await waitFor(() => expect(workerInstances).toHaveLength(1));
    const worker = workerInstances[0];
    if (!worker) throw new Error('Expected worker instance');

    worker.onmessage?.({
      data: { type: 'error', requestId: null, code: 'INDEX' },
    } as MessageEvent);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Reload index' })).toBeTruthy();
    });

    await fireEvent.input(screen.getByLabelText('Search icons'), { target: { value: 'heart' } });
    expect(screen.getByText('heart')).toBeTruthy();
  });

  it('preserves results and offers download fallback if clipboard is denied', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        text: async () =>
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h10"/></svg>',
      })),
    );
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn(async () => Promise.reject(new Error('Denied'))) },
      configurable: true,
    });

    render(WorkspacePage);
    await waitFor(() => expect(screen.getByText('heart')).toBeTruthy());

    await fireEvent.click(screen.getByRole('button', { name: 'Copy SVG for heart' }));
    await waitFor(() => {
      expect(screen.getByText(/Clipboard access was denied for heart/)).toBeTruthy();
    });
    expect(screen.getByRole('button', { name: 'Download SVG' })).toBeTruthy();
    expect(screen.getByText('heart')).toBeTruthy();
  });

  it('exposes theme switcher and mobile canvas toggle without hiding controls by default', async () => {
    render(WorkspacePage);

    expect(screen.getByRole('group', { name: 'Color theme' })).toBeTruthy();
    const padToggle = screen.getByRole('button', { name: 'Hide pad' });
    expect(padToggle.getAttribute('aria-expanded')).toBe('true');

    await fireEvent.click(padToggle);
    expect(screen.getByRole('button', { name: 'Show pad' }).getAttribute('aria-expanded')).toBe(
      'false',
    );

    const starLink = screen.getByRole('link', { name: 'Star Icon Draw Search on GitHub' });
    expect(starLink.getAttribute('href')).toBe('https://github.com/rizkimufid/icon-drw');
    expect(starLink.getAttribute('rel')).toBe('noopener noreferrer');
    expect(starLink.getAttribute('referrerpolicy')).toBe('no-referrer');

    expect(screen.getByRole('contentinfo')).toBeTruthy();
    expect(screen.getByRole('link', { name: '@rizkimufid' }).getAttribute('href')).toBe(
      'https://github.com/rizkimufid',
    );
    expect(screen.getByRole('link', { name: 'GitHub Repository' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Issues & Feedback' })).toBeTruthy();
  });
});
