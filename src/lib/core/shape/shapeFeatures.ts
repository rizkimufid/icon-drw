import { SIGNATURE_LENGTH, SIGNATURE_SIZE } from './constants';

const BLUR_OFFSETS = [-2, -1, 0, 1, 2] as const;
const BLUR_SIGMA = 1.2;
const BLUR_WEIGHTS: readonly number[] = (() => {
  const raw = BLUR_OFFSETS.map((d) => Math.exp(-(d * d) / (2 * BLUR_SIGMA * BLUR_SIGMA)));
  const sum = raw.reduce((acc, value) => acc + value, 0);
  return raw.map((value) => value / sum);
})();

const HOG_CELL_SIZE = 6;
const HOG_GRID = SIGNATURE_SIZE / HOG_CELL_SIZE; // 4
const HOG_BINS = 9;
export const HOG_LENGTH = (HOG_GRID - 1) * (HOG_GRID - 1) * 4 * HOG_BINS; // 324

/** Separable 2D Gaussian smoothing over a 24x24 signature for stroke-width and offset tolerance. */
export function blurSignature(signature: Float32Array): Float32Array {
  const horizontal = new Float32Array(SIGNATURE_LENGTH);
  const output = new Float32Array(SIGNATURE_LENGTH);

  for (let y = 0; y < SIGNATURE_SIZE; y++) {
    const rowOffset = y * SIGNATURE_SIZE;
    for (let x = 0; x < SIGNATURE_SIZE; x++) {
      let sum = 0;
      for (let i = 0; i < BLUR_OFFSETS.length; i++) {
        const nx = x + (BLUR_OFFSETS[i] ?? 0);
        if (nx >= 0 && nx < SIGNATURE_SIZE) {
          sum += (signature[rowOffset + nx] ?? 0) * (BLUR_WEIGHTS[i] ?? 0);
        }
      }
      horizontal[rowOffset + x] = sum;
    }
  }

  for (let y = 0; y < SIGNATURE_SIZE; y++) {
    for (let x = 0; x < SIGNATURE_SIZE; x++) {
      let sum = 0;
      for (let i = 0; i < BLUR_OFFSETS.length; i++) {
        const ny = y + (BLUR_OFFSETS[i] ?? 0);
        if (ny >= 0 && ny < SIGNATURE_SIZE) {
          sum += (horizontal[ny * SIGNATURE_SIZE + x] ?? 0) * (BLUR_WEIGHTS[i] ?? 0);
        }
      }
      output[y * SIGNATURE_SIZE + x] = sum;
    }
  }

  return output;
}

/** Unsigned 9-bin gradient orientation histogram across 6x6 cells with 2x2 L2 block normalization. */
export function extractHog(signature: Float32Array): Float32Array {
  const cells = new Float64Array(HOG_GRID * HOG_GRID * HOG_BINS);

  for (let y = 0; y < SIGNATURE_SIZE; y++) {
    for (let x = 0; x < SIGNATURE_SIZE; x++) {
      const left = x > 0 ? (signature[y * SIGNATURE_SIZE + x - 1] ?? 0) : 0;
      const right = x + 1 < SIGNATURE_SIZE ? (signature[y * SIGNATURE_SIZE + x + 1] ?? 0) : 0;
      const up = y > 0 ? (signature[(y - 1) * SIGNATURE_SIZE + x] ?? 0) : 0;
      const down = y + 1 < SIGNATURE_SIZE ? (signature[(y + 1) * SIGNATURE_SIZE + x] ?? 0) : 0;

      const gx = right - left;
      const gy = down - up;
      const mag = Math.hypot(gx, gy);
      if (mag === 0) continue;

      let angle = (Math.atan2(gy, gx) * 180) / Math.PI;
      if (angle < 0) angle += 180;
      const bin = Math.min(HOG_BINS - 1, Math.floor((angle / 180) * HOG_BINS));
      const cellY = Math.floor(y / HOG_CELL_SIZE);
      const cellX = Math.floor(x / HOG_CELL_SIZE);
      const cellOffset = (cellY * HOG_GRID + cellX) * HOG_BINS + bin;
      cells[cellOffset] = (cells[cellOffset] ?? 0) + mag;
    }
  }

  const blockGrid = HOG_GRID - 1;
  const output = new Float32Array(HOG_LENGTH);
  let outIndex = 0;

  for (let by = 0; by < blockGrid; by++) {
    for (let bx = 0; bx < blockGrid; bx++) {
      const block = new Float64Array(4 * HOG_BINS);
      let blockPos = 0;
      let normSq = 0;
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const base = ((by + dy) * HOG_GRID + (bx + dx)) * HOG_BINS;
          for (let b = 0; b < HOG_BINS; b++) {
            const value = cells[base + b] ?? 0;
            block[blockPos++] = value;
            normSq += value * value;
          }
        }
      }
      const norm = Math.sqrt(normSq);
      for (let i = 0; i < block.length; i++) {
        output[outIndex++] = norm === 0 ? 0 : (block[i] ?? 0) / norm;
      }
    }
  }

  return output;
}

