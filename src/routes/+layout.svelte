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
  class="sr-only fixed top-4 left-4 z-10 rounded-lg bg-surface px-4 py-2 text-accent focus:not-sr-only"
>
  Skip to content
</a>

{@render children()}
