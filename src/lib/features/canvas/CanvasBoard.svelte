<script lang="ts">
  import { onMount } from 'svelte';
  import { cn } from '$lib/shared/lib/cn';
  import {
    getCurrentResolvedTheme,
    subscribeTheme,
    type ResolvedTheme,
  } from '$lib/shared/lib/theme';
  import { createDrawingHistory, paintDrawing, rasterizeDrawing } from './drawing';
  import type { StrokePoint } from './types';

  let {
    onchange,
    onerror,
  }: { onchange: (signature: Float32Array | null) => void; onerror: () => void } = $props();
  const history = createDrawingHistory();
  let canvas: HTMLCanvasElement;
  let brush = $state(3);
  let canUndo = $state(false);
  let hasDrawing = $state(false);
  let pointer = $state<number | null>(null);
  let resolvedTheme = $state<ResolvedTheme>('light');
  let segments: StrokePoint[][] = [];
  let width = 3;
  let outside = false;

  const strokeInk = $derived(resolvedTheme === 'dark' ? '#f8fafc' : '#0f172a');

  function redraw(): void {
    const context = canvas.getContext('2d');
    if (!context) {
      onerror();
      return;
    }
    const drawing = history.drawing();
    paintDrawing(
      context,
      {
        ...drawing,
        strokes:
          pointer === null ? drawing.strokes : [...drawing.strokes, { brushSize: width, segments }],
      },
      canvas.width,
      strokeInk,
    );
  }
  function publish(): void {
    canUndo = history.canUndo();
    hasDrawing = history.drawing().strokes.length > 0;
    redraw();
    try {
      onchange(rasterizeDrawing(history.drawing()));
    } catch {
      onerror();
    }
  }
  function point(event: PointerEvent): void {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) * 320) / rect.width;
    const y = ((event.clientY - rect.top) * 320) / rect.height;
    if (x < 0 || y < 0 || x > 320 || y > 320) {
      outside = true;
      return;
    }
    if (outside || segments.length === 0) segments.push([]);
    outside = false;
    segments.at(-1)?.push({ x, y });
  }
  function start(event: PointerEvent): void {
    if (pointer !== null || !event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointer = event.pointerId;
    segments = [];
    outside = false;
    width = brush;
    // Keep committed sketch results visible between strokes; clear only if canvas is empty.
    if (!history.drawing().strokes.length) onchange(null);
    point(event);
    redraw();
  }
  function move(event: PointerEvent): void {
    if (pointer !== event.pointerId) return;
    point(event);
    redraw();
  }
  function finish(event: PointerEvent, cancelled = false): void {
    if (pointer !== event.pointerId) return;
    if (!cancelled) {
      point(event);
      if (segments.some((segment) => segment.length)) history.add({ brushSize: width, segments });
    }
    pointer = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    segments = [];
    publish();
  }
  function action(kind: 'clear' | 'undo'): void {
    if (pointer !== null) {
      const captured = pointer;
      pointer = null;
      if (canvas.hasPointerCapture(captured)) canvas.releasePointerCapture(captured);
      segments = [];
    }
    history[kind]();
    publish();
  }
  function stepBrush(delta: number): void {
    brush = Math.min(12, Math.max(1, brush + delta));
  }

  onMount(() => {
    resolvedTheme = getCurrentResolvedTheme();
    const unsubscribeTheme = subscribeTheme((nextTheme) => {
      resolvedTheme = nextTheme;
      redraw();
    });
    const resize = (): void => {
      canvas.width = canvas.height = Math.max(
        1,
        Math.round(canvas.getBoundingClientRect().width * window.devicePixelRatio),
      );
      redraw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener('resize', resize);
    resize();
    return () => {
      unsubscribeTheme();
      observer.disconnect();
      window.removeEventListener('resize', resize);
    };
  });
</script>

<div class="space-y-4">
  <div
    class={cn(
      'canvas-grid-bg relative mx-auto aspect-square w-full max-w-[17.5rem] overflow-hidden rounded-xl border transition sm:max-w-80',
      pointer !== null ? 'border-accent ring-2 ring-accent/25' : 'border-line',
    )}
  >
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-line/60"
    ></div>
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-line/60"
    ></div>

    <canvas
      bind:this={canvas}
      width="320"
      height="320"
      class="relative z-10 aspect-square h-full w-full cursor-crosshair touch-none bg-transparent"
      aria-label="Drawing canvas. Use mouse or touch, or search by text instead."
      onpointerdown={start}
      onpointermove={move}
      onpointerup={(event) => finish(event)}
      onpointercancel={(event) => finish(event, true)}
      onlostpointercapture={(event) => finish(event, true)}
    ></canvas>

    {#if !hasDrawing && pointer === null}
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 p-6 text-center"
      >
        <div
          class="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface/85 text-muted shadow-xs"
        >
          <svg
            viewBox="0 0 24 24"
            class="h-4 w-4"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </div>
        <p class="text-sm font-medium text-ink">Draw an icon to search</p>
        <p class="text-xs text-muted">Use mouse, touch, or stylus</p>
      </div>
    {/if}
  </div>

  <div class="space-y-2 rounded-xl border border-line bg-surface-subtle/60 p-3">
    <div class="flex items-center justify-between gap-2">
      <label class="text-sm font-medium text-ink" for="brush">Brush size: {brush} px</label>
      <span
        aria-hidden="true"
        class="flex h-6 w-6 items-center justify-center rounded-md border border-line bg-surface"
      >
        <span
          class="rounded-full bg-ink"
          style={`width: ${Math.max(2, brush + 2)}px; height: ${Math.max(2, brush + 2)}px;`}
        ></span>
      </span>
    </div>
    <div class="flex items-center gap-2">
      <button
        type="button"
        class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-base font-semibold text-ink transition hover:bg-page disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Decrease brush size"
        disabled={brush <= 1}
        onclick={() => stepBrush(-1)}
      >
        −
      </button>
      <input
        id="brush"
        type="range"
        min="1"
        max="12"
        step="1"
        class="h-10 w-full cursor-pointer accent-accent"
        bind:value={brush}
      />
      <button
        type="button"
        class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-base font-semibold text-ink transition hover:bg-page disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Increase brush size"
        disabled={brush >= 12}
        onclick={() => stepBrush(1)}
      >
        +
      </button>
    </div>
  </div>

  <div class="grid grid-cols-2 gap-2.5">
    <button
      type="button"
      class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:border-line-strong hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-45"
      disabled={!canUndo}
      onclick={() => action('undo')}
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
        <path d="M3 7v6h6" />
        <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
      </svg>
      <span>Undo</span>
    </button>
    <button
      type="button"
      class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:border-line-strong hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-45"
      disabled={!hasDrawing}
      onclick={() => action('clear')}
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
        <path d="M3 6h18" />
        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      </svg>
      <span>Clear</span>
    </button>
  </div>

  <p class="text-xs leading-relaxed text-muted">
    Up to 30 undo actions, including clear. Drawings stay in memory and are never uploaded.
  </p>
</div>
