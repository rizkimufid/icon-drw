// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';

import IconDetailModal from '../../src/lib/features/icons/components/IconDetailModal.svelte';
import type { IconMeta, Source } from '../../src/lib/features/icons/types';

const ICON: IconMeta = {
  id: 'lucide:search',
  name: 'search',
  set: 'lucide',
  style: 'outline',
  tags: ['find', 'magnifier'],
  licenses: ['isc', 'mit-feather'],
  source: 'https://github.com/lucide-icons/lucide/blob/abc/icons/search.svg',
  svgPath: 'icons/lucide/search.svg',
  viewBox: '0 0 24 24',
};

const SOURCES: Source[] = [
  {
    set: 'lucide',
    repository: 'https://github.com/lucide-icons/lucide',
    sourceVersion: 'a'.repeat(40),
    notices: {
      isc: { identifier: 'ISC', text: 'ISC License text' },
      'mit-feather': { identifier: 'MIT', text: 'MIT Feather License text' },
    },
  },
];

describe('IconDetailModal', () => {
  it('displays metadata, licenses, source link without referrer, and closes on Escape restoring focus', async () => {
    const trigger = document.createElement('button');
    trigger.textContent = 'Trigger';
    document.body.append(trigger);
    trigger.focus();

    const onclose = vi.fn();
    const { rerender } = render(IconDetailModal, {
      props: {
        icon: ICON,
        sources: SOURCES,
        triggerElement: trigger,
        onclose,
        oncopy: vi.fn(),
        ondownload: vi.fn(),
      },
    });

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(screen.getByText('search')).toBeTruthy();
    expect(screen.getByText('find')).toBeTruthy();
    expect(screen.getByText(/ISC \+ MIT/)).toBeTruthy();

    const sourceLink = screen.getByRole('link', { name: 'View source' });
    expect(sourceLink.getAttribute('referrerpolicy')).toBe('no-referrer');
    expect(sourceLink.getAttribute('rel')).toBe('noopener noreferrer');

    const closeBtn = screen.getByRole('button', { name: 'Close icon details' });
    await waitFor(() => expect(document.activeElement).toBe(closeBtn));

    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(onclose).toHaveBeenCalledTimes(1);

    await rerender({
      icon: null,
      sources: SOURCES,
      triggerElement: trigger,
      onclose,
      oncopy: vi.fn(),
      ondownload: vi.fn(),
    });
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    trigger.remove();
  });
});
