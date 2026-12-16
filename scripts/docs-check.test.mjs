import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { changedDependencies, evaluate, isDesignPath } from './docs-check.mjs';

const pkg = (deps, devDeps = {}) =>
  JSON.stringify({
    name: 'app',
    scripts: { lint: 'eslint .' },
    dependencies: deps,
    devDependencies: devDeps,
  });

describe('isDesignPath', () => {
  it('matches design paths', () => {
    for (const file of [
      'firestore.rules',
      'firebase.json',
      'src/context/PurchaseContext.jsx',
      'api/tmdb.js',
      'vercel.json',
      '.github/workflows/ci.yml',
    ]) {
      assert.equal(isDesignPath(file), true, file);
    }
  });

  it('ignores other paths', () => {
    for (const file of [
      'src/components/Cart/Cart.jsx',
      'README.md',
      'docs/data-model.md',
      'src/contextx/a.jsx',
      'firestore.rules.bak',
    ]) {
      assert.equal(isDesignPath(file), false, file);
    }
  });
});

describe('changedDependencies', () => {
  it('reports added and removed names, not version changes', () => {
    const before = pkg({ alpha: '54.0.1', react: '19.0.0' }, { jest: '29.0.0' });
    const after = pkg({ alpha: '54.0.3', beta: '5.0.0' }, { jest: '29.1.0' });
    assert.deepEqual(changedDependencies(before, after), {
      added: ['beta'],
      removed: ['react'],
    });
  });

  it('treats a missing package.json as no dependencies', () => {
    assert.deepEqual(changedDependencies('', pkg({ alpha: '54.0.1' })), {
      added: ['alpha'],
      removed: [],
    });
  });
});

describe('evaluate', () => {
  it('passes when nothing design-related changed', () => {
    assert.deepEqual(evaluate({ files: ['src/components/Cart/Cart.jsx'], labels: [] }), {
      ok: true,
      reasons: [],
    });
  });

  it('fails a rules change without docs', () => {
    const result = evaluate({ files: ['firestore.rules'], labels: [] });
    assert.equal(result.ok, false);
    assert.deepEqual(result.reasons, ['design path changed: firestore.rules']);
  });

  it('passes a rules change with docs', () => {
    const result = evaluate({
      files: ['firestore.rules', 'docs/data-model.md'],
      labels: [],
    });
    assert.equal(result.ok, true);
  });

  it('passes with the no-docs label', () => {
    const result = evaluate({
      files: ['src/context/PurchaseContext.jsx'],
      labels: ['enhancement', 'no-docs'],
    });
    assert.equal(result.ok, true);
    assert.match(result.skipped, /no-docs/);
  });

  it('passes a version bump (Dependabot)', () => {
    const result = evaluate({
      files: ['package.json', 'package-lock.json'],
      labels: [],
      packageBefore: pkg({ alpha: '54.0.1' }),
      packageAfter: pkg({ alpha: '54.0.3' }),
    });
    assert.deepEqual(result, { ok: true, reasons: [] });
  });

  it('fails a new dependency without docs', () => {
    const result = evaluate({
      files: ['package.json'],
      labels: [],
      packageBefore: pkg({ alpha: '54.0.1' }),
      packageAfter: pkg({ alpha: '54.0.1', beta: '5.0.0' }),
    });
    assert.equal(result.ok, false);
    assert.deepEqual(result.reasons, ['dependency added: beta']);
  });

  it('passes a new dependency with an ADR', () => {
    const result = evaluate({
      files: ['package.json', 'docs/adr/0007-state-library.md'],
      labels: [],
      packageBefore: pkg({ alpha: '54.0.1' }),
      packageAfter: pkg({ alpha: '54.0.1', beta: '5.0.0' }),
    });
    assert.equal(result.ok, true);
  });
});
