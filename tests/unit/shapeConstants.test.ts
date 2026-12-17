import { describe, expect, it } from 'vitest';

import {
  RASTER_SIZE,
  SHAPE_ALGORITHM,
  SHAPE_VERSION,
  SIGNATURE_CONTENT_SIZE,
  SIGNATURE_LENGTH,
  SIGNATURE_PADDING,
  SIGNATURE_SIZE,
} from '$lib/core/shape/constants';

describe('shape-v1 baseline parameters', () => {
  it('pins the documented algorithm and raster size', () => {
    expect(SHAPE_VERSION).toBe('shape-v1');
    expect(SHAPE_ALGORITHM).toBe('shape-bitmap-cosine-v1');
    expect(RASTER_SIZE).toBe(128);
  });

  it('defines a 576-value signature with two cells of padding on each side', () => {
    expect(SIGNATURE_SIZE).toBe(24);
    expect(SIGNATURE_LENGTH).toBe(576);
    expect(SIGNATURE_PADDING).toBe(2);
    expect(SIGNATURE_CONTENT_SIZE).toBe(20);
  });
});
