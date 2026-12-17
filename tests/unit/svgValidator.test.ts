import { describe, expect, it } from 'vitest';

import { optimizeSvgWithNotice } from '../../scripts/lib/svg/optimizeAndNotice';
import { validateSvg } from '../../scripts/lib/svg/validateSvg';

const VALID_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v16H4z"/><circle cx="12" cy="12" r="3"/></svg>`;

describe('validateSvg', () => {
  it('accepts safe SVG geometry and XML comments', () => {
    const result = validateSvg(
      `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Safe notice -->\n${VALID_SVG}`,
    );
    expect(result.viewBox).toBe('0 0 24 24');
    expect(result.comments).toEqual([' Safe notice ']);
    expect(result.elementCount).toBe(3);
  });

  it.each([
    [
      'script tag',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><script>alert(1)</script></svg>',
    ],
    [
      'foreignObject tag',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><foreignObject width="10" height="10"/></svg>',
    ],
    [
      'style tag',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><style>path{fill:red}</style></svg>',
    ],
    [
      'event handler attribute',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" onload="alert(1)"><path d="M0 0h10"/></svg>',
    ],
    [
      'inline style attribute',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h10" style="fill:url(#x)"/></svg>',
    ],
    [
      'href attribute',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h10" href="https://evil.example"/></svg>',
    ],
    [
      'xlink:href attribute',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h10" xlink:href="#a"/></svg>',
    ],
    [
      'url() value',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h10" fill="url(#grad)"/></svg>',
    ],
    [
      'DOCTYPE / XXE',
      '<!DOCTYPE svg [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h10"/></svg>',
    ],
    [
      'CDATA section',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><![CDATA[hello]]></svg>',
    ],
    ['non-svg root', '<html xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"></html>'],
    [
      'nested svg',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><svg viewBox="0 0 10 10"/></svg>',
    ],
    [
      'missing viewBox',
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path d="M0 0h10"/></svg>',
    ],
    [
      'zero viewBox width',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 0 24"><path d="M0 0h10"/></svg>',
    ],
    [
      'mismatched tags',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g><path d="M0 0h10"/></svg>',
    ],
  ])('rejects %s', (_label, malicious) => {
    expect(() => validateSvg(malicious)).toThrow();
  });

  it('rejects oversized SVGs and excessive element counts', () => {
    const big = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0${'h1'.repeat(40000)}"/></svg>`;
    expect(() => validateSvg(big)).toThrow(/byte limit/);

    const many = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${'<path d="M0 0h1"/>'.repeat(600)}</svg>`;
    expect(() => validateSvg(many)).toThrow(/element limit/);
  });
});

describe('optimizeSvgWithNotice', () => {
  it('optimizes safe SVGs and embeds a validated XML license notice', () => {
    const result = optimizeSvgWithNotice(VALID_SVG, 'ISC License\n\nCopyright (c) 2026 Lucide');
    expect(result.svg.startsWith('<svg')).toBe(true);
    expect(result.svg).toContain('<!--\nISC License\n\nCopyright (c) 2026 Lucide\n-->');
    expect(result.validated.viewBox).toBe('0 0 24 24');
  });

  it('rejects notices containing XML comment delimiter "--"', () => {
    expect(() => optimizeSvgWithNotice(VALID_SVG, 'bad -- notice')).toThrow();
  });
});
