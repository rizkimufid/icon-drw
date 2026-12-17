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
    class="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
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
      class="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-line bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-elevated sm:rounded-panel sm:p-6"
    >
      <div class="flex items-start justify-between gap-4 border-b border-line pb-4">
        <div class="flex min-w-0 items-center gap-3.5 sm:gap-4">
          <div
            class="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface-subtle sm:h-20 sm:w-20"
          >
            <img
              src={joinBaseAssetUrl(base, icon.svgPath)}
              alt=""
              width="40"
              height="40"
              class="h-9 w-9 sm:h-10 sm:w-10 dark:invert"
            />
          </div>
          <div class="min-w-0">
            <h2 id="icon-detail-title" class="truncate text-lg font-semibold text-ink sm:text-xl">
              {icon.name}
            </h2>
            <p class="mt-0.5 text-sm text-muted">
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
          class="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-subtle px-3 text-sm font-medium text-ink transition hover:bg-page"
          aria-label="Close icon details"
          onclick={onclose}
        >
          Close
        </button>
      </div>

      <div class="mt-4 space-y-5">
        <div class="flex flex-wrap gap-2.5">
          <button
            type="button"
            class="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:opacity-95 sm:flex-initial"
            onclick={() => oncopy(icon)}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              class="h-4 w-4 shrink-0"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
            </svg>
            <span>Copy SVG</span>
          </button>
          <button
            type="button"
            class="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:border-line-strong hover:bg-surface-subtle sm:flex-initial"
            onclick={() => ondownload(icon)}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              class="h-4 w-4 shrink-0"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" x2="12" y1="15" y2="3" />
            </svg>
            <span>Download SVG</span>
          </button>
          <!-- eslint-disable svelte/no-navigation-without-resolve -->
          <a
            href={icon.source}
            target="_blank"
            rel="noopener noreferrer"
            referrerpolicy="no-referrer"
            class="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 py-2 text-sm font-medium text-accent transition hover:border-line-strong hover:bg-surface-subtle sm:w-auto"
          >
            <span>View source</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              class="h-3.5 w-3.5 shrink-0"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M15 3h6v6" />
              <path d="M10 14 21 3" />
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            </svg>
          </a>
          <!-- eslint-enable svelte/no-navigation-without-resolve -->
        </div>

        {#if actionError}
          <div
            role="alert"
            class="rounded-xl border border-danger/30 bg-danger-soft p-3.5 text-sm text-ink"
          >
            <p>{actionError}</p>
            {#if canFallbackDownload}
              <button
                type="button"
                class="mt-2.5 min-h-10 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-accent transition hover:bg-surface-subtle"
                onclick={() => ondownload(icon)}
              >
                Download SVG instead
              </button>
            {/if}
          </div>
        {/if}

        {#if icon.tags.length > 0}
          <div>
            <h3 class="text-xs font-semibold tracking-wide text-muted uppercase">Tags</h3>
            <ul class="mt-2 flex flex-wrap gap-1.5">
              {#each icon.tags as tag (tag)}
                <li class="rounded-lg bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted">
                  {tag}
                </li>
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
            <a href={resolve('/licenses')} class="text-xs font-medium text-accent hover:underline">
              All licenses & attribution
            </a>
          </div>
          {#if resolved.source}
            <p class="mt-1 text-xs text-muted">
              Pinned revision: <code class="rounded bg-surface-subtle px-1.5 py-0.5 text-ink">
                {resolved.source.sourceVersion.slice(0, 12)}
              </code>
            </p>
          {/if}
          <div class="mt-2.5 space-y-2">
            {#each resolved.notices as notice (notice.id)}
              <details class="rounded-xl border border-line bg-surface-subtle/60 p-3 text-xs">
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
