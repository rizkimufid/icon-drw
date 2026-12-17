/** Coordinates in the logical square canvas, independent of display size and DPR. */
export type StrokePoint = {
  x: number;
  y: number;
};

export type CanvasStroke = {
  /** Width in logical pixels captured when this stroke begins. */
  brushSize: number;
  /** Each segment is a continuous path; leaving the canvas breaks the path. */
  segments: readonly (readonly StrokePoint[])[];
};

/** In-memory drawing model; logicalSize defines the coordinate space in pixels. */
export type CanvasDrawing = {
  logicalSize: number;
  strokes: readonly CanvasStroke[];
};
