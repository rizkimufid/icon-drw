<script lang="ts">
  import SectionHeading from '$lib/shared/components/SectionHeading.svelte';
  import type { Source } from '../types';

  type Props = {
    sources: readonly Source[];
    datasetVersion?: string;
    iconCount?: number;
    loading?: boolean;
  };

  let { sources, datasetVersion, iconCount, loading = false }: Props = $props();
</script>

<section
  id="licenses"
  aria-labelledby="licenses-heading"
  class="space-y-4 border-t border-line pt-8"
>
  <SectionHeading id="licenses-heading" title="Licenses & Attribution" />
  <p class="max-w-3xl text-sm leading-relaxed text-muted">
    Application code is licensed under the MIT License. Icon assets retain their upstream
    open-source licenses and full notices inside each distributed SVG file.
    {#if iconCount !== undefined && datasetVersion}
      Imported dataset: <span class="font-medium text-ink">{iconCount} icons</span> (version
      <code class="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">
        {datasetVersion.slice(0, 12)}
      </code>).
    {/if}
  </p>

  {#if loading && sources.length === 0}
    <p class="text-sm text-muted">Loading icon set attribution…</p>
  {:else if sources.length > 0}
    <div class="grid gap-4 md:grid-cols-2">
      {#each sources as source (source.set)}
        <article
          class="space-y-3 rounded-panel border border-line bg-surface p-4 shadow-panel sm:p-5"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-base font-semibold text-ink">Icon set: {source.set}</h3>
            <!-- eslint-disable svelte/no-navigation-without-resolve -->
            <a
              href={source.repository}
              target="_blank"
              rel="noopener noreferrer"
              referrerpolicy="no-referrer"
              class="text-xs font-medium text-accent hover:underline"
            >
              Upstream repository
            </a>
            <!-- eslint-enable svelte/no-navigation-without-resolve -->
          </div>
          <p class="text-xs break-all text-muted">
            Pinned commit:
            <code class="rounded bg-surface-subtle px-1.5 py-0.5 text-ink">
              {source.sourceVersion}
            </code>
          </p>
          <div class="space-y-2">
            {#each Object.entries(source.notices) as [id, notice] (id)}
              <details class="rounded-xl border border-line bg-surface-subtle/60 p-3 text-xs">
                <summary class="cursor-pointer font-medium text-ink">
                  {notice.identifier} ({id})
                </summary>
                <pre class="mt-2 font-sans whitespace-pre-wrap text-muted">{notice.text}</pre>
              </details>
            {/each}
          </div>
        </article>
      {/each}
    </div>
  {/if}
</section>
