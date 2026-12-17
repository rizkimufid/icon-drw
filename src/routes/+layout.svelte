<script lang="ts">
  import type { Snippet } from 'svelte';

  import '../app.css';

  type Props = {
    children: Snippet;
  };

  let { children }: Props = $props();
</script>

<a
  href="#main-content"
  class="sr-only fixed top-4 left-4 z-50 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-medium text-accent shadow-elevated focus:not-sr-only"
>
  Skip to content
</a>

{@render children()}
