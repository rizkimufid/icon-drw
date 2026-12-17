import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function verifyLicenseFile(sourceDir: string, expectedSha256: string): Promise<boolean> {
  const licensePath = resolve(sourceDir, 'LICENSE');
  if (!(await exists(licensePath))) return false;
  const bytes = await readFile(licensePath);
  const actual = createHash('sha256').update(bytes).digest('hex');
  return actual === expectedSha256;
}

/**
 * Ensures the pinned upstream Lucide source directory is present locally
 * and verifies its upstream LICENSE matches the pinned SHA-256.
 */
export async function ensureLucideSourceDir(
  repoRoot: string,
  repository: string,
  revision: string,
  expectedLicenseSha256: string,
): Promise<string> {
  const overrideDir = process.env.LUCIDE_SOURCE_DIR;
  if (overrideDir) {
    const resolved = resolve(overrideDir);
    if (!(await verifyLicenseFile(resolved, expectedLicenseSha256))) {
      throw new Error(`LUCIDE_SOURCE_DIR LICENSE does not match ${expectedLicenseSha256}`);
    }
    return resolved;
  }

  const cacheRoot = resolve(repoRoot, '.tools/cache');
  const extractedDir = resolve(cacheRoot, `lucide-${revision}`);
  if (
    (await exists(resolve(extractedDir, 'icons'))) &&
    (await verifyLicenseFile(extractedDir, expectedLicenseSha256))
  ) {
    return extractedDir;
  }

  await mkdir(cacheRoot, { recursive: true });
  const archivePath = resolve(cacheRoot, `lucide-${revision}.tar.gz`);

  if (!(await exists(archivePath))) {
    const cleanRepo = repository.replace(/\/$/, '');
    const archiveUrl = `${cleanRepo}/archive/${revision}.tar.gz`;
    const response = await fetch(archiveUrl);
    if (!response.ok) {
      throw new Error(
        `Failed to fetch pinned Lucide archive (${response.status} ${response.statusText})`,
      );
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    await writeFile(archivePath, buffer);
  }

  const prefix = `lucide-${revision}`;
  await execFileAsync('tar', [
    '-xzf',
    archivePath,
    '-C',
    cacheRoot,
    `${prefix}/LICENSE`,
    `${prefix}/icons`,
  ]);

  if (!(await verifyLicenseFile(extractedDir, expectedLicenseSha256))) {
    throw new Error(
      `Extracted Lucide LICENSE does not match pinned SHA-256 ${expectedLicenseSha256}`,
    );
  }

  return extractedDir;
}
