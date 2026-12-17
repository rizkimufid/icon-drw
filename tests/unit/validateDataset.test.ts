import { describe, expect, it } from 'vitest';

import {
  SHAPE_ALGORITHM,
  SHAPE_VERSION,
  SIGNATURE_LENGTH,
  SIGNATURE_SIZE,
} from '../../src/lib/core/shape/constants';
import {
  parseDataset,
  parseIndex,
  parseManifest,
  parseMetadata,
} from '../../src/lib/features/matching/lib/validateDataset';

const SHA_A = 'a'.repeat(40);
const HASH_A = 'b'.repeat(64);
const HASH_B = 'c'.repeat(64);

function makeFixture() {
  const vector: number[] = Array.from({ length: SIGNATURE_LENGTH }, (_, idx) => (idx < 16 ? 1 : 0));
  const metadata = {
    schemaVersion: 1,
    datasetVersion: HASH_A,
    count: 1,
    sources: [
      {
        set: 'lucide',
        repository: 'https://github.com/lucide-icons/lucide',
        sourceVersion: SHA_A,
        notices: {
          isc: { identifier: 'ISC', text: 'ISC License text' },
        },
      },
    ],
    icons: [
      {
        id: 'lucide:house',
        name: 'house',
        set: 'lucide',
        style: 'outline' as const,
        tags: ['home'],
        licenses: ['isc'],
        source: `https://github.com/lucide-icons/lucide/blob/${SHA_A}/icons/house.svg`,
        svgPath: 'icons/lucide/house.svg',
        viewBox: '0 0 24 24',
      },
    ],
  };
  const index = {
    schemaVersion: 1,
    datasetVersion: HASH_A,
    count: 1,
    version: SHAPE_VERSION,
    algo: SHAPE_ALGORITHM,
    size: SIGNATURE_SIZE,
    entries: [{ iconId: 'lucide:house', vector }],
  };
  const manifest = {
    schemaVersion: 1,
    datasetVersion: HASH_A,
    count: 1,
    version: SHAPE_VERSION,
    algo: SHAPE_ALGORITHM,
    size: SIGNATURE_SIZE,
    encoding: 'json-float32' as const,
    sourceVersions: { lucide: SHA_A },
    sha256: { metadata: HASH_A, index: HASH_B },
  };
  return { metadata, index, manifest };
}

describe('validateDataset', () => {
  it('parses a valid metadata, index, and manifest bundle', () => {
    const { metadata, index, manifest } = makeFixture();
    const parsed = parseDataset(metadata, index, manifest);
    expect(parsed.metadata.count).toBe(1);
    expect(parsed.index.entries[0]?.iconId).toBe('lucide:house');
    expect(parsed.manifest.encoding).toBe('json-float32');
  });

  it('rejects unpinned source URLs and unknown notice IDs', () => {
    const { metadata } = makeFixture();
    const firstIcon = metadata.icons[0];
    if (!firstIcon) throw new Error('Missing fixture icon');
    firstIcon.source = 'https://github.com/lucide-icons/lucide/blob/main/icons/house.svg';
    expect(() => parseMetadata(metadata)).toThrow(/revision/);

    const second = makeFixture();
    const secondIcon = second.metadata.icons[0];
    if (!secondIcon) throw new Error('Missing fixture icon');
    secondIcon.licenses = ['mit'];
    expect(() => parseMetadata(second.metadata)).toThrow(/Unknown notice/);
  });

  it('rejects zero-norm index vectors and unpaired IDs', () => {
    const { metadata, index } = makeFixture();
    const firstEntry = index.entries[0];
    if (!firstEntry) throw new Error('Missing fixture index entry');
    firstEntry.vector = new Array<number>(SIGNATURE_LENGTH).fill(0);
    expect(() => parseIndex(index)).toThrow(/Zero Float32 norm/);

    const unpaired = makeFixture();
    const unpairedEntry = unpaired.index.entries[0];
    if (!unpairedEntry) throw new Error('Missing fixture index entry');
    unpairedEntry.iconId = 'lucide:other';
    expect(() => parseDataset(unpaired.metadata, unpaired.index, unpaired.manifest)).toThrow(
      /Unpaired index ID/,
    );

    const badManifest = makeFixture();
    badManifest.manifest.datasetVersion = HASH_B;
    expect(() =>
      parseDataset(metadata, makeFixture().index, parseManifest(badManifest.manifest)),
    ).toThrow(/mismatch/);
  });
});
