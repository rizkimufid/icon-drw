<script lang="ts">
  type Props = {
    value: string;
    oninput: (value: string) => void;
    onclear: () => void;
  };

  let { value, oninput, onclear }: Props = $props();
</script>

<div class="min-w-56 flex-1 space-y-1">
  <label for="icon-search" class="block text-sm font-medium text-ink">Search icons</label>
  <div class="relative flex items-center">
    <input
      id="icon-search"
      type="search"
      {value}
      placeholder="Filter by name or tag (e.g. house, arrow, heart)"
      class="w-full rounded border border-line bg-surface px-3 py-2 pr-16 text-sm text-ink placeholder:text-muted"
      oninput={(event) => oninput(event.currentTarget.value)}
    />
    {#if value}
      <button
        type="button"
        class="absolute right-2 rounded border border-line bg-page px-2 py-0.5 text-xs font-medium text-ink hover:bg-surface"
        aria-label="Clear search text"
        onclick={onclear}
      >
        Clear
      </button>
    {/if}
  </div>
</div>
