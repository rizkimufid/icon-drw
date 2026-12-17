<script lang="ts">
  import { base, resolve } from '$app/paths';
  import { onMount, tick } from 'svelte';
  import { joinBaseAssetUrl, resolveIconNotices } from '../lib/iconActions';
  import type { IconMeta, Source } from '../types';

  type Props = {
    icon: IconMeta | null;
    sources: readonly Source[];
    triggerElement: HTMLElement | null;
    actionError?: string | null;
    canFallbackDownload?: boolean;
    onclose: () => void;
    oncopy: (icon: IconMeta) => void;
    ondownload: (icon: IconMeta) => void;
  };

  let {
    icon,
    sources,
    triggerElement,
    actionError = null,
    canFallbackDownload = false,
    onclose,
    oncopy,
    ondownload,
  }: Props = $props();

  let dialogElement = $state<HTMLDivElement | null>(null);
  let closeButton = $state<HTMLButtonElement | null>(null);
  let previousIcon: IconMeta | null = null;
  let savedTrigger: HTMLElement | null = null;

  const resolved = $derived(icon ? resolveIconNotices(icon, sources) : null);

  function getFocusableElements(container: HTMLElement): HTMLElement[] {
    const nodes = container.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    return Array.from(nodes).filter((node) => !node.hasAttribute('hidden'));
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (!icon) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      onclose();
      return;
    }
    if (event.key !== 'Tab' || !dialogElement) return;
    const focusables = getFocusableElements(dialogElement);
    if (focusables.length === 0) {
      event.preventDefault();
      dialogElement.focus();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!first || !last) return;

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  $effect(() => {
    if (icon && icon !== previousIcon) {
      savedTrigger = triggerElement;
      previousIcon = icon;
      void tick().then(() => {
        closeButton?.focus();
      });
    } else if (!icon && previousIcon) {
      previousIcon = null;
      const target = savedTrigger;
      savedTrigger = null;
      void tick().then(() => {
        target?.focus();
      });
    }
  });

  onMount(() => {
    window.addEventListener('keydown', handleKeydown);
    return () => {
      window.removeEventListener('keydown', handleKeydown);
    };
  });
</script>

{#if icon && resolved}
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
    role="presentation"
    onclick={(event) => {
      if (event.target === event.currentTarget) onclose();
    }}
  >
    <div
      bind:this={dialogElement}
      role="dialog"
      aria-modal="true"
      aria-labelledby="icon-detail-title"
      tabindex="-1"
      class="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-panel border border-line bg-surface p-6 shadow-panel"
    >
      <div class="flex items-start justify-between gap-4 border-b border-line pb-4">
        <div class="flex items-center gap-4">
          <div
            class="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-line bg-page"
          >
            <img
              src={joinBaseAssetUrl(base, icon.svgPath)}
              alt=""
              width="40"
              height="40"
              class="h-10 w-10"
            />
          </div>
          <div>
            <h2 id="icon-detail-title" class="text-xl font-semibold text-ink">{icon.name}</h2>
            <p class="text-sm text-muted">
              Set: <span class="font-medium text-ink">{icon.set}</span>
              {#if icon.style}
                · Style: <span class="font-medium text-ink">{icon.style}</span>
              {/if}
            </p>
          </div>
        </div>
        <button
          bind:this={closeButton}
          type="button"
          class="rounded border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-page"
          aria-label="Close icon details"
          onclick={onclose}
        >
          Close
        </button>
      </div>

      <div class="mt-4 space-y-4">
        <div class="flex flex-wrap gap-3">
          <button
            type="button"
            class="rounded bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-95"
            onclick={() => oncopy(icon)}
          >
            Copy SVG
          </button>
          <button
            type="button"
            class="rounded border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-page"
            onclick={() => ondownload(icon)}
          >
            Download SVG
          </button>
          <!-- eslint-disable svelte/no-navigation-without-resolve -->
          <a
            href={icon.source}
            target="_blank"
            rel="noopener noreferrer"
            referrerpolicy="no-referrer"
            class="inline-flex items-center rounded border border-line bg-surface px-4 py-2 text-sm font-medium text-accent hover:bg-page"
          >
            View source
          </a>
          <!-- eslint-enable svelte/no-navigation-without-resolve -->
        </div>

        {#if actionError}
          <div role="alert" class="rounded border border-line bg-page p-3 text-sm text-ink">
            <p>{actionError}</p>
            {#if canFallbackDownload}
              <button
                type="button"
                class="mt-2 rounded border border-line bg-surface px-3 py-1.5 text-xs font-medium text-accent hover:bg-page"
                onclick={() => ondownload(icon)}
              >
                Download SVG instead
              </button>
            {/if}
          </div>
        {/if}

        {#if icon.tags.length > 0}
          <div>
            <h3 class="text-sm font-semibold text-ink">Tags</h3>
            <ul class="mt-2 flex flex-wrap gap-1.5">
              {#each icon.tags as tag (tag)}
                <li class="rounded bg-page px-2 py-0.5 text-xs text-muted">{tag}</li>
              {/each}
            </ul>
          </div>
        {/if}

        <div class="border-t border-line pt-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-ink">
              Licenses ({resolved.notices.map((n) => n.identifier).join(' + ') ||
                icon.licenses.join(', ')})
            </h3>
            <a href={resolve('/licenses')} class="text-xs font-medium text-accent underline">
              All licenses & attribution
            </a>
          </div>
          {#if resolved.source}
            <p class="mt-1 text-xs text-muted">
              Pinned revision: <code class="rounded bg-page px-1 py-0.5">
                {resolved.source.sourceVersion.slice(0, 12)}
              </code>
            </p>
          {/if}
          <div class="mt-2 space-y-2">
            {#each resolved.notices as notice (notice.id)}
              <details class="rounded border border-line bg-page p-3 text-xs">
                <summary class="cursor-pointer font-medium text-ink">
                  {notice.identifier} ({notice.id})
                </summary>
                <pre class="mt-2 font-sans whitespace-pre-wrap text-muted">{notice.text}</pre>
              </details>
            {/each}
          </div>
        </div>
      </div>
    </div>
  </div>
{/if}
