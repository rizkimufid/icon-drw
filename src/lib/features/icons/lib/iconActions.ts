import type { IconMeta, Source } from '../types';

export type ResolvedNotice = {
  id: string;
  identifier: string;
  text: string;
};

export type IconActionResult =
  | { ok: true }
  | {
      ok: false;
      code: 'FETCH_FAILED' | 'INVALID_SVG' | 'CLIPBOARD_DENIED' | 'DOWNLOAD_FAILED';
      svg?: string;
    };

const UNSAFE_SVG_PATTERN =
  /<!doctype|<!entity|<\s*script\b|<\s*foreignObject\b|<\s*style\b|\bon[a-z]+\s*=|javascript\s*:|vbscript\s*:|\b(?:xlink:)?href\s*=|\burl\s*\(/i;

export function safeSvgFilename(icon: Pick<IconMeta, 'set' | 'name'>): string {
  const cleanSet =
    icon.set
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '') || 'icon';
  const cleanSlug =
    icon.name
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '') || 'asset';
  return `${cleanSet}-${cleanSlug}.svg`;
}

export function isSafeClientSvg(svgText: string): boolean {
  const trimmed = svgText.trim();
  if (!trimmed.startsWith('<svg') || !trimmed.endsWith('</svg>')) return false;
  return !UNSAFE_SVG_PATTERN.test(trimmed);
}

export function resolveIconNotices(
  icon: IconMeta,
  sources: readonly Source[],
): { source: Source | undefined; notices: ResolvedNotice[] } {
  const source = sources.find((entry) => entry.set === icon.set);
  if (!source) return { source: undefined, notices: [] };
  const notices: ResolvedNotice[] = [];
  for (const id of icon.licenses) {
    const notice = source.notices[id];
    if (notice) notices.push({ id, identifier: notice.identifier, text: notice.text });
  }
  return { source, notices };
}

export function joinBaseAssetUrl(basePath: string, svgPath: string): string {
  const cleanBase = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
  const cleanAsset = svgPath.startsWith('/') ? svgPath.slice(1) : svgPath;
  return `${cleanBase}/${cleanAsset}`;
}

export async function fetchVerifiedIconSvg(
  icon: Pick<IconMeta, 'svgPath'>,
  basePath: string,
): Promise<{ ok: true; svg: string } | { ok: false; code: 'FETCH_FAILED' | 'INVALID_SVG' }> {
  try {
    const response = await fetch(joinBaseAssetUrl(basePath, icon.svgPath));
    if (!response.ok) return { ok: false, code: 'FETCH_FAILED' };
    const svg = await response.text();
    if (!isSafeClientSvg(svg)) return { ok: false, code: 'INVALID_SVG' };
    return { ok: true, svg };
  } catch {
    return { ok: false, code: 'FETCH_FAILED' };
  }
}

export async function copyIconSvg(
  icon: Pick<IconMeta, 'svgPath'>,
  basePath: string,
): Promise<IconActionResult> {
  const loaded = await fetchVerifiedIconSvg(icon, basePath);
  if (!loaded.ok) return loaded;
  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
    return { ok: false, code: 'CLIPBOARD_DENIED', svg: loaded.svg };
  }
  try {
    await navigator.clipboard.writeText(loaded.svg);
    return { ok: true };
  } catch {
    return { ok: false, code: 'CLIPBOARD_DENIED', svg: loaded.svg };
  }
}

export function triggerSvgDownload(svgText: string, filename: string): void {
  const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.append(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

export async function downloadIconSvg(
  icon: Pick<IconMeta, 'set' | 'name' | 'svgPath'>,
  basePath: string,
  prefetchedSvg?: string,
): Promise<IconActionResult> {
  let svg = prefetchedSvg;
  if (!svg) {
    const loaded = await fetchVerifiedIconSvg(icon, basePath);
    if (!loaded.ok) return loaded;
    svg = loaded.svg;
  } else if (!isSafeClientSvg(svg)) {
    return { ok: false, code: 'INVALID_SVG' };
  }
  try {
    triggerSvgDownload(svg, safeSvgFilename(icon));
    return { ok: true };
  } catch {
    return { ok: false, code: 'DOWNLOAD_FAILED' };
  }
}
