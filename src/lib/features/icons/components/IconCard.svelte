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
  class="group flex flex-col justify-between overflow-hidden rounded-panel border border-line bg-surface shadow-panel transition hover:border-line-strong hover:shadow-elevated"
>
  <div class="flex flex-col items-center gap-2 px-3 pt-4 pb-3 text-center">
    <div
      class="flex h-12 w-12 items-center justify-center rounded-xl bg-surface-subtle transition group-hover:bg-accent-soft"
    >
      <img
        src={joinBaseAssetUrl(base, icon.svgPath)}
        alt=""
        width="28"
        height="28"
        class="h-7 w-7 transition-transform duration-150 group-hover:scale-110 dark:invert"
        loading="lazy"
      />
    </div>
    <span class="w-full truncate text-xs font-medium text-ink" title={icon.name}>
      {icon.name}
    </span>
    <span class="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted">
      {icon.set}
    </span>
  </div>

  <div class="grid grid-cols-3 divide-x divide-line border-t border-line bg-surface-subtle/40">
    <button
      type="button"
      class="flex min-h-11 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium text-muted transition hover:bg-surface-subtle hover:text-ink active:bg-accent-soft"
      aria-label={`Details for ${icon.name}`}
      onclick={(event) => ondetails(icon, event.currentTarget)}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        class="h-3.5 w-3.5 shrink-0"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4" />
        <path d="M12 8h.01" />
      </svg>
      <span>Details</span>
    </button>
    <button
      type="button"
      class="flex min-h-11 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium text-muted transition hover:bg-surface-subtle hover:text-ink active:bg-accent-soft"
      aria-label={`Copy SVG for ${icon.name}`}
      onclick={() => oncopy(icon)}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        class="h-3.5 w-3.5 shrink-0"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
      </svg>
      <span>Copy</span>
    </button>
    <button
      type="button"
      class="flex min-h-11 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium text-muted transition hover:bg-surface-subtle hover:text-ink active:bg-accent-soft"
      aria-label={`Download SVG for ${icon.name}`}
      onclick={() => ondownload(icon)}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        class="h-3.5 w-3.5 shrink-0"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" x2="12" y1="15" y2="3" />
      </svg>
      <span>Save</span>
    </button>
  </div>
</li>
