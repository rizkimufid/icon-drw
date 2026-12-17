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

<div class="space-y-4">
  <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
    {#each icons as icon (icon.id)}
      <IconCard {icon} {ondetails} {oncopy} {ondownload} />
    {/each}
  </ul>

  {#if hasMore}
    <div class="flex justify-center pt-2">
      <button
        type="button"
        class="rounded border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-page"
        onclick={onloadmore}
      >
        Load more ({totalCount - icons.length} remaining)
      </button>
    </div>
  {/if}
</div>