/**
 * Generates a mildly aspect-relaxed copy for narrow/wide 2D drawings (e.g. hand-drawn letters)
 * while leaving 1D lines untouched.
 */
export function relaxAspectSignature(signature: Float32Array): Float32Array | null {
  let minX = SIGNATURE_SIZE;
  let maxX = -1;
  let minY = SIGNATURE_SIZE;
  let maxY = -1;

  for (let y = 0; y < SIGNATURE_SIZE; y++) {
    for (let x = 0; x < SIGNATURE_SIZE; x++) {
      if ((signature[y * SIGNATURE_SIZE + x] ?? 0) > 0.02) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;

  const boxWidth = maxX - minX + 1;
  const boxHeight = maxY - minY + 1;
  const minSide = Math.min(boxWidth, boxHeight);
  const maxSide = Math.max(boxWidth, boxHeight);
  if (minSide < 4 || minSide / maxSide > 0.72) return null;

  const targetWidth =
    boxWidth < boxHeight
      ? Math.min(20, Math.min(boxWidth * 1.85, boxWidth + (boxHeight - boxWidth) * 0.65))
      : boxWidth;
  const targetHeight =
    boxHeight < boxWidth
      ? Math.min(20, Math.min(boxHeight * 1.85, boxHeight + (boxWidth - boxHeight) * 0.65))
      : boxHeight;

  const output = new Float32Array(SIGNATURE_LENGTH);
  const left = SIGNATURE_SIZE / 2 - targetWidth / 2;
  const top = SIGNATURE_SIZE / 2 - targetHeight / 2;

  for (let dy = 0; dy < SIGNATURE_SIZE; dy++) {
    for (let dx = 0; dx < SIGNATURE_SIZE; dx++) {
      const sx = minX + ((dx + 0.5 - left) / targetWidth) * boxWidth - 0.5;
      const sy = minY + ((dy + 0.5 - top) / targetHeight) * boxHeight - 0.5;
      if (sx < -0.5 || sx > SIGNATURE_SIZE - 0.5 || sy < -0.5 || sy > SIGNATURE_SIZE - 0.5) {
        continue;
      }
      const x0 = Math.max(0, Math.min(SIGNATURE_SIZE - 1, Math.floor(sx)));
      const y0 = Math.max(0, Math.min(SIGNATURE_SIZE - 1, Math.floor(sy)));
      const x1 = Math.max(0, Math.min(SIGNATURE_SIZE - 1, x0 + 1));
      const y1 = Math.max(0, Math.min(SIGNATURE_SIZE - 1, y0 + 1));
      const fx = Math.max(0, Math.min(1, sx - x0));
      const fy = Math.max(0, Math.min(1, sy - y0));
      const v00 = signature[y0 * SIGNATURE_SIZE + x0] ?? 0;
      const v10 = signature[y0 * SIGNATURE_SIZE + x1] ?? 0;
      const v01 = signature[y1 * SIGNATURE_SIZE + x0] ?? 0;
      const v11 = signature[y1 * SIGNATURE_SIZE + x1] ?? 0;
      output[dy * SIGNATURE_SIZE + dx] =
        v00 * (1 - fx) * (1 - fy) + v10 * fx * (1 - fy) + v01 * (1 - fx) * fy + v11 * fx * fy;
    }
  }

  return output;
}

export function l2Norm(values: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i] ?? 0;
    sum += v * v;
  }
  return Math.sqrt(sum);
}
