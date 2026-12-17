<script lang="ts">
  import { onMount } from 'svelte';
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
  let segments: StrokePoint[][] = [];
  let width = 3;
  let outside = false;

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
  onMount(() => {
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
      observer.disconnect();
      window.removeEventListener('resize', resize);
    };
  });
</script>

<div class="space-y-4">
  <div class="relative aspect-square w-full max-w-80">
    <canvas
      bind:this={canvas}
      width="320"
      height="320"
      class="aspect-square w-full touch-none rounded-panel border border-line bg-white shadow-panel"
      aria-label="Drawing canvas. Use mouse or touch, or search by text instead."
      onpointerdown={start}
      onpointermove={move}
      onpointerup={(event) => finish(event)}
      onpointercancel={(event) => finish(event, true)}
      onlostpointercapture={(event) => finish(event, true)}
    ></canvas>
    {#if !hasDrawing && pointer === null}
      <p
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-muted"
      >
        Draw an icon to search
      </p>
    {/if}
  </div>
  <div class="space-y-1">
    <label class="block text-sm font-medium" for="brush">Brush size: {brush} px</label>
    <input
      id="brush"
      type="range"
      min="1"
      max="12"
      step="1"
      class="w-full max-w-80 accent-accent"
      bind:value={brush}
    />
  </div>
  <div class="flex gap-3">
    <button
      type="button"
      class="rounded border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-page disabled:cursor-not-allowed disabled:opacity-50"
      disabled={!canUndo}
      onclick={() => action('undo')}
    >
      Undo
    </button>
    <button
      type="button"
      class="rounded border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-page disabled:cursor-not-allowed disabled:opacity-50"
      disabled={!hasDrawing}
      onclick={() => action('clear')}
    >
      Clear
    </button>
  </div>
  <p class="text-sm text-muted">
    Up to 30 undo actions, including clear. Drawings stay in memory and are never uploaded.
  </p>
</div>
