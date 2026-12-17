import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import { Resvg } from '@resvg/resvg-js';
import { optimize } from 'svgo';
import { z } from 'zod';

const sourceSchema = z.object({
  lucide: z.object({
    repository: z.url(),
    revision: z.string().regex(/^[a-f0-9]{40}$/),
    licenseFile: z.literal('licenses/lucide.txt'),
    licenseSha256: z.string().regex(/^[a-f0-9]{64}$/),
  }),
});
const source = sourceSchema.parse(
  JSON.parse(await readFile(new URL('./icon-sources.json', import.meta.url), 'utf8')),
);
const notice = await readFile(new URL('../licenses/lucide.txt', import.meta.url));
assert.equal(createHash('sha256').update(notice).digest('hex'), source.lucide.licenseSha256);
assert.ok(notice.toString().includes('ISC License'));
assert.ok(notice.toString().includes('The MIT License (MIT)'));

const dimensions = z.object({ width: z.literal(24), height: z.literal(24) });
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="black" d="M4 4h16v16H4z"/></svg>';
const optimized = optimize(svg).data;
const first = new Resvg(optimized).render();
const second = new Resvg(optimized).render();
dimensions.parse({ width: first.width, height: first.height });
assert.deepEqual(first.asPng(), second.asPng());
assert.ok(first.asPng().byteLength > 0);
console.info('Tooling smoke passed: SVGO, resvg, Zod and tsx. Not a dataset or license audit.');
