import { SIGNATURE_CONTENT_SIZE, SIGNATURE_LENGTH, SIGNATURE_SIZE } from './constants';

/** Normalize alpha coverage without depending on a rasterizer or the DOM. */
export function normalizeRgba(
  data: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
): Float32Array {
  if (!(data instanceof Uint8Array || data instanceof Uint8ClampedArray)) {
    throw new TypeError('RGBA data must be an unsigned byte array');
  }
  const length = width * height * 4;
  if (
    !Number.isSafeInteger(width) ||
    width <= 0 ||
    !Number.isSafeInteger(height) ||
    height <= 0 ||
    !Number.isSafeInteger(length) ||
    length !== data.length
  ) {
    throw new RangeError('RGBA dimensions must be positive safe integers matching the buffer');
  }
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if ((data[(y * width + x) * 4 + 3] ?? 0) > 0) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
  }
  if (maxX < 0) return new Float32Array(SIGNATURE_LENGTH);
  const boxWidth = maxX - minX + 1;
  const boxHeight = maxY - minY + 1;
  const scale = SIGNATURE_CONTENT_SIZE / Math.max(boxWidth, boxHeight);
  const left = (SIGNATURE_SIZE - boxWidth * scale) / 2;
  const top = (SIGNATURE_SIZE - boxHeight * scale) / 2;
  // Accumulate in double precision; round only the final cell coverage to Float32.
  const coverage = new Float64Array(SIGNATURE_LENGTH);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const alpha = (data[(y * width + x) * 4 + 3] ?? 0) / 255;
      if (alpha === 0) continue;
      const x0 = left + (x - minX) * scale;
      const x1 = left + (x - minX + 1) * scale;
      const y0 = top + (y - minY) * scale;
      const y1 = top + (y - minY + 1) * scale;
      for (
        let dy = Math.max(0, Math.floor(y0));
        dy < Math.min(SIGNATURE_SIZE, Math.ceil(y1));
        dy++
      ) {
        const overlapY = Math.min(y1, dy + 1) - Math.max(y0, dy);
        for (
          let dx = Math.max(0, Math.floor(x0));
          dx < Math.min(SIGNATURE_SIZE, Math.ceil(x1));
          dx++
        ) {
          const overlapX = Math.min(x1, dx + 1) - Math.max(x0, dx);
          const offset = dy * SIGNATURE_SIZE + dx;
          coverage[offset] = (coverage[offset] ?? 0) + alpha * overlapX * overlapY;
        }
      }
    }
  }
  return Float32Array.from(coverage, (value) => Math.min(1, Math.max(0, value)));
}
