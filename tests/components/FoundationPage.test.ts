// @vitest-environment jsdom
import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';

import FoundationPage from '../../src/routes/+page.svelte';

describe('foundation page', () => {
  it('states the current milestone and unavailable features without fake controls', () => {
    const { container } = render(FoundationPage);

    expect(screen.getByRole('main').id).toBe('main-content');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(
      'starting with a sketch',
    );
    expect(screen.getByText('M1 · Foundation')).toBeTruthy();
    expect(screen.getByText(/No icon collection is loaded/)).toBeTruthy();
    expect(screen.getByRole('region', { name: 'What’s available now' })).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.querySelector('canvas')).toBeNull();
  });
});
