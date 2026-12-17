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

<div class="flex flex-wrap items-end gap-3">
  <div class="space-y-1">
    <label for="set-filter" class="block text-sm font-medium text-ink">Icon set</label>
    <select
      id="set-filter"
      value={selectedSet}
      class="rounded border border-line bg-surface px-3 py-2 text-sm text-ink"
      onchange={(event) => onsetchange(event.currentTarget.value)}
    >
      <option value="">All sets</option>
      {#each sets as setName (setName)}
        <option value={setName}>{setName}</option>
      {/each}
    </select>
  </div>

  {#if styles.length > 0}
    <div class="space-y-1">
      <label for="style-filter" class="block text-sm font-medium text-ink">Style</label>
      <select
        id="style-filter"
        value={selectedStyle}
        class="rounded border border-line bg-surface px-3 py-2 text-sm text-ink"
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
