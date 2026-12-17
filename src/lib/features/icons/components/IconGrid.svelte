<script lang="ts">
  import type { IconMeta } from '../types';
  import IconCard from './IconCard.svelte';

  type Props = {
    icons: readonly IconMeta[];
    totalCount: number;
    hasMore: boolean;
    ondetails: (icon: IconMeta, trigger: HTMLElement) => void;
    oncopy: (icon: IconMeta) => void;
    ondownload: (icon: IconMeta) => void;
    onloadmore: () => void;
  };

  let { icons, totalCount, hasMore, ondetails, oncopy, ondownload, onloadmore }: Props = $props();
</script>

<div class="space-y-5">
  <ul
    class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
  >
    {#each icons as icon (icon.id)}
      <IconCard {icon} {ondetails} {oncopy} {ondownload} />
    {/each}
  </ul>

  {#if hasMore}
    <div class="flex justify-center pt-1">
      <button
        type="button"
        class="min-h-11 rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-medium text-ink shadow-xs transition hover:border-line-strong hover:bg-surface-subtle"
        onclick={onloadmore}
      >
        Load more ({totalCount - icons.length} remaining)
      </button>
    </div>
  {/if}
</div>
