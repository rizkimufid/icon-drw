<script lang="ts">
  type Props = {
    value: string;
    oninput: (value: string) => void;
    onclear: () => void;
  };

  let { value, oninput, onclear }: Props = $props();
</script>

<div class="w-full min-w-0 flex-1 space-y-1.5">
  <label for="icon-search" class="block text-xs font-medium tracking-wide text-muted uppercase">
    Search icons
  </label>
  <div class="relative flex items-center">
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      class="pointer-events-none absolute left-3.5 h-4 w-4 text-muted"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
    <input
      id="icon-search"
      type="search"
      {value}
      placeholder="Filter by name or tag (e.g. house, arrow, heart)"
      class="min-h-11 w-full rounded-xl border border-line bg-surface py-2 pr-16 pl-10 text-sm text-ink placeholder:text-muted focus:border-accent"
      oninput={(event) => oninput(event.currentTarget.value)}
    />
    {#if value}
      <button
        type="button"
        class="absolute right-2 min-h-10 rounded-lg border border-line bg-surface-subtle px-2.5 text-xs font-medium text-ink transition hover:bg-page"
        aria-label="Clear search text"
        onclick={onclear}
      >
        Clear
      </button>
    {/if}
  </div>
</div>
