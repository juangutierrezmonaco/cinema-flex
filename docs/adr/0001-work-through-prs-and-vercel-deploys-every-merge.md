# 0001. Work through PRs, and Vercel deploys every merge

- **Status:** Accepted
- **Date:** 2026-12-16
- **Issue:** [#1](../../../../issues/1)

## Context

This is a 2022 course project, revived to be shown as a demo. It is public, has one maintainer and no users who depend on a release schedule. Its site is on Vercel, which has deployed every push to `master` since 2022, and the repo had no checks: anything could reach the site.

## Decision

Changes reach `master` only through a PR with the `ci` check green (a ruleset with no bypass), and Vercel keeps deploying every merge to the site and every PR branch to a preview. There are no versions, tags or deploy script.

## Alternatives

| Option | Pros | Cons |
|---|---|---|
| **Vercel deploys every merge** | Nothing to remember after a merge; each PR is tried in its preview first | A merge reaches the site at once, so outside settings a PR needs go first |
| Deploy by hand, with versions and tags | Control over when the site changes | Steps and release notes that a demo with no users does not need |

## Consequences

- The ruleset and `ci` are what stand between a change and the site.
- A PR that depends on a setting outside the repo (a Vercel variable, a Firebase setting) says so, and that setting is made before the merge.
- If the demo ever gets real users or a release cadence, this is revisited.
