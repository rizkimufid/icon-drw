<script lang="ts">
  import { base, resolve } from '$app/paths';
  import { onMount } from 'svelte';
  import { CanvasBoard } from '$lib/features/canvas';
  import {
    copyIconSvg,
    downloadIconSvg,
    IconDetailModal,
    IconGrid,
    LicensesSection,
    type IconMeta,
    type IconStyle,
    type Metadata,
  } from '$lib/features/icons';
  import {
    createMatchingSession,
    createMatchingWorker,
    parseManifest,
    parseMetadata,
    type Manifest,
    type MatchingSession,
    type MatchResult,
  } from '$lib/features/matching';
  import { FilterBar, searchIcons, SearchBar } from '$lib/features/search';

  const GALLERY_PAGE_SIZE = 40;
  const SHAPE_LIMIT = 20;

  let metadataState = $state<'loading' | 'ready' | 'error'>('loading');
  let indexState = $state<'loading' | 'ready' | 'error'>('loading');
  let indexErrorCode = $state<'INIT' | 'INDEX' | 'MATCH' | null>(null);
  let canvasFailed = $state(false);
  let isMatching = $state(false);

  let metadata = $state<Metadata | null>(null);
  let manifest = $state<Manifest | null>(null);
  let query = $state('');
  let selectedSet = $state('');
  let selectedStyle = $state('');
  let galleryLimit = $state(GALLERY_PAGE_SIZE);

  let currentSignature = $state<Float32Array | null>(null);
  let matchResults = $state<MatchResult[] | null>(null);

  let selectedIcon = $state<IconMeta | null>(null);
  let modalTrigger = $state<HTMLElement | null>(null);
  let actionStatus = $state<{
    kind: 'info' | 'error';
    message: string;
    fallbackIcon?: IconMeta;
    fallbackSvg?: string;
    retryAction?: { type: 'copy' | 'download'; icon: IconMeta };
  } | null>(null);

  let session: MatchingSession | null = null;
  let isMounted = true;

  const availableSets = $derived(metadata ? metadata.sources.map((source) => source.set) : []);
  const availableStyles = $derived.by((): IconStyle[] => {
    if (!metadata) return [];
    const styles: IconStyle[] = [];
    for (const icon of metadata.icons) {
      if (icon.style && !styles.includes(icon.style)) styles.push(icon.style);
    }
    return styles;
  });

  const iconById = $derived.by(() => {
    const lookup: Record<string, IconMeta> = {};
    if (!metadata) return lookup;
    for (const icon of metadata.icons) lookup[icon.id] = icon;
    return lookup;
  });

  const filteredIcons = $derived.by(() => {
    if (!metadata) return [];
    const filters: { set?: string; style?: string } = {};
    if (selectedSet) filters.set = selectedSet;
    if (selectedStyle) filters.style = selectedStyle;
    return searchIcons(metadata.icons, query, filters);
  });

  const isSketchMode = $derived(currentSignature !== null && indexState === 'ready');

  const visibleIcons = $derived.by((): IconMeta[] => {
    if (!metadata) return [];
    if (isSketchMode && matchResults) {
      const resolved: IconMeta[] = [];
      for (const item of matchResults.slice(0, SHAPE_LIMIT)) {
        const icon = iconById[item.iconId];
        if (icon) resolved.push(icon);
      }
      return resolved;
    }
    return filteredIcons.slice(0, galleryLimit);
  });

  const hasMoreGallery = $derived(!isSketchMode && filteredIcons.length > visibleIcons.length);
  const hasActiveFilters = $derived(Boolean(query.trim() || selectedSet || selectedStyle));

  const statusMessage = $derived.by(() => {
    if (metadataState === 'loading') return 'Loading icon collection…';
    if (metadataState === 'error') {
      return 'Could not load icon metadata. Your sketch is preserved.';
    }
    if (currentSignature && indexState === 'error') {
      return `Shape index failed to load. Showing ${filteredIcons.length} text search results only.`;
    }
    if (currentSignature && indexState === 'loading') {
      return 'Loading shape index for local matching…';
    }
    if (isSketchMode && isMatching) {
      return 'Matching sketch locally…';
    }
    if (isSketchMode && matchResults) {
      if (visibleIcons.length === 0) {
        return 'No shape matches found for the current filters.';
      }
      return `Showing ${visibleIcons.length} closest shape matches.`;
    }
    if (hasActiveFilters) {
      return `Showing ${visibleIcons.length} of ${filteredIcons.length} matching icons.`;
    }
    return `Showing ${visibleIcons.length} of ${metadata?.count ?? 0} icons. Draw an icon to search or filter by keyword.`;
  });

  function syncMatchingSession(): void {
    if (!session) return;
    if (!currentSignature) {
      isMatching = false;
      matchResults = null;
      session.update(null, []);
      return;
    }
    session.update(
      currentSignature,
      filteredIcons.map((icon) => icon.id),
    );
  }

  function startMatchingWorker(loadedMeta: Metadata): void {
    session?.dispose();
    session = null;
    indexState = 'loading';
    indexErrorCode = null;
    isMatching = false;

    try {
      const worker = createMatchingWorker();
      session = createMatchingSession(
        worker,
        {
          schemaVersion: loadedMeta.schemaVersion,
          datasetVersion: loadedMeta.datasetVersion,
          count: loadedMeta.count,
        },
        {
          ready: () => {
            if (!isMounted) return;
            indexState = 'ready';
            indexErrorCode = null;
            syncMatchingSession();
          },
          matching: () => {
            if (!isMounted) return;
            isMatching = true;
          },
          results: (results) => {
            if (!isMounted) return;
            isMatching = false;
            matchResults = results;
          },
          error: (code) => {
            if (!isMounted) return;
            isMatching = false;
            indexState = 'error';
            indexErrorCode = code;
          },
        },
      );
    } catch {
      indexState = 'error';
      indexErrorCode = 'INIT';
    }
  }

  async function loadCollection(): Promise<void> {
    metadataState = 'loading';
    try {
      const [rawMeta, rawManifest] = await Promise.all([
        import('$lib/data/icons.meta.json'),
        import('$lib/data/manifest.json'),
      ]);
      if (!isMounted) return;
      const parsedMeta = parseMetadata(rawMeta.default);
      const parsedManifest = parseManifest(rawManifest.default);
      metadata = parsedMeta;
      manifest = parsedManifest;
      metadataState = 'ready';
      startMatchingWorker(parsedMeta);
    } catch {
      if (!isMounted) return;
      metadataState = 'error';
    }
  }

  function handleCanvasChange(signature: Float32Array | null): void {
    currentSignature = signature;
    if (!signature) {
      matchResults = null;
      isMatching = false;
    }
    syncMatchingSession();
  }

  function handleQueryInput(value: string): void {
    query = value;
    galleryLimit = GALLERY_PAGE_SIZE;
    syncMatchingSession();
  }

  function handleSetChange(value: string): void {
    selectedSet = value;
    galleryLimit = GALLERY_PAGE_SIZE;
    syncMatchingSession();
  }

  function handleStyleChange(value: string): void {
    selectedStyle = value;
    galleryLimit = GALLERY_PAGE_SIZE;
    syncMatchingSession();
  }

  function resetFilters(): void {
    query = '';
    selectedSet = '';
    selectedStyle = '';
    galleryLimit = GALLERY_PAGE_SIZE;
    syncMatchingSession();
  }

  function openDetails(icon: IconMeta, trigger: HTMLElement): void {
    modalTrigger = trigger;
    selectedIcon = icon;
    actionStatus = null;
  }

  function closeDetails(): void {
    selectedIcon = null;
  }

  async function handleCopy(icon: IconMeta): Promise<void> {
    const result = await copyIconSvg(icon, base);
    if (!isMounted) return;
    if (result.ok) {
      actionStatus = { kind: 'info', message: `Copied SVG for ${icon.name}.` };
      return;
    }
    if (result.code === 'CLIPBOARD_DENIED') {
      actionStatus = {
        kind: 'error',
        message: `Clipboard access was denied for ${icon.name}. You can download the SVG instead.`,
        fallbackIcon: icon,
        ...(result.svg !== undefined ? { fallbackSvg: result.svg } : {}),
      };
      return;
    }
    actionStatus = {
      kind: 'error',
      message: `Could not load SVG for ${icon.name}. Results were preserved.`,
      retryAction: { type: 'copy', icon },
    };
  }

  async function handleDownload(icon: IconMeta, prefetchedSvg?: string): Promise<void> {
    const result = await downloadIconSvg(icon, base, prefetchedSvg);
    if (!isMounted) return;
    if (result.ok) {
      actionStatus = {
        kind: 'info',
        message: `Downloaded ${icon.set}-${icon.name}.svg.`,
      };
      return;
    }
    actionStatus = {
      kind: 'error',
      message: `Could not download SVG for ${icon.name}. Results were preserved.`,
      retryAction: { type: 'download', icon },
    };
  }

  onMount(() => {
    isMounted = true;
    void loadCollection();
    return () => {
      isMounted = false;
      session?.dispose();
      session = null;
    };
  });
