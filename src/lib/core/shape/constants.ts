// These baseline parameters are shared by build-time and browser pipelines.
// Changing the algorithm or its parameters requires a new index version.
export const SHAPE_VERSION = 'shape-v2';
export const SHAPE_ALGORITHM = 'shape-blur-hog-cosine-v2';
export const RASTER_SIZE = 128;
export const SIGNATURE_SIZE = 24;
export const SIGNATURE_PADDING = 2;
export const SIGNATURE_CONTENT_SIZE = SIGNATURE_SIZE - 2 * SIGNATURE_PADDING;
export const SIGNATURE_LENGTH = SIGNATURE_SIZE * SIGNATURE_SIZE;
