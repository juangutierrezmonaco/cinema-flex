import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

// Every third-party Action must be pinned to a full commit SHA: a tag can be moved to other code
// (or deleted). Local actions (./...) are exempt.
const dir = '.github/workflows';
const files = readdirSync(dir).filter((f) => /\.ya?ml$/.test(f));

test('workflows exist', () => {
  assert.ok(files.length > 0);
});

for (const file of files) {
  test(`${file}: every uses: is pinned to a commit SHA`, () => {
    const text = readFileSync(join(dir, file), 'utf8');
    const refs = [...text.matchAll(/^\s*-?\s*uses:\s*([^\s#]+)/gm)].map((m) => m[1]);
    const unpinned = refs.filter((ref) => !ref.startsWith('./') && !/@[0-9a-f]{40}$/.test(ref));
    assert.deepEqual(unpinned, []);
  });
}
