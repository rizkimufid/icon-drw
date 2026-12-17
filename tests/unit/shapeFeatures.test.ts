import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';

import {
  RASTER_SIZE,
  SHAPE_ALGORITHM,
  SHAPE_VERSION,
  SIGNATURE_LENGTH,
  SIGNATURE_SIZE,
} from '../../src/lib/core/shape/constants';
import { normalizeRgba } from '../../src/lib/core/shape/normalizeRgba';
import {
  blurSignature,
  extractHog,
  HOG_LENGTH,
  relaxAspectSignature,
} from '../../src/lib/core/shape/shapeFeatures';
import { ShapeBitmapMatcher } from '../../src/lib/features/matching/lib/shapeBitmapMatcher';
import type { IconIndex } from '../../src/lib/features/matching/types';

function renderSvgSignature(svg: string): number[] {
  const rendered = new Resvg(svg, {
    fitTo: { mode: 'width', value: RASTER_SIZE },
    font: { loadSystemFonts: false },
  }).render();
  return Array.from(
    normalizeRgba(Uint8Array.from(rendered.pixels), rendered.width, rendered.height),
  );
}

describe('shapeFeatures and drawn-letter regression', () => {
  it('computes deterministic blurred and HOG features and preserves 1D lines in aspect relaxation', () => {
    const empty = new Float32Array(SIGNATURE_LENGTH);
    expect(blurSignature(empty)).toEqual(empty);
    expect(extractHog(empty)).toEqual(new Float32Array(HOG_LENGTH));
    expect(relaxAspectSignature(empty)).toBeNull();

    // 1D vertical line (width = 1, height = 20) should not be stretched into a rectangle.
    const verticalLine = new Float32Array(SIGNATURE_LENGTH);
    for (let y = 2; y < 22; y++) verticalLine[y * SIGNATURE_SIZE + 12] = 1;
    expect(relaxAspectSignature(verticalLine)).toBeNull();

    // Narrow 2D bounding box (width = 8, height = 20) should be relaxed toward square.
    const narrowBox = new Float32Array(SIGNATURE_LENGTH);
    for (let y = 2; y < 22; y++) {
      narrowBox[y * SIGNATURE_SIZE + 8] = 1;
      narrowBox[y * SIGNATURE_SIZE + 15] = 1;
    }
    const relaxed = relaxAspectSignature(narrowBox);
    expect(relaxed).not.toBeNull();
    expect(relaxed?.length).toBe(SIGNATURE_LENGTH);
  });

  it('ranks thin narrow drawn letter A, B, and H above vertical distractors', async () => {
    const iconSvg = (body: string) =>
      `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

    const index: IconIndex = {
      schemaVersion: 1,
      datasetVersion: 'e'.repeat(64),
      count: 6,
      version: SHAPE_VERSION,
      algo: SHAPE_ALGORITHM,
      size: SIGNATURE_SIZE,
      entries: [
        {
          iconId: 'lucide:letter-a',
          vector: renderSvgSignature(
            iconSvg('<path d="M17.117 14H6.883M4 20l7.55-15.712a.5.5 0 0 1 .9 0L20 20"/>'),
          ),
        },
        {
          iconId: 'lucide:baseline',
          vector: renderSvgSignature(iconSvg('<path d="M4 20h16M6 16l6-12 6 12M8 12h8"/>')),
        },
        {
          iconId: 'lucide:letter-b',
          vector: renderSvgSignature(
            iconSvg('<path d="M7 20V4h6a4 4 0 0 1 0 8H7m6 0a4 4 0 0 1 0 8H7"/>'),
          ),
        },
        {
          iconId: 'lucide:letter-h',
          vector: renderSvgSignature(iconSvg('<path d="M7 4v16M17 4v16M7 12h10"/>')),
        },
        {
          iconId: 'lucide:lighthouse',
          vector: renderSvgSignature(
            iconSvg(
              '<path d="M12 3V2M16.066 16.865 7 22l2-11V6a3 3 0 0 1 6 0v5l2 11M19.792 4.5l.866-.5M19.797 13.5l.866.5M21 9h1M3 9H2M4.203 13.5l-.866.5M4.208 4.5 3.342 4M5.5 22h13M7.932 16.875l7.377-4.178M8 11h8M8 7h8"/>',
            ),
          ),
        },
        {
          iconId: 'lucide:smartphone',
          vector: renderSvgSignature(iconSvg('<rect x="5" y="2" width="14" height="20" rx="2"/>')),
        },
      ],
    };

    const matcher = new ShapeBitmapMatcher(index);
    await matcher.init();

    const canvasSvg = (body: string) =>
      `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320" fill="none" stroke="black" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

    const narrowA = Float32Array.from(
      renderSvgSignature(canvasSvg('<path d="M110 250 L160 75 L210 250 M126 190 L194 190"/>')),
    );
    const resA = await matcher.match(narrowA);
    expect(resA[0]?.iconId).toBe('lucide:letter-a');

    const drawnB = Float32Array.from(
      renderSvgSignature(
        canvasSvg(
          '<path d="M110 75 L110 245 M110 75 L178 75 C206 75 206 155 178 155 L110 155 M178 155 C212 155 212 245 178 245 L110 245"/>',
        ),
      ),
    );
    const resB = await matcher.match(drawnB);
    expect(resB[0]?.iconId).toBe('lucide:letter-b');

    const drawnH = Float32Array.from(
      renderSvgSignature(
        canvasSvg('<path d="M110 75 L110 245 M210 75 L210 245 M110 160 L210 160"/>'),
      ),
    );
    const resH = await matcher.match(drawnH);
    expect(resH[0]?.iconId).toBe('lucide:letter-h');

    const tiltedA = Float32Array.from(
      renderSvgSignature(
        canvasSvg(
          '<g transform="rotate(12 160 160)"><path d="M90 250 L160 75 L230 250 M115 185 L205 185"/></g>',
        ),
      ),
    );
    const resTiltedA = await matcher.match(tiltedA);
    expect(resTiltedA[0]?.iconId).toBe('lucide:letter-a');
  });
});
