<script lang="ts">
  import { resolve } from '$app/paths';
  import { onMount } from 'svelte';
  import { LicensesSection, type Metadata } from '$lib/features/icons';
  import { parseMetadata } from '$lib/features/matching';
  import AppFooter from '$lib/shared/components/AppFooter.svelte';
  import AppHeader from '$lib/shared/components/AppHeader.svelte';

  let metadata = $state<Metadata | null>(null);
  let loadState = $state<'loading' | 'ready' | 'error'>('loading');

  async function load(): Promise<void> {
    loadState = 'loading';
    try {
      const rawMeta = await import('$lib/data/icons.meta.json');
      metadata = parseMetadata(rawMeta.default);
      loadState = 'ready';
    } catch {
      loadState = 'error';
    }
  }

  onMount(() => {
    void load();
  });
</script>

<svelte:head>
  <title>Licenses & Attribution — Icon Draw Search</title>
  <meta
    name="description"
    content="Open-source licenses and upstream attribution for Icon Draw Search and the imported icon collection."
  />
</svelte:head>

<AppHeader>
  {#snippet nav()}
    <a
      href={resolve('/')}
      class="inline-flex h-10 items-center rounded-lg px-2.5 text-sm font-medium text-accent transition hover:bg-accent-soft"
    >
      Back to icon search
    </a>
  {/snippet}
</AppHeader>

<div class="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
  <main id="main-content" tabindex="-1" class="space-y-8">
    <div class="space-y-3">
      <h1 class="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
        Licenses & Attribution
      </h1>
      <p class="leading-relaxed text-muted">
        Icon Draw Search application code is released under the MIT License. All icon assets
        preserve their upstream open-source licenses and embedded XML notices.
      </p>
    </div>

    <section
      aria-labelledby="app-license-heading"
      class="space-y-3 rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-6"
    >
      <h2 id="app-license-heading" class="text-lg font-semibold text-ink">
        Application License (MIT)
      </h2>
      <pre class="font-sans text-xs leading-relaxed whitespace-pre-wrap text-muted">MIT License

Copyright (c) 2026 Icon Draw Search contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.</pre>
    </section>

    {#if loadState === 'loading'}
      <p role="status" class="text-sm text-muted">Loading icon set notices…</p>
    {:else if loadState === 'error'}
      <div
        role="alert"
        class="space-y-3 rounded-panel border border-danger/30 bg-danger-soft p-6 text-sm text-ink"
      >
        <p>Could not load icon metadata for attribution.</p>
        <button
          type="button"
          class="min-h-10 rounded-xl border border-line bg-surface px-4 py-2 text-xs font-medium text-accent transition hover:bg-surface-subtle"
          onclick={() => void load()}
        >
          Retry
        </button>
      </div>
    {:else if metadata}
      <LicensesSection
        sources={metadata.sources}
        datasetVersion={metadata.datasetVersion}
        iconCount={metadata.count}
      />
    {/if}
  </main>
</div>

<AppFooter />
