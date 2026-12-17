<script lang="ts">
  import { onMount } from 'svelte';
  import {
    applyTheme,
    readStoredTheme,
    subscribeTheme,
    watchSystemTheme,
    type ThemePreference,
  } from '$lib/shared/lib/theme';
  import { cn } from '$lib/shared/lib/cn';

  const OPTIONS: readonly { value: ThemePreference; label: string }[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'system', label: 'System' },
  ];

  let preference = $state<ThemePreference>('system');

  function selectTheme(next: ThemePreference): void {
    preference = next;
    applyTheme(next);
  }

  onMount(() => {
    preference = readStoredTheme();
    applyTheme(preference, false);
    const unwatch = watchSystemTheme();
    const unsubscribe = subscribeTheme((_resolved, nextPref) => {
      preference = nextPref;
    });
    return () => {
      unwatch();
      unsubscribe();
    };
  });
</script>

<div
  role="group"
  aria-label="Color theme"
  class="inline-flex items-center rounded-xl border border-line bg-surface-subtle p-1 shadow-xs"
>
  {#each OPTIONS as option (option.value)}
    {@const isActive = preference === option.value}
    <button
      type="button"
      aria-pressed={isActive}
      aria-label={`${option.label} theme`}
      title={`${option.label} theme`}
      class={cn(
        'inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition',
        isActive ? 'bg-surface text-ink shadow-xs' : 'text-muted hover:text-ink',
      )}
      onclick={() => selectTheme(option.value)}
    >
      {#if option.value === 'light'}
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
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </svg>
      {:else if option.value === 'dark'}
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
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      {:else}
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
          <rect width="20" height="14" x="2" y="3" rx="2" />
          <path d="M8 21h8" />
          <path d="M12 17v4" />
        </svg>
      {/if}
      <span class="hidden sm:inline">{option.label}</span>
    </button>
  {/each}
</div>
