<script lang="ts">
  import { resolve } from '$app/paths';
  import type { Snippet } from 'svelte';
  import ThemeToggle from './ThemeToggle.svelte';

  type Props = {
    badge?: string;
    nav?: Snippet;
  };

  let { badge, nav }: Props = $props();
</script>

<header class="sticky top-0 z-30 border-b border-line bg-page/90 backdrop-blur-md">
  <div
    class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8"
  >
    <div class="flex min-w-0 items-center gap-2.5 sm:gap-3">
      <a
        href={resolve('/')}
        class="group inline-flex min-h-10 items-center gap-2.5 rounded-lg text-base font-semibold tracking-tight text-ink sm:text-lg"
      >
        <span
          class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-solid text-white shadow-xs transition group-hover:opacity-95"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            class="h-4 w-4"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M12 19l7-7 3 3-7 7-3-3z" />
            <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
            <path d="M2 2l7.586 7.586" />
          </svg>
        </span>
        <span class="truncate">Icon Draw Search</span>
      </a>
      {#if badge}
        <span
          class="hidden rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent sm:inline-flex"
        >
          {badge}
        </span>
      {/if}
    </div>

    <div class="flex items-center gap-2 sm:gap-3">
      {#if nav}
        <nav aria-label="Primary navigation" class="flex items-center gap-1 sm:gap-2">
          {@render nav()}
        </nav>
      {/if}
      <ThemeToggle />
    </div>
  </div>
</header>
