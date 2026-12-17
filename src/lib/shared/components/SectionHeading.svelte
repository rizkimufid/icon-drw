<script lang="ts">
  import { cn } from '$lib/shared/lib/cn';

  type Props = {
    id: string;
    title: string;
    class?: string;
  };

  let { id, title, class: className }: Props = $props();
</script>

<h2 {id} class={cn('text-xl font-semibold tracking-tight text-ink', className)}>{title}</h2>
