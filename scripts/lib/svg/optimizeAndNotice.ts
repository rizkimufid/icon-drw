import { optimize } from 'svgo';

import { validateSvg, type ValidatedSvg } from './validateSvg';

export type DistributedSvgResult = {
  svg: string;
  validated: ValidatedSvg;
};

/**
 * Validates untrusted source SVG, runs deterministic SVGO optimization,
 * embeds the full applicable license notice as an XML comment, and re-validates.
 */
export function optimizeSvgWithNotice(rawSvg: string, noticeText: string): DistributedSvgResult {
  if (noticeText.includes('--')) {
    throw new Error('XML license notice cannot contain "--"');
  }
  if (!noticeText.trim()) {
    throw new Error('License notice text must not be blank');
  }

  validateSvg(rawSvg);

  const optimized = optimize(rawSvg, {
    multipass: false,
    js2svg: { pretty: false },
    plugins: ['preset-default'],
  }).data;

  const openTagEnd = optimized.indexOf('>');
  if (!optimized.startsWith('<svg') || openTagEnd === -1) {
    throw new Error('Optimized output is not a valid <svg> root');
  }

  const normalizedNotice = noticeText.replace(/\r\n/g, '\n').trim();
  const comment = `<!--\n${normalizedNotice}\n-->`;
  const withNotice = `${optimized.slice(0, openTagEnd + 1)}${comment}${optimized.slice(openTagEnd + 1)}`;

  const validated = validateSvg(withNotice);
  if (!validated.comments.some((entry) => entry.trim() === normalizedNotice)) {
    throw new Error('Distributed SVG is missing expected XML license notice');
  }

  return { svg: withNotice, validated };
}
