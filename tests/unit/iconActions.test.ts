import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  copyIconSvg,
  downloadIconSvg,
  isSafeClientSvg,
  resolveIconNotices,
  safeSvgFilename,
} from '../../src/lib/features/icons/lib/iconActions';
import type { IconMeta, Source } from '../../src/lib/features/icons/types';

const SAFE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><!--ISC--><path d="M4 4h16"/></svg>';

const SAMPLE_ICON: IconMeta = {
  id: 'lucide:arrow-right',
  name: 'arrow-right',
  set: 'lucide',
  style: 'outline',
  tags: ['direction'],
  licenses: ['isc', 'mit-feather'],
  source: 'https://github.com/lucide-icons/lucide/blob/abc/icons/arrow-right.svg',
  svgPath: 'icons/lucide/arrow-right.svg',
  viewBox: '0 0 24 24',
};

const SAMPLE_SOURCES: Source[] = [
  {
    set: 'lucide',
    repository: 'https://github.com/lucide-icons/lucide',
    sourceVersion: 'a'.repeat(40),
    notices: {
      isc: { identifier: 'ISC', text: 'ISC text' },
      'mit-feather': { identifier: 'MIT', text: 'MIT Feather text' },
    },
  },
];

describe('iconActions', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('builds safe download filenames and resolves license notices', () => {
    expect(safeSvgFilename(SAMPLE_ICON)).toBe('lucide-arrow-right.svg');
    expect(safeSvgFilename({ set: '../lucide', name: 'my icon!' })).toBe('lucide-my-icon.svg');

    const resolved = resolveIconNotices(SAMPLE_ICON, SAMPLE_SOURCES);
    expect(resolved.notices.map((n) => n.identifier)).toEqual(['ISC', 'MIT']);
  });

  it('rejects unsafe SVG payloads before clipboard or download', () => {
    expect(isSafeClientSvg(SAFE_SVG)).toBe(true);
    expect(
      isSafeClientSvg('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
    ).toBe(false);
    expect(
      isSafeClientSvg('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>'),
    ).toBe(false);
    expect(
      isSafeClientSvg('<svg xmlns="http://www.w3.org/2000/svg"><a href="http://x"></a></svg>'),
    ).toBe(false);
  });

  it('copies validated SVG to clipboard and provides SVG fallback when clipboard is denied', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, text: async () => SAFE_SVG })),
    );
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const okResult = await copyIconSvg(SAMPLE_ICON, '');
    expect(okResult).toEqual({ ok: true });
    expect(writeText).toHaveBeenCalledWith(SAFE_SVG);

    writeText.mockRejectedValueOnce(new Error('Permission denied'));
    const deniedResult = await copyIconSvg(SAMPLE_ICON, '');
    expect(deniedResult).toEqual({
      ok: false,
      code: 'CLIPBOARD_DENIED',
      svg: SAFE_SVG,
    });
  });

  it('returns FETCH_FAILED when SVG fetch fails and INVALID_SVG when payload is unsafe', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, text: async () => '' })),
    );
    expect(await copyIconSvg(SAMPLE_ICON, '')).toEqual({ ok: false, code: 'FETCH_FAILED' });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        text: async () => '<svg><foreignObject/></svg>',
      })),
    );
    expect(await downloadIconSvg(SAMPLE_ICON, '')).toEqual({ ok: false, code: 'INVALID_SVG' });
  });

  it('triggers download with safe filename when SVG is valid', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, text: async () => SAFE_SVG })),
    );
    const createObjectURL = vi.fn(() => 'blob:mock-svg');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const result = await downloadIconSvg(SAMPLE_ICON, '');
    expect(result).toEqual({ ok: true });
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });
});
