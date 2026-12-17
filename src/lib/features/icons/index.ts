export { default as IconCard } from './components/IconCard.svelte';
export { default as IconDetailModal } from './components/IconDetailModal.svelte';
export { default as IconGrid } from './components/IconGrid.svelte';
export { default as LicensesSection } from './components/LicensesSection.svelte';
export {
  copyIconSvg,
  downloadIconSvg,
  fetchVerifiedIconSvg,
  isSafeClientSvg,
  joinBaseAssetUrl,
  resolveIconNotices,
  safeSvgFilename,
  triggerSvgDownload,
  type IconActionResult,
  type ResolvedNotice,
} from './lib/iconActions';
export type { Dataset, IconMeta, IconStyle, Metadata, Source } from './types';
