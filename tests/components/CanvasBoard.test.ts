// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import CanvasBoard from '../../src/lib/features/canvas/CanvasBoard.svelte';
import { createDrawingHistory } from '../../src/lib/features/canvas/drawing';

function mockCanvasEnvironment() {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );

  const imageData = new Uint8ClampedArray(128 * 128 * 4);
  for (let i = 0; i < 40; i++) {
    imageData[(10 * 128 + 10 + i) * 4 + 3] = 255;
  }

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    scale: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    getImageData: vi.fn(() => ({ data: imageData })),
  } as unknown as CanvasRenderingContext2D);

  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: 320,
    height: 320,
    right: 320,
    bottom: 320,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
  HTMLCanvasElement.prototype.setPointerCapture = vi.fn();
  HTMLCanvasElement.prototype.hasPointerCapture = vi.fn(() => true);
  HTMLCanvasElement.prototype.releasePointerCapture = vi.fn();
}

describe('drawing history and CanvasBoard', () => {
  beforeEach(() => {
    mockCanvasEnvironment();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('retains up to 30 undo actions including clear, dropping only the oldest on action 31', () => {
    const history = createDrawingHistory();
    for (let i = 1; i <= 31; i++) {
      history.add({ brushSize: 3, segments: [[{ x: i, y: i }]] });
    }
    expect(history.drawing().strokes).toHaveLength(31);
    history.clear();
    expect(history.drawing().strokes).toHaveLength(0);
    expect(history.canUndo()).toBe(true);

    // Undo clear restores all 31 strokes
    history.undo();
    expect(history.drawing().strokes).toHaveLength(31);

    // Remaining 29 undos walk back to stroke 2 (oldest action 0->1 was dropped at 31st action)
    let undos = 0;
    while (history.canUndo()) {
      history.undo();
      undos++;
    }
    expect(undos).toBe(29);
    expect(history.drawing().strokes).toHaveLength(2);
  });

  it('supports brush size 1-12 px (initial 3), drawing, clear, and undo after clear', async () => {
    const onchange = vi.fn();
    const onerror = vi.fn();
    const { container } = render(CanvasBoard, { props: { onchange, onerror } });

    const canvas = container.querySelector('canvas');
    if (!canvas) throw new Error('Expected canvas element');

    const slider = screen.getByLabelText(/Brush size: 3 px/) as HTMLInputElement;
    expect(slider.min).toBe('1');
    expect(slider.max).toBe('12');
    expect(slider.value).toBe('3');

    const undoBtn = screen.getByRole('button', { name: 'Undo' }) as HTMLButtonElement;
    const clearBtn = screen.getByRole('button', { name: 'Clear' }) as HTMLButtonElement;
    expect(undoBtn.disabled).toBe(true);
    expect(clearBtn.disabled).toBe(true);

    const pointerEvent = (type: string, clientX: number, clientY: number): Event =>
      Object.assign(new MouseEvent(type, { bubbles: true, clientX, clientY, button: 0 }), {
        isPrimary: true,
        pointerId: 1,
      });

    await fireEvent(canvas, pointerEvent('pointerdown', 40, 40));
    await fireEvent(canvas, pointerEvent('pointermove', 80, 80));
    await fireEvent(canvas, pointerEvent('pointerup', 80, 80));

    expect(undoBtn.disabled).toBe(false);
    expect(clearBtn.disabled).toBe(false);
    expect(onchange.mock.calls.some(([sig]) => sig instanceof Float32Array)).toBe(true);

    // Starting a second stroke should not emit null and wipe out existing results mid-stroke.
    const callsBeforeSecondStroke = onchange.mock.calls.length;
    await fireEvent(canvas, pointerEvent('pointerdown', 100, 40));
    expect(onchange.mock.calls.length).toBe(callsBeforeSecondStroke);
    await fireEvent(canvas, pointerEvent('pointerup', 120, 80));
    expect(onchange.mock.calls.at(-1)?.[0]).toBeInstanceOf(Float32Array);

    await fireEvent.click(clearBtn);
    expect(clearBtn.disabled).toBe(true);
    expect(undoBtn.disabled).toBe(false);
    expect(onchange.mock.calls.at(-1)?.[0]).toBeNull();

    await fireEvent.click(undoBtn);
    expect(clearBtn.disabled).toBe(false);
    expect(onchange.mock.calls.at(-1)?.[0]).toBeInstanceOf(Float32Array);
    expect(onerror).not.toHaveBeenCalled();

    const increaseBtn = screen.getByRole('button', { name: 'Increase brush size' });
    const decreaseBtn = screen.getByRole('button', { name: 'Decrease brush size' });
    await fireEvent.click(increaseBtn);
    expect(screen.getByLabelText(/Brush size: 4 px/)).toBeTruthy();
    await fireEvent.click(decreaseBtn);
    expect(screen.getByLabelText(/Brush size: 3 px/)).toBeTruthy();
  });
});
