import { SIGNATURE_LENGTH, SIGNATURE_SIZE } from './constants';

const BLUR_OFFSETS = [-2, -1, 0, 1, 2] as const;
const BLUR_SIGMA = 1.15;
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

/**
 * Soft-binned 9-bin gradient orientation histogram across 6x6 cells with 2x2 L2 block normalization.
 * Linear orientation interpolation avoids hard bin cliffs on slightly tilted strokes.
 */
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
      const floatBin = (angle / 180) * HOG_BINS;
      const bin0 = Math.floor(floatBin) % HOG_BINS;
      const bin1 = (bin0 + 1) % HOG_BINS;
      const frac = floatBin - Math.floor(floatBin);

      const cellY = Math.floor(y / HOG_CELL_SIZE);
      const cellX = Math.floor(x / HOG_CELL_SIZE);
      const cellBase = (cellY * HOG_GRID + cellX) * HOG_BINS;
      cells[cellBase + bin0] = (cells[cellBase + bin0] ?? 0) + mag * (1 - frac);
      cells[cellBase + bin1] = (cells[cellBase + bin1] ?? 0) + mag * frac;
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

/** Rotates a 24x24 signature around its center using bilinear interpolation. */
export function rotateSignature(signature: Float32Array, degrees: number): Float32Array {
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const center = (SIGNATURE_SIZE - 1) / 2;
  const output = new Float32Array(SIGNATURE_LENGTH);

  for (let dy = 0; dy < SIGNATURE_SIZE; dy++) {
    for (let dx = 0; dx < SIGNATURE_SIZE; dx++) {
      const rx = dx - center;
      const ry = dy - center;
      const sx = rx * cos + ry * sin + center;
      const sy = -rx * sin + ry * cos + center;
      if (sx < 0 || sx > SIGNATURE_SIZE - 1 || sy < 0 || sy > SIGNATURE_SIZE - 1) continue;

      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const x1 = Math.min(SIGNATURE_SIZE - 1, x0 + 1);
      const y1 = Math.min(SIGNATURE_SIZE - 1, y0 + 1);
      const fx = sx - x0;
      const fy = sy - y0;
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
      ? Math.min(20, Math.min(boxWidth * 2.0, boxWidth + (boxHeight - boxWidth) * 0.72))
      : boxWidth;
  const targetHeight =
    boxHeight < boxWidth
      ? Math.min(20, Math.min(boxHeight * 2.0, boxHeight + (boxWidth - boxHeight) * 0.72))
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

/** Extracts packed coordinates (y * 24 + x) of ink cells above 20% of peak coverage. */
export function extractActiveOffsets(signature: Float32Array): Uint16Array {
  let maxVal = 0;
  for (let i = 0; i < SIGNATURE_LENGTH; i++) {
    const v = signature[i] ?? 0;
    if (v > maxVal) maxVal = v;
  }
  if (maxVal === 0) return new Uint16Array(0);
  const threshold = maxVal * 0.2;
  const offsets: number[] = [];
  for (let i = 0; i < SIGNATURE_LENGTH; i++) {
    if ((signature[i] ?? 0) >= threshold) offsets.push(i);
  }
  return Uint16Array.from(offsets);
}

const INF_DIST_SQ = SIGNATURE_LENGTH * 4;

function edt1d(
  f: Float64Array,
  v: Int32Array,
  z: Float64Array,
  length: number,
  writeOut: (index: number, value: number) => void,
): void {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < length; q++) {
    const fq = f[q] ?? 0;
    let vk = v[k] ?? 0;
    let s = (fq + q * q - ((f[vk] ?? 0) + vk * vk)) / (2 * q - 2 * vk);
    while (s <= (z[k] ?? -Infinity)) {
      k--;
      vk = v[k] ?? 0;
      s = (fq + q * q - ((f[vk] ?? 0) + vk * vk)) / (2 * q - 2 * vk);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < length; q++) {
    while ((z[k + 1] ?? Infinity) < q) k++;
    const vk = v[k] ?? 0;
    const diff = q - vk;
    writeOut(q, diff * diff + (f[vk] ?? 0));
  }
}

/**
 * Exact O(W*H) 2-pass Felzenszwalb Euclidean Distance Transform over the 24x24 grid.
 * Produces exact Euclidean distances to the nearest active ink cell (~20x faster than brute force).
 */
export function computeDistanceField(
  _signature: Float32Array,
  activeOffsets: Uint16Array,
): Float32Array {
  const dist = new Float32Array(SIGNATURE_LENGTH);
  if (activeOffsets.length === 0) return dist;

  const grid = new Float64Array(SIGNATURE_LENGTH).fill(INF_DIST_SQ);
  for (let k = 0; k < activeOffsets.length; k++) {
    const idx = activeOffsets[k];
    if (idx !== undefined && idx < SIGNATURE_LENGTH) grid[idx] = 0;
  }

  const colPass = new Float64Array(SIGNATURE_LENGTH);
  const v = new Int32Array(SIGNATURE_SIZE);
  const z = new Float64Array(SIGNATURE_SIZE + 1);
  const f = new Float64Array(SIGNATURE_SIZE);

  for (let x = 0; x < SIGNATURE_SIZE; x++) {
    for (let y = 0; y < SIGNATURE_SIZE; y++) f[y] = grid[y * SIGNATURE_SIZE + x] ?? INF_DIST_SQ;
    edt1d(f, v, z, SIGNATURE_SIZE, (y, val) => {
      colPass[y * SIGNATURE_SIZE + x] = val;
    });
  }

  for (let y = 0; y < SIGNATURE_SIZE; y++) {
    const rowOffset = y * SIGNATURE_SIZE;
    for (let x = 0; x < SIGNATURE_SIZE; x++) f[x] = colPass[rowOffset + x] ?? INF_DIST_SQ;
    edt1d(f, v, z, SIGNATURE_SIZE, (x, val) => {
      dist[rowOffset + x] = Math.sqrt(val);
    });
  }

  return dist;
}

export function l2Norm(values: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i] ?? 0;
    sum += v * v;
  }
  return Math.sqrt(sum);
}
