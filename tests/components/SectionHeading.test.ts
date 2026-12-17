// @vitest-environment jsdom
import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';

import SectionHeading from '$lib/shared/components/SectionHeading.svelte';

describe('SectionHeading', () => {
  it('renders a level-two heading with an ID for section labeling', () => {
    render(SectionHeading, { id: 'status', title: 'Project status' });

    const heading = screen.getByRole('heading', { level: 2, name: 'Project status' });
    expect(heading.id).toBe('status');
  });

  it('allows class overrides without conflicting default utilities', () => {
    render(SectionHeading, {
      id: 'status',
      title: 'Project status',
      class: 'text-2xl mt-4',
    });

    const heading = screen.getByRole('heading', { level: 2, name: 'Project status' });
    expect(heading.classList.contains('text-2xl')).toBe(true);
    expect(heading.classList.contains('text-xl')).toBe(false);
    expect(heading.classList.contains('mt-4')).toBe(true);
  });

  it('updates its heading when runes props change', async () => {
    const { rerender } = render(SectionHeading, { id: 'status', title: 'Project status' });

    await rerender({ id: 'next', title: 'Planned next' });

    expect(screen.queryByRole('heading', { name: 'Project status' })).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'Planned next' }).id).toBe('next');
  });
});
