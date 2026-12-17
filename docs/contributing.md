# Contributing

How work is organized in this repo: issues, labels, branches and PRs, the checks a PR must pass, and how it reaches the site. Setup and commands: the README, «Correrlo en la compu».

## Issues

- Written in Spanish, with the sections **Objetivo**, **Qué hay que resolver** (checkboxes), **Comportamiento esperado**, **Dónde mirar**, **Relacionados** and **Decisiones** (dated).
- There is no GitHub Project: later ideas wait in an umbrella issue «💡 Ideas a futuro» (label `paraguas`), opened with the first one.
- Out-of-scope findings become a new issue, not part of the current PR.

## Labels

| Label | For |
|---|---|
| `bug`, `enhancement`, `ux`, `refactor`, `seguridad`, `documentation` | The kind of change |
| `prioridad: alta`, `prioridad: media`, `prioridad: baja` | How soon |
| `paraguas` | The umbrella of future ideas |
| `needs-design` | Designed with `/pensemos` before it is built |
| `no-docs` | A PR that needs no docs update, with the reason in its description |

## Branches, commits and PRs

- One branch per issue, from an up-to-date `master`: `feature/<n>-<topic>` or `fix/<n>-<topic>`.
- Commits: `type(scope): summary`, with the reason in the body. Review fixes go in their own commit: `fix(<scope>): review fixes of <branch> (PR <n>)`.
- PRs: the same `type(scope)` title, and a short body in Spanish: **Por qué** first (the problem, beyond the implementation), then what changes, tests and `Closes #n`.
- `scripts/ship-pr.sh "type(scope): summary" body.md` opens the PR as a draft, where no required check runs: the review happens there, and Vercel builds a preview of the branch to try it. After the owner's yes, `scripts/ship-pr.sh --merge` marks it ready, the checks run once, and it merges if they pass.

## Required checks

`master` is protected by a ruleset with no bypass: changes come only through PRs, with the `ci` check green. It is one job with a step per check, and every step runs even when an earlier one fails. The repo is public, so Actions minutes are free.

| Required check | Workflow | Steps |
|---|---|---|
| `ci` | `ci` | `install`, `build`, `rules`, `dependency-audit`, `scripts`, `shellcheck`, `gitleaks`, `actions-pinned`, `docs-check`, `markdown-lint`, `internal-links` |

A new check is a new step in the job; renaming the job updates the ruleset in the same PR. Locally, `scripts/check.sh` runs them, one line each.

## Security

- `gitleaks` scans the new commits for secrets, and GitHub's secret scanning with push protection stops a push that carries a known key.
- There is no automated personal-data check (decided in #1): names and emails stay out of tracked files and commit messages by review.
- `dependency-audit` fails on any known vulnerability in the dependencies (`npm audit`). Dependabot alerts and security updates are on, and `.github/dependabot.yml` moves the pinned Actions once a week.
- Every third-party Action is pinned to a commit SHA (`scripts/actions-pinned.test.mjs`).

## Firestore

- `npm run test:rules` starts the Firestore emulator (Java 25), runs the rules tests and the seed script against it, and stops it. Every change to `firestore.rules` comes with its tests.
- Rules and the index are published with the Firebase CLI, and the rooms and screenings are loaded by the seed script ([ADR 0005](adr/0005-firestore-data-and-rules-ship-from-the-repo.md)). Only the owner writes production:
  - `npx firebase login` once, then `npx firebase deploy --only firestore --project <project id>`;
  - `GOOGLE_APPLICATION_CREDENTIALS=<key file> npm run seed -- --production` (add `--dry-run` to see what it would change). The key comes from the password vault into a temporary file, and is deleted after.

## Deploy

No versions or tags: Vercel deploys every merge to `master` to the site, and every PR branch to a preview ([ADR 0001](adr/0001-work-through-prs-and-vercel-deploys-every-merge.md)). A change that needs something set outside the repo first (a Vercel variable, a Firebase setting) says so in its PR, and that step is done before the merge.