</script>

<svelte:head>
  <title>Icon Draw Search — Open-Source Icon Search</title>
  <meta
    name="description"
    content="Search open-source Lucide icons by drawing a shape on the canvas or filtering by keyword. All sketch matching runs locally in your browser."
  />
</svelte:head>

<div class="mx-auto max-w-6xl px-6 py-8">
  <header class="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
    <div class="flex flex-wrap items-center gap-3">
      <a href={resolve('/')} class="text-xl font-semibold tracking-tight text-ink">
        Icon Draw Search
      </a>
      {#if manifest}
        <span class="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
          {manifest.count} Lucide icons
        </span>
      {/if}
    </div>
    <nav aria-label="Primary navigation" class="flex items-center gap-4 text-sm font-medium">
      <a href="#licenses" class="text-muted hover:text-ink hover:underline">Attribution</a>
      <a href={resolve('/licenses')} class="text-accent hover:underline">Licenses</a>
    </nav>
  </header>

  <main id="main-content" tabindex="-1" class="space-y-10">
    <div class="grid gap-8 lg:grid-cols-[21rem_1fr]">
      <section aria-labelledby="canvas-heading" class="space-y-4">
        <div class="space-y-1">
          <h1 id="canvas-heading" class="text-xl font-semibold text-ink">Draw an icon</h1>
          <p class="text-sm text-muted">
            Sketch a shape locally or combine it with text and set filters.
          </p>
        </div>

        {#if canvasFailed}
          <div
            role="alert"
            class="rounded-panel border border-line bg-surface p-4 text-sm text-ink"
          >
            Canvas 2D could not be initialized in this browser. You can still browse and search
            icons by keyword.
          </div>
        {:else}
          <CanvasBoard onchange={handleCanvasChange} onerror={() => (canvasFailed = true)} />
        {/if}
      </section>

      <section aria-labelledby="results-heading" class="space-y-4">
        <h2 id="results-heading" class="sr-only">Search and icon results</h2>

        <div class="flex flex-wrap items-end gap-3">
          <SearchBar
            value={query}
            oninput={handleQueryInput}
            onclear={() => handleQueryInput('')}
          />
          <FilterBar
            sets={availableSets}
            styles={availableStyles}
            {selectedSet}
            {selectedStyle}
            onsetchange={handleSetChange}
            onstylechange={handleStyleChange}
          />
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2">
          <p role="status" aria-live="polite" class="text-sm text-muted">
            {statusMessage}
          </p>
          {#if metadataState === 'error'}
            <button
              type="button"
              class="rounded border border-line bg-surface px-3 py-1.5 text-xs font-medium text-accent hover:bg-page"
              onclick={() => void loadCollection()}
            >
              Retry loading icons
            </button>
          {:else if indexState === 'error' && metadata}
            <button
              type="button"
              class="rounded border border-line bg-surface px-3 py-1.5 text-xs font-medium text-accent hover:bg-page"
              onclick={() => metadata && startMatchingWorker(metadata)}
            >
              Reload index
            </button>
          {/if}
        </div>

        {#if indexState === 'error' && indexErrorCode === 'INDEX'}
          <p role="alert" class="rounded border border-line bg-surface p-3 text-sm text-ink">
            The shape index version or integrity check did not match. Text search and gallery remain
            available.
          </p>
        {/if}

        {#if actionStatus}
          <div
            role={actionStatus.kind === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            class="flex flex-wrap items-center justify-between gap-3 rounded border border-line bg-surface px-4 py-2.5 text-sm text-ink"
          >
            <span>{actionStatus.message}</span>
            {#if actionStatus.fallbackIcon}
              <button
                type="button"
                class="rounded border border-line bg-page px-3 py-1 text-xs font-medium text-accent hover:bg-surface"
                onclick={() =>
                  actionStatus?.fallbackIcon &&
                  void handleDownload(actionStatus.fallbackIcon, actionStatus.fallbackSvg)}
              >
                Download SVG
              </button>
            {:else if actionStatus.retryAction}
              <button
                type="button"
                class="rounded border border-line bg-page px-3 py-1 text-xs font-medium text-accent hover:bg-surface"
                onclick={() => {
                  const retry = actionStatus?.retryAction;
                  if (!retry) return;
                  if (retry.type === 'copy') void handleCopy(retry.icon);
                  else void handleDownload(retry.icon);
                }}
              >
                Retry
              </button>
            {/if}
          </div>
        {/if}

        {#if metadataState === 'ready' && visibleIcons.length === 0}
          <div class="space-y-3 rounded-panel border border-line bg-surface p-6 text-sm text-muted">
            <p>No icons matched your current filters or sketch.</p>
            {#if hasActiveFilters}
              <button
                type="button"
                class="rounded border border-line bg-page px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface"
                onclick={resetFilters}
              >
                Reset filters
              </button>
            {/if}
          </div>
        {:else if visibleIcons.length > 0}
          <IconGrid
            icons={visibleIcons}
            totalCount={isSketchMode ? visibleIcons.length : filteredIcons.length}
            hasMore={hasMoreGallery}
            ondetails={openDetails}
            oncopy={(icon) => void handleCopy(icon)}
            ondownload={(icon) => void handleDownload(icon)}
            onloadmore={() => (galleryLimit += GALLERY_PAGE_SIZE)}
          />
        {/if}
      </section>
    </div>

    <LicensesSection
      sources={metadata?.sources ?? []}
      loading={metadataState === 'loading'}
      {...metadata ? { datasetVersion: metadata.datasetVersion, iconCount: metadata.count } : {}}
    />
  </main>
</div>

<IconDetailModal
  icon={selectedIcon}
  sources={metadata?.sources ?? []}
  triggerElement={modalTrigger}
  actionError={actionStatus?.kind === 'error' ? actionStatus.message : null}
  canFallbackDownload={Boolean(actionStatus?.fallbackIcon)}
  onclose={closeDetails}
  oncopy={(icon) => void handleCopy(icon)}
  ondownload={(icon) =>
    void handleDownload(
      icon,
      actionStatus?.fallbackIcon?.id === icon.id ? actionStatus.fallbackSvg : undefined,
    )}
/>
