import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import type { SolverInput } from './solver';

const resourceLimits = { maxOldGenerationSizeMb: 256 };

/** The build puts the worker next to the server file. In development its TypeScript source is bundled first. */
export async function startWorker(input: SolverInput): Promise<Worker> {
  const built = new URL('./solver.worker.js', import.meta.url);
  if (existsSync(built)) return new Worker(built, { workerData: input, resourceLimits });

  const { build } = await import('esbuild');
  const { outputFiles } = await build({
    entryPoints: [fileURLToPath(new URL('./solver.worker.ts', import.meta.url))],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
  });
  // An empty `execArgv` keeps the options of the development runner out of the thread.
  return new Worker(outputFiles[0]!.text, { eval: true, execArgv: [], workerData: input, resourceLimits });
}
