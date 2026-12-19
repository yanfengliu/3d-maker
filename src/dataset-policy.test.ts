import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('PolyFork dataset policy', () => {
  it('keeps dataset/ untracked in Git and listed in .gitignore', () => {
    const tracked = execFileSync('git', ['ls-files', 'dataset/'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      windowsHide: true,
    }).trim();

    expect(
      tracked,
      `dataset/ must stay outside Git; found tracked files:\n${tracked}`,
    ).toBe('');

    const gitignore = readFileSync(resolve(REPO_ROOT, '.gitignore'), 'utf8')
      .split(/\r?\n/)
      .map((line) => line.trim());

    expect(
      gitignore.some((line) => line === '/dataset/' || line === 'dataset/'),
      '.gitignore must ignore dataset/ so downloaded PolyFork assets cannot be committed accidentally',
    ).toBe(true);
  });
});
