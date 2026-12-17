import { spawnSync } from 'node:child_process';
import { access, readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function hasGeneratedDataset(repoRoot: string): Promise<boolean> {
  const requiredFiles = [
    'src/lib/data/icons.meta.json',
    'src/lib/data/icons.index.v3.json',
    'src/lib/data/manifest.json',
  ];
  const filesExist = await Promise.all(
    requiredFiles.map((path) => exists(resolve(repoRoot, path))),
  );
  if (filesExist.some((found) => !found)) return false;

  try {
    const iconFiles = await readdir(resolve(repoRoot, 'static/icons/lucide'));
    return iconFiles.some((file) => file.endsWith('.svg'));
  } catch {
    return false;
  }
}

function runScript(repoRoot: string, script: string): void {
  const result = spawnSync(process.execPath, ['--import', 'tsx', `scripts/${script}.ts`], {
    cwd: repoRoot,
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${script} failed${result.status === null ? '' : ` (exit ${result.status})`}`);
  }
}

async function main(): Promise<void> {
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

  if (!(await hasGeneratedDataset(repoRoot))) {
    console.info('Generated icon data is missing; preparing the pinned Lucide dataset.');
    runScript(repoRoot, 'import-icons');
    runScript(repoRoot, 'build-icon-index');
  }

  runScript(repoRoot, 'verify-icons');
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
