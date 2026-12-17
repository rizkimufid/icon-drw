<script lang="ts">
  import { resolve } from '$app/paths';
  import SectionHeading from '$lib/shared/components/SectionHeading.svelte';
</script>

<svelte:head>
  <title>Icon Draw Search — Foundation</title>
  <meta
    name="description"
    content="The foundation for an open-source icon gallery with local draw-to-search. Drawing and search are not available yet."
  />
</svelte:head>

<div class="mx-auto max-w-4xl px-6 py-10 sm:py-16">
  <header class="mb-12 flex flex-wrap items-center gap-3">
    <p class="text-lg font-semibold">Icon Draw Search</p>
    <p class="rounded-full bg-accent-soft px-3 py-1 text-sm font-medium text-accent">
      M1 · Foundation
    </p>
  </header>

  <main id="main-content" tabindex="-1" class="space-y-8">
    <div class="max-w-2xl space-y-4">
      <h1 class="text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
        An icon search, starting with a sketch.
      </h1>
      <p class="text-lg leading-relaxed text-muted">
        We’re building an open-source icon gallery that will let you find icons by drawing their
        shape. This is the foundation page, not a working search tool.
      </p>
    </div>

    <section
      aria-labelledby="project-status"
      class="space-y-5 rounded-panel border border-line bg-surface p-6 shadow-panel sm:p-8"
    >
      <SectionHeading id="project-status" title="What’s available now" />
      <p class="leading-relaxed text-muted">
        The application shell and initial data contracts are in place. Drawing, text search,
        matching, and icon downloads are not available yet. No icon collection is loaded.
      </p>
      <div class="border-t border-line pt-5">
        <h3 class="font-semibold">Planned next</h3>
        <ul class="mt-3 list-disc space-y-2 pl-5 text-muted">
          <li>Import Lucide icons with their source and license notices.</li>
          <li>
            Build and test local shape matching (<a
              href={resolve('/prototype')}
              class="font-medium text-accent underline"
            >
              open M2 prototype
            </a>).
          </li>
          <li>Add drawing controls, text filters, and an icon gallery.</li>
        </ul>
      </div>
    </section>

    <section aria-labelledby="local-first" class="space-y-3">
      <SectionHeading id="local-first" title="Designed to stay in your browser" />
      <p class="max-w-2xl leading-relaxed text-muted">
        The planned matching experience will process sketches locally, without uploading your
        drawings or requiring an account.
      </p>
    </section>
  </main>

  <footer class="mt-12 border-t border-line pt-6 text-sm text-muted">
    Application code is MIT licensed. Icon licenses will be provided with the imported collection.
  </footer>
</div>
