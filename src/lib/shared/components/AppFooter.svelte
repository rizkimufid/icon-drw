<script lang="ts">
  import { resolve } from '$app/paths';
  import {
    GITHUB_AUTHOR_NAME,
    GITHUB_AUTHOR_URL,
    GITHUB_ISSUES_URL,
    GITHUB_LICENSE_URL,
    GITHUB_REPO_SLUG,
    GITHUB_REPO_URL,
  } from '$lib/shared/lib/projectLinks';
</script>

<footer class="mt-12 border-t border-line bg-surface/60">
  <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <div class="flex flex-col justify-between gap-6 md:flex-row md:items-center">
      <div class="space-y-2">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-sm font-semibold text-ink">Icon Draw Search</span>
          <span class="rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-muted">
            Open Source · MIT
          </span>
        </div>
        <p class="max-w-xl text-xs leading-relaxed text-muted sm:text-sm">
          Client-side draw-to-search icon gallery built with SvelteKit and local shape matching.
          Drawings stay in browser memory — no uploads, no tracking, no telemetry.
        </p>
      </div>

      <div class="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <!-- eslint-disable svelte/no-navigation-without-resolve -->
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          referrerpolicy="no-referrer"
          class="group inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink shadow-xs transition hover:border-line-strong hover:bg-surface-subtle sm:text-sm"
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
            class="h-4 w-4 shrink-0 text-amber-500 transition-transform group-hover:scale-110 group-hover:fill-amber-400 dark:text-amber-400"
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
          <span>Star {GITHUB_REPO_SLUG}</span>
        </a>
        <!-- eslint-enable svelte/no-navigation-without-resolve -->
      </div>
    </div>

    <div
      class="mt-6 flex flex-col justify-between gap-3 border-t border-line pt-5 text-xs text-muted sm:flex-row sm:items-center"
    >
      <p>
        Created by
        <!-- eslint-disable svelte/no-navigation-without-resolve -->
        <a
          href={GITHUB_AUTHOR_URL}
          target="_blank"
          rel="noopener noreferrer"
          referrerpolicy="no-referrer"
          class="font-semibold text-ink hover:text-accent hover:underline"
        >
          @{GITHUB_AUTHOR_NAME}
        </a>
        <!-- eslint-enable svelte/no-navigation-without-resolve -->
        · © 2026 {GITHUB_AUTHOR_NAME}
      </p>

      <nav aria-label="Footer navigation" class="flex flex-wrap items-center gap-x-5 gap-y-2">
        <!-- eslint-disable svelte/no-navigation-without-resolve -->
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          referrerpolicy="no-referrer"
          class="hover:text-ink hover:underline"
        >
          GitHub Repository
        </a>
        <a
          href={GITHUB_ISSUES_URL}
          target="_blank"
          rel="noopener noreferrer"
          referrerpolicy="no-referrer"
          class="hover:text-ink hover:underline"
        >
          Issues & Feedback
        </a>
        <a
          href={GITHUB_LICENSE_URL}
          target="_blank"
          rel="noopener noreferrer"
          referrerpolicy="no-referrer"
          class="hover:text-ink hover:underline"
        >
          MIT License
        </a>
        <!-- eslint-enable svelte/no-navigation-without-resolve -->
        <a href={resolve('/licenses')} class="hover:text-ink hover:underline">
          Icon Licenses & Attribution
        </a>
      </nav>
    </div>
  </div>
</footer>
