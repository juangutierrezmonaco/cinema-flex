#!/usr/bin/env node
// docs-check: fail a PR that changes design paths without changing docs/,
// unless it carries the `no-docs` label. Docs live with the code: see docs/contributing.md.
//
// Usage (CI): BASE_SHA=<sha> HEAD_SHA=<sha> PR_LABELS='["a","b"]' node scripts/docs-check.mjs

import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const NO_DOCS_LABEL = 'no-docs';

// --- Per project: the paths whose change is a design change and needs docs/ in the same PR. ---
// e.g. the database (migrations/, supabase/), the domain rules (src/domain/), the app's config,
// and the workflows. Dependencies added to or removed from package.json count too.
// Here: the Firestore rules and config, the app state that reads and writes Firestore, the
// Vercel functions and config, and the workflows.
const DESIGN_PATTERNS = [
  /^firestore\.rules$/,
  /^firebase\.json$/,
  /^src\/context\//,
  /^api\//,
  /^vercel\.json$/,
  /^\.github\/workflows\//,
];

const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
];

/** True when a changed file is a design path that needs docs. */
export function isDesignPath(file) {
  return DESIGN_PATTERNS.some((pattern) => pattern.test(file));
}

/** True when a changed file counts as a docs update. */
export function isDocsPath(file) {
  return file.startsWith('docs/');
}

/** The set of dependency names in a package.json text; empty when there is none. */
export function dependencyNames(packageJsonText) {
  if (!packageJsonText) return new Set();
  const pkg = JSON.parse(packageJsonText);
  return new Set(DEPENDENCY_FIELDS.flatMap((field) => Object.keys(pkg[field] ?? {})));
}

/** Dependencies added or removed between two package.json texts. Version changes don't count. */
export function changedDependencies(beforeText, afterText) {
  const before = dependencyNames(beforeText);
  const after = dependencyNames(afterText);
  return {
    added: [...after].filter((name) => !before.has(name)).sort(),
    removed: [...before].filter((name) => !after.has(name)).sort(),
  };
}

/**
 * Decide whether a PR passes.
 * @param {{files: string[], labels: string[], packageBefore?: string, packageAfter?: string}} pr
 * @returns {{ok: boolean, reasons: string[], skipped?: string}}
 */
export function evaluate({ files, labels, packageBefore = '', packageAfter = '' }) {
  if (labels.includes(NO_DOCS_LABEL)) {
    return { ok: true, reasons: [], skipped: `label "${NO_DOCS_LABEL}"` };
  }

  const reasons = files.filter(isDesignPath).map((file) => `design path changed: ${file}`);

  if (files.includes('package.json')) {
    const { added, removed } = changedDependencies(packageBefore, packageAfter);
    added.forEach((name) => reasons.push(`dependency added: ${name}`));
    removed.forEach((name) => reasons.push(`dependency removed: ${name}`));
  }

  if (reasons.length === 0 || files.some(isDocsPath)) {
    return { ok: true, reasons };
  }
  return { ok: false, reasons };
}

function git(args, { quiet = false } = {}) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', quiet ? 'ignore' : 'inherit'],
  });
}

/** A file's text at a commit, or '' when it does not exist there. */
function fileAt(sha, path) {
  try {
    return git(['show', `${sha}:${path}`], { quiet: true });
  } catch {
    return '';
  }
}

function main() {
  const { BASE_SHA: base, HEAD_SHA: head, PR_LABELS: labelsJson = '[]' } = process.env;
  if (!base || !head) {
    console.error('docs-check: BASE_SHA and HEAD_SHA are required.');
    process.exit(2);
  }

  const mergeBase = git(['merge-base', base, head]).trim();
  // --no-renames lists both names of a moved file, so moving a file out of a design path still counts.
  const files = git(['diff', '--no-ext-diff', '--no-renames', '--name-only', mergeBase, head])
    .split('\n')
    .filter(Boolean);
  const result = evaluate({
    files,
    labels: JSON.parse(labelsJson),
    packageBefore: fileAt(mergeBase, 'package.json'),
    packageAfter: fileAt(head, 'package.json'),
  });

  if (result.skipped) {
    console.log(`docs-check: skipped (${result.skipped}).`);
    return;
  }
  if (result.ok) {
    console.log(
      result.reasons.length
        ? `docs-check: ok, docs/ was updated for:\n  ${result.reasons.join('\n  ')}`
        : 'docs-check: ok, no design changes.',
    );
    return;
  }
  console.error(
    [
      'docs-check: this PR makes design changes but does not touch docs/:',
      ...result.reasons.map((reason) => `  - ${reason}`),
      '',
      'Update the living doc it changes (docs/architecture.md, docs/data-model.md, ...)',
      `or add an ADR in docs/adr/. If no docs are needed, add the "${NO_DOCS_LABEL}" label`,
      'and say why in the PR description.',
    ].join('\n'),
  );
  process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main();
}
