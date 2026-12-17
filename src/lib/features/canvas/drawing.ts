import { normalizeRgba } from '$lib/core/shape/normalizeRgba';
import type { CanvasDrawing, CanvasStroke } from './types';

export function createDrawingHistory(): {
  drawing: () => CanvasDrawing;
  canUndo: () => boolean;
  add: (stroke: CanvasStroke) => void;
  clear: () => void;
  undo: () => void;
} {
  let strokes: readonly CanvasStroke[] = [];
  const history: (readonly CanvasStroke[])[] = [];
  const remember = (): void => {
    history.push(strokes);
    if (history.length > 30) history.shift();
  };
  return {
    drawing: () => ({ logicalSize: 320, strokes }),
    canUndo: () => history.length > 0,
    add(stroke) {
      remember();
      strokes = [...strokes, stroke];
    },
    clear() {
      if (strokes.length) {
        remember();
        strokes = [];
      }
    },
    undo() {
      const previous = history.pop();
      if (previous) strokes = previous;
    },
  };
}

export function paintDrawing(
  context: CanvasRenderingContext2D,
  drawing: CanvasDrawing,
  size: number,
  strokeColor = '#000',
): void {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, size, size);
  context.scale(size / drawing.logicalSize, size / drawing.logicalSize);
  context.strokeStyle = strokeColor;
  context.fillStyle = strokeColor;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (const stroke of drawing.strokes) {
    context.lineWidth = stroke.brushSize;
    for (const segment of stroke.segments) {
      const first = segment[0];
      if (!first) continue;
      context.beginPath();
      if (segment.length === 1) {
        context.arc(first.x, first.y, stroke.brushSize / 2, 0, Math.PI * 2);
        context.fill();
      } else {
        context.moveTo(first.x, first.y);
        for (const point of segment.slice(1)) context.lineTo(point.x, point.y);
        context.stroke();
      }
    }
  }
}

export function rasterizeDrawing(drawing: CanvasDrawing): Float32Array | null {
  if (!drawing.strokes.length) return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D unavailable');
  paintDrawing(context, drawing, 128);
  const signature = normalizeRgba(context.getImageData(0, 0, 128, 128).data, 128, 128);
  return signature.some((value) => value > 0) ? signature : null;
}
