// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ThemeToggle from '../../src/lib/shared/components/ThemeToggle.svelte';
import { THEME_STORAGE_KEY } from '../../src/lib/shared/lib/theme';

describe('ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: false,
        media: '(prefers-color-scheme: dark)',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
  });

  it('switches between light, dark, and system themes and persists selection', async () => {
    render(ThemeToggle);

    const lightBtn = screen.getByRole('button', { name: 'Light theme' });
    const darkBtn = screen.getByRole('button', { name: 'Dark theme' });
    const systemBtn = screen.getByRole('button', { name: 'System theme' });

    expect(systemBtn.getAttribute('aria-pressed')).toBe('true');

    await fireEvent.click(darkBtn);
    expect(darkBtn.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    await fireEvent.click(lightBtn);
    expect(lightBtn.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');

    await fireEvent.click(systemBtn);
    expect(systemBtn.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('system');
  });
});
