<script lang="ts">
  import { base, resolve } from '$app/paths';
  import { onMount } from 'svelte';
  import { CanvasBoard } from '$lib/features/canvas';
  import type { IconMeta, Metadata } from '$lib/features/icons';
  import {
    parseManifest,
    parseMetadata,
    type Manifest,
    type MatchResult,
  } from '$lib/features/matching';
  import { searchIcons } from '$lib/features/search';
  import AppFooter from '$lib/shared/components/AppFooter.svelte';
  import AppHeader from '$lib/shared/components/AppHeader.svelte';
  import { createPrototypeSession } from '../prototypeSession';

  const MAX_GRID_RESULTS = 20;
  const MAX_GALLERY_PREVIEW = 40;

  let loadState = $state<'loading' | 'ready' | 'error'>('loading');
  let workerState = $state<'loading' | 'ready' | 'error'>('loading');
  let canvasFailed = $state(false);

  let metadata = $state<Metadata | null>(null);
  let manifest = $state<Manifest | null>(null);
  let query = $state('');
  let currentSignature = $state<Float32Array | null>(null);
  let matchResults = $state<MatchResult[] | null>(null);
  let lastMatchMs = $state<number | null>(null);
  let matchStartedAt = 0;
  let session: ReturnType<typeof createPrototypeSession> | null = null;

  const iconById = $derived.by(() => {
    const map: Record<string, IconMeta> = {};
    if (!metadata) return map;
    for (const icon of metadata.icons) map[icon.id] = icon;
    return map;
  });

  const textMatches = $derived(metadata ? searchIcons(metadata.icons, query) : []);

  const visibleIcons = $derived.by((): IconMeta[] => {
    if (!metadata) return [];
    if (currentSignature && matchResults) {
      const resolved: IconMeta[] = [];
      for (const item of matchResults.slice(0, MAX_GRID_RESULTS)) {
        const icon = iconById[item.iconId];
        if (icon) resolved.push(icon);
      }
      return resolved;
    }
    return textMatches.slice(0, MAX_GALLERY_PREVIEW);
  });

  const statusText = $derived.by(() => {
    if (loadState === 'loading') return 'Loading icon metadata…';
    if (loadState === 'error') return 'Failed to load icon metadata.';
    if (currentSignature && workerState === 'error') {
      return `Matcher index failed to load. Showing ${textMatches.length} text matches instead.`;
    }
    if (currentSignature && workerState === 'loading') {
      return 'Preparing local shape index…';
    }
    if (currentSignature && matchResults) {
      const timing = lastMatchMs !== null ? ` in ${Math.round(lastMatchMs)} ms` : '';
      return `Showing ${visibleIcons.length} closest shape matches${timing}.`;
    }
    if (query.trim()) {
      return `Showing ${Math.min(visibleIcons.length, MAX_GALLERY_PREVIEW)} of ${textMatches.length} text matches.`;
    }
    return `Showing ${visibleIcons.length} of ${metadata?.count ?? 0} Lucide icons. Draw on the canvas or type to filter.`;
  });

  function pushToWorker(): void {
    if (!session) return;
    if (!currentSignature) {
      matchResults = null;
      lastMatchMs = null;
      session.update(null, []);
      return;
    }
    matchStartedAt = performance.now();
    session.update(
      currentSignature,
      textMatches.map((icon) => icon.id),
    );
  }

  function handleCanvasChange(signature: Float32Array | null): void {
    currentSignature = signature;
    if (!signature) {
      matchResults = null;
      lastMatchMs = null;
    }
    pushToWorker();
  }

  function handleQueryInput(value: string): void {
    query = value;
    pushToWorker();
  }

  onMount(() => {
    let active = true;
    void (async () => {
      try {
        const [rawMeta, rawManifest] = await Promise.all([
          import('$lib/data/icons.meta.json'),
          import('$lib/data/manifest.json'),
        ]);
        if (!active) return;
        const parsedMeta = parseMetadata(rawMeta.default);
        const parsedManifest = parseManifest(rawManifest.default);
        metadata = parsedMeta;
        manifest = parsedManifest;
        loadState = 'ready';

        const worker = new Worker(
          new URL('$lib/features/matching/worker/matching.worker.ts', import.meta.url),
          { type: 'module' },
        );
        session = createPrototypeSession(
          worker,
          {
            schemaVersion: parsedMeta.schemaVersion,
            datasetVersion: parsedMeta.datasetVersion,
            count: parsedMeta.count,
          },
          {
            ready: () => {
              if (!active) return;
              workerState = 'ready';
              pushToWorker();
            },
            results: (results) => {
              if (!active) return;
              lastMatchMs = matchStartedAt > 0 ? performance.now() - matchStartedAt : null;
              matchResults = results;
            },
            error: () => {
              if (!active) return;
              workerState = 'error';
            },
          },
        );
      } catch {
        if (!active) return;
        loadState = 'error';
      }
    })();

    return () => {
      active = false;
      session?.dispose();
      session = null;
    };
  });
