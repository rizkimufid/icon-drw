<script lang="ts">
  import { base } from '$app/paths';
  import { joinBaseAssetUrl } from '../lib/iconActions';
  import type { IconMeta } from '../types';

  type Props = {
    icon: IconMeta;
    ondetails: (icon: IconMeta, trigger: HTMLElement) => void;
    oncopy: (icon: IconMeta) => void;
    ondownload: (icon: IconMeta) => void;
  };

  let { icon, ondetails, oncopy, ondownload }: Props = $props();
</script>

<li
  class="flex flex-col justify-between gap-3 rounded-panel border border-line bg-surface p-3 shadow-panel"
>
  <div class="flex flex-col items-center gap-2 pt-1 text-center">
    <img
      src={joinBaseAssetUrl(base, icon.svgPath)}
      alt=""
      width="32"
      height="32"
      class="h-8 w-8"
      loading="lazy"
    />
    <span class="w-full truncate text-xs font-medium text-ink" title={icon.name}>
      {icon.name}
    </span>
    <span class="rounded bg-page px-1.5 py-0.5 text-[11px] text-muted">
      {icon.set}
    </span>
  </div>

  <div class="grid grid-cols-3 gap-1.5 border-t border-line pt-2">
    <button
      type="button"
      class="rounded border border-line bg-surface px-1.5 py-1 text-xs font-medium text-ink transition hover:bg-page"
      aria-label={`Details for ${icon.name}`}
      onclick={(event) => ondetails(icon, event.currentTarget)}
    >
      Details
    </button>
    <button
      type="button"
      class="rounded border border-line bg-surface px-1.5 py-1 text-xs font-medium text-ink transition hover:bg-page"
      aria-label={`Copy SVG for ${icon.name}`}
      onclick={() => oncopy(icon)}
    >
      Copy
    </button>
    <button
      type="button"
      class="rounded border border-line bg-surface px-1.5 py-1 text-xs font-medium text-ink transition hover:bg-page"
      aria-label={`Download SVG for ${icon.name}`}
      onclick={() => ondownload(icon)}
    >
      Save
    </button>
  </div>
</li>
