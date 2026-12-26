import { parentPort, workerData } from 'node:worker_threads';
import { solve, type SolverInput } from './solver';

// Runs in its own thread, so the server keeps answering while a plan is made.
const result = solve(workerData as SolverInput, (state) => parentPort!.postMessage({ type: 'progress', state }));
parentPort!.postMessage({ type: 'done', state: result });
