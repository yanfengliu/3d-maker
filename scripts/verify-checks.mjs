import { spawn } from 'node:child_process';

function runTask(label, cmd, args, { stream = false } = {}) {
  return new Promise((resolve, reject) => {
    const start = performance.now();
    const child = spawn(cmd, args, {
      stdio: stream ? ['ignore', 'inherit', 'inherit'] : ['ignore', 'pipe', 'pipe'],
      shell: false,
    });
    let out = '';
    if (!stream) {
      child.stdout.on('data', chunk => { out += String(chunk); });
      child.stderr.on('data', chunk => { out += String(chunk); });
    }
    child.on('error', reject);
    child.on('close', code => {
      resolve({ label, code: code ?? 1, out, ms: Math.round(performance.now() - start) });
    });
  });
}

// Run all four independent verification lanes concurrently across available CPU cores:
// 1) Vitest (3 workers so static analysis / builds never starve on 4-vCPU CI runners)
// 2) Strict type-checked ESLint (single-threaded)
// 3) Single-pass tsc --noEmit followed by production app/SDK builds and bundle verification
const tasks = [
  runTask('test', 'npx', ['vitest', 'run', '--maxWorkers', '3'], { stream: true }),
  runTask('lint', 'npm', ['run', 'lint']),
  runTask('typecheck', 'npm', ['run', 'typecheck']).then(async tcRes => {
    if (tcRes.code !== 0) return tcRes;
    const buildRes = await runTask('build:bundles', 'npm', ['run', 'build:bundles']);
    if (buildRes.code !== 0) {
      return { label: 'build:bundles', code: buildRes.code, out: tcRes.out + buildRes.out, ms: tcRes.ms + buildRes.ms };
    }
    const bundleRes = await runTask('check:bundle', 'npm', ['run', 'check:bundle']);
    return {
      label: 'typecheck + build:bundles + check:bundle',
      code: bundleRes.code,
      out: tcRes.out + buildRes.out + bundleRes.out,
      ms: tcRes.ms + buildRes.ms + bundleRes.ms,
    };
  }),
];

const results = await Promise.all(tasks);
let failed = false;
for (const res of results) {
  if (res.out.trim()) process.stdout.write(res.out);
  if (res.code !== 0) {
    failed = true;
    process.stderr.write(`\n[verify] "${res.label}" failed with exit code ${String(res.code)} (${String(res.ms)}ms).\n`);
  }
}
if (failed) process.exit(1);