</script>

<svelte:head>
  <title>Icon Draw Search — M2 Prototype</title>
  <meta
    name="description"
    content="M2 local draw-to-search prototype running Lucide shape matching in a Web Worker."
  />
</svelte:head>

<AppHeader badge="M2 · Local Shape Prototype">
  {#snippet nav()}
    {#if manifest}
      <span class="hidden text-xs text-muted md:inline">
        {manifest.count} Lucide icons · {manifest.version}
      </span>
    {/if}
    <a
      href={resolve('/')}
      class="inline-flex h-10 items-center rounded-lg px-2.5 text-sm font-medium text-accent transition hover:bg-accent-soft"
    >
      Main app
    </a>
  {/snippet}
</AppHeader>

<div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
  <main
    id="main-content"
    tabindex="-1"
    class="grid gap-6 md:grid-cols-[18.5rem_1fr] md:items-start lg:grid-cols-[21.5rem_1fr] lg:gap-8"
  >
    <section
      aria-labelledby="canvas-heading"
      class="space-y-4 rounded-panel border border-line bg-surface p-4 shadow-panel md:sticky md:top-20"
    >
      <h1 id="canvas-heading" class="text-xl font-semibold text-ink">Sketch an icon</h1>
      {#if canvasFailed}
        <p
          role="alert"
          class="rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm text-ink"
        >
          Canvas 2D could not be initialized in this browser. You can still search icons by text.
        </p>
      {:else}
        <CanvasBoard onchange={handleCanvasChange} onerror={() => (canvasFailed = true)} />
      {/if}
    </section>

    <section aria-labelledby="results-heading" class="min-w-0 space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div class="min-w-60 flex-1 space-y-1">
          <label for="icon-search" class="block text-sm font-medium text-ink">Search icons</label>
          <input
            id="icon-search"
            type="search"
            value={query}
            placeholder="Filter by name or tag (e.g. house, search, arrow)"
            class="min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted"
            oninput={(event) => handleQueryInput(event.currentTarget.value)}
          />
        </div>
        <p class="text-xs text-muted">
          Index status: <span class="font-medium text-ink">{workerState}</span>
        </p>
      </div>

      <h2 id="results-heading" class="sr-only">Matching icons</h2>
      <p role="status" aria-live="polite" class="text-sm text-muted">
        {statusText}
      </p>

      {#if loadState === 'ready' && visibleIcons.length === 0}
        <p class="rounded-panel border border-line bg-surface p-6 text-sm text-muted">
          No icons matched your current filter. Try clearing the search text or drawing a simpler
          shape.
        </p>
      {:else if visibleIcons.length > 0}
        <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          {#each visibleIcons as icon (icon.id)}
            <li
              class="flex flex-col items-center gap-2 rounded-panel border border-line bg-surface p-3 text-center shadow-panel"
            >
              <img
                src={`${base}/${icon.svgPath}`}
                alt=""
                width="32"
                height="32"
                class="h-8 w-8 dark:invert"
                loading="lazy"
              />
              <span class="w-full truncate text-xs font-medium text-ink" title={icon.name}>
                {icon.name}
              </span>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  </main>
</div>

<AppFooter />
