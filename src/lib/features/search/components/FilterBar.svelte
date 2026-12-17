<script lang="ts">
  import type { IconStyle } from '$lib/features/icons';

  type Props = {
    sets: readonly string[];
    styles: readonly IconStyle[];
    selectedSet: string;
    selectedStyle: string;
    onsetchange: (set: string) => void;
    onstylechange: (style: string) => void;
  };

  let { sets, styles, selectedSet, selectedStyle, onsetchange, onstylechange }: Props = $props();
</script>

<div
  class={styles.length > 0
    ? 'grid grid-cols-2 gap-2.5 sm:flex sm:items-end sm:gap-3'
    : 'flex items-end gap-3'}
>
  <div class="min-w-0 flex-1 space-y-1.5 sm:flex-initial">
    <label for="set-filter" class="block text-xs font-medium tracking-wide text-muted uppercase">
      Icon set
    </label>
    <select
      id="set-filter"
      value={selectedSet}
      class="min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent sm:w-auto"
      onchange={(event) => onsetchange(event.currentTarget.value)}
    >
      <option value="">All sets</option>
      {#each sets as setName (setName)}
        <option value={setName}>{setName}</option>
      {/each}
    </select>
  </div>

  {#if styles.length > 0}
    <div class="min-w-0 flex-1 space-y-1.5 sm:flex-initial">
      <label
        for="style-filter"
        class="block text-xs font-medium tracking-wide text-muted uppercase"
      >
        Style
      </label>
      <select
        id="style-filter"
        value={selectedStyle}
        class="min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent sm:w-auto"
        onchange={(event) => onstylechange(event.currentTarget.value)}
      >
        <option value="">All styles</option>
        {#each styles as style (style)}
          <option value={style}>{style}</option>
        {/each}
      </select>
    </div>
  {/if}
</div>
