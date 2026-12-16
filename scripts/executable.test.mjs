import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';

// Every shell script must be committed executable, so `scripts/x.sh` runs as the docs say. The mode
// comes from git's index, not the disk: a checkout with core.fileMode=false would hide it.
const entries = execFileSync('git', ['ls-files', '--stage', '--', 'scripts/*.sh'], { encoding: 'utf8' })
  .trim()
  .split('\n')
  .filter(Boolean)
  .map((line) => ({ mode: line.split(' ')[0], file: line.split('\t')[1] }));

test('shell scripts exist', () => {
  assert.ok(entries.length > 0);
});

test('every scripts/*.sh is committed executable (git update-index --chmod=+x)', () => {
  assert.deepEqual(entries.filter((e) => e.mode !== '100755').map((e) => e.file), []);
});
