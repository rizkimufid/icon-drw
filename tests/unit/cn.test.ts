import { describe, expect, it } from 'vitest';

import { cn } from '$lib/shared/lib/cn';

describe('cn', () => {
  it('returns an empty string without classes', () => {
    expect(cn()).toBe('');
  });

  it('combines nested and conditional classes while ignoring falsy values', () => {
    expect(
      cn('flex', [false, 'items-center'], { hidden: false, 'font-semibold': true }, null),
    ).toBe('flex items-center font-semibold');
  });

  it('lets later Tailwind utilities override conflicts', () => {
    expect(cn('px-4 text-sm', 'px-6 text-lg')).toBe('px-6 text-lg');
  });

  it('keeps variants independent and resolves conflicts within each variant', () => {
    expect(cn('p-2 hover:p-4 sm:p-3', 'hover:p-6 sm:p-5')).toBe('p-2 hover:p-6 sm:p-5');
  });
});
