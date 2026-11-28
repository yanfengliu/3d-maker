import { spawn } from 'node:child_process';

function runTask(label, cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], shell: false });
    let out = '';
    child.stdout.on('data', chunk => { out += String(chunk); });
    child.stderr.on('data', chunk => { out += String(chunk); });
    child.on('error', reject);
    child.on('close', code => {
      resolve({ label, code: code ?? 1, out });
    });
  });
}

// Run independent post-test verification checks in parallel (single tsc pass — no duplicate typecheck during build).
const tasks = [
  runTask('typecheck', 'npm', ['run', 'typecheck']),
  runTask('lint', 'npm', ['run', 'lint']),
  runTask('build:bundles + check:bundle', 'npm', ['run', 'build:bundles']).then(async buildRes => {
    if (buildRes.code !== 0) return buildRes;
    const bundleRes = await runTask('check:bundle', 'npm', ['run', 'check:bundle']);
    return { label: buildRes.label, code: bundleRes.code, out: buildRes.out + bundleRes.out };
  }),
];

const results = await Promise.all(tasks);
let failed = false;
for (const res of results) {
  if (res.out.trim()) process.stdout.write(res.out);
  if (res.code !== 0) {
    failed = true;
    process.stderr.write(`\n[verify-checks] "${res.label}" failed with exit code ${String(res.code)}.\n`);
  }
}
if (failed) process.exit(1);
