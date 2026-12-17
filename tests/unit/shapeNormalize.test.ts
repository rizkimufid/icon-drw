import { describe, expect, it } from 'vitest';
import { normalizeRgba } from '../../src/lib/core/shape/normalizeRgba';

function raster(width: number, height: number, pixels: number[][]): Uint8Array {
  const data = new Uint8Array(width * height * 4);
  for (const [x = 0, y = 0, alpha = 255] of pixels) data[(y * width + x) * 4 + 3] = alpha;
  return data;
}

describe('normalizeRgba', () => {
  it('returns 576 zero Float32 values for transparent pixels regardless of RGB', () => {
    const data = new Uint8ClampedArray([255, 128, 1, 0]);
    expect(normalizeRgba(data, 1, 1)).toEqual(new Float32Array(576));
  });
  it('uses inclusive bounds for a point at the edge and preserves alpha', () => {
    const result = normalizeRgba(raster(4, 4, [[0, 0, 128]]), 4, 4);
    for (let y = 0; y < 24; y++)
      for (let x = 0; x < 24; x++) {
        expect(result[y * 24 + x]).toBe(
          x >= 2 && x < 22 && y >= 2 && y < 22 ? Math.fround(128 / 255) : 0,
        );
      }
  });
  it('centers a one-pixel line with fractional coverage and no stretching', () => {
    const result = normalizeRgba(
      raster(3, 1, [
        [0, 0],
        [1, 0],
        [2, 0],
      ]),
      3,
      1,
    );
    expect(result[8 * 24 + 2]).toBeCloseTo(1 / 3, 6);
    expect(result[9 * 24 + 2]).toBe(1);
    expect(result[15 * 24 + 2]).toBeCloseTo(1 / 3, 6);
    expect(result.reduce((sum, value) => sum + value, 0)).toBeCloseTo(400 / 3, 5);
  });
  it('includes disconnected components and preserves orientation', () => {
    const result = normalizeRgba(
      raster(2, 2, [
        [0, 0],
        [1, 1, 128],
      ]),
      2,
      2,
    );
    expect(result[2 * 24 + 2]).toBe(1);
    expect(result[2 * 24 + 12]).toBe(0);
    expect(result[12 * 24 + 12]).toBe(Math.fround(128 / 255));
  });
  it('is translation invariant, deterministic, immutable and JSON round-trip exact', () => {
    const original = raster(8, 9, [
      [3, 4],
      [4, 5, 64],
    ]);
    const copy = original.slice();
    const result = normalizeRgba(original, 8, 9);
    expect(result).toEqual(
      normalizeRgba(
        raster(2, 2, [
          [0, 0],
          [1, 1, 64],
        ]),
        2,
        2,
      ),
    );
    expect(result).toEqual(normalizeRgba(original, 8, 9));
    expect(result).toEqual(Float32Array.from(JSON.parse(JSON.stringify(Array.from(result)))));
    expect(original).toEqual(copy);
  });
  it('area-averages downsampled pixels rather than sampling or binarizing', () => {
    const pixels = Array.from({ length: 40 }, (_, x) => [x, 0, x % 2 ? 255 : 1]);
    const result = normalizeRgba(raster(40, 1, pixels), 40, 1);
    expect(result[11 * 24 + 2]).toBeCloseTo((1 + 1 / 255) / 8, 7);
    expect(result[12 * 24 + 2]).toBe(result[11 * 24 + 2]);
  });
  it.each([
    [0, 1],
    [-1, 1],
    [1.5, 1],
    [NaN, 1],
    [Infinity, 1],
    [Number.MAX_SAFE_INTEGER, 2],
    [2, 2],
  ])('rejects invalid dimensions %s × %s', (width, height) => {
    expect(() => normalizeRgba(new Uint8Array(4), width, height)).toThrow();
  });
});
