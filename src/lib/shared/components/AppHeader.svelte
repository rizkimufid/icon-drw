<script lang="ts">
  import { resolve } from '$app/paths';
  import type { Snippet } from 'svelte';
  import { GITHUB_REPO_URL } from '$lib/shared/lib/projectLinks';
  import ThemeToggle from './ThemeToggle.svelte';

  type Props = {
    badge?: string;
    nav?: Snippet;
  };

  let { badge, nav }: Props = $props();
</script>

<header class="sticky top-0 z-30 border-b border-line bg-page/90 backdrop-blur-md">
  <div
    class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:gap-3 sm:px-6 lg:px-8"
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

    <div class="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
      {#if nav}
        <nav aria-label="Primary navigation" class="flex items-center gap-1">
          {@render nav()}
        </nav>
      {/if}

      <!-- eslint-disable svelte/no-navigation-without-resolve -->
      <a
        href={GITHUB_REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        referrerpolicy="no-referrer"
        aria-label="Star Icon Draw Search on GitHub"
        class="group inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-medium text-ink shadow-xs transition hover:border-line-strong hover:bg-surface-subtle"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" class="h-4 w-4 shrink-0" fill="currentColor">
          <path
            fill-rule="evenodd"
            clip-rule="evenodd"
            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
          />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          class="h-3.5 w-3.5 shrink-0 text-amber-500 transition-transform group-hover:scale-110 group-hover:fill-amber-400 dark:text-amber-400"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polygon
            points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
          />
        </svg>
        <span class="hidden sm:inline">Star on GitHub</span>
        <span class="sm:hidden">Star</span>
      </a>
      <!-- eslint-enable svelte/no-navigation-without-resolve -->

      <ThemeToggle />
    </div>
  </div>
</header>
