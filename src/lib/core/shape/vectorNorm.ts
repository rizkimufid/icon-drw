import { SIGNATURE_LENGTH } from './constants';

/** Validate coverage before scoring; optionally account for JSON-to-Float32 rounding. */
export function vectorNorm(values: ArrayLike<number>, roundToFloat32 = false): number {
  if (values.length !== SIGNATURE_LENGTH) throw new RangeError('Expected 576 coverage values');
  let squares = 0;
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    if (value === undefined || !Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError(`Invalid coverage at position ${i}`);
    }
    const stored = roundToFloat32 ? Math.fround(value) : value;
    squares += stored * stored;
  }
  return Math.sqrt(squares);
}
