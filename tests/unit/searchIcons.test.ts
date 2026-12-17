import { describe, expect, it } from 'vitest';
import type { IconMeta } from '../../src/lib/features/icons';
import { searchIcons } from '../../src/lib/features/search';

function icon(id: string, name: string, tags: string[] = [], set = 'lucide'): IconMeta {
  return {
    id,
    name,
    tags,
    set,
    style: 'outline',
    licenses: ['isc'],
    source: '',
    svgPath: '',
    viewBox: '0 0 24 24',
  };
}

describe('searchIcons', () => {
  const icons = [
    icon('l:tag', 'Alpha', ['HEART']),
    icon('l:substring', 'broken-heart'),
    icon('l:prefix', 'heart-plus'),
    icon('l:exact', 'heart'),
  ];
  it('ranks exact, prefix, substring name then tag, trimming and folding case', () => {
    expect(searchIcons(icons, '  HEART  ').map((item) => item.id)).toEqual([
      'l:exact',
      'l:prefix',
      'l:substring',
      'l:tag',
    ]);
  });
  it('sorts blank queries by UTF-16 name then ID without mutating input', () => {
    const input = [icon('l:b', 'a'), icon('l:z', 'Z'), icon('l:a', 'a')];
    const before = input.slice();
    expect(searchIcons(input, ' ').map((item) => item.id)).toEqual(['l:z', 'l:a', 'l:b']);
    expect(input).toEqual(before);
  });
  it('intersects set/style filters and returns original metadata objects', () => {
    expect(searchIcons(icons, 'heart', { set: 'lucide', style: 'outline' })).toHaveLength(4);
    expect(searchIcons(icons, '', { set: 'other' })).toEqual([]);
    expect(searchIcons(icons, '', { style: 'filled' })).toEqual([]);
    expect(searchIcons(icons, 'Alpha')[0]).toBe(icons[0]);
    expect(searchIcons(icons, 'missing')).toEqual([]);
    expect(searchIcons([], '')).toEqual([]);
  });
});
