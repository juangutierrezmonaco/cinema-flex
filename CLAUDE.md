# CLAUDE.md

Cinema Flex is a 2022 course project (React course): a responsive cinema ticket site. Movies come from the TMDB API; screenings and orders live in Firebase Firestore; the site is a Vite + React app hosted on Vercel. Since December 2026 it is being revived as a demo to show, after its Firestore test-mode rule expired (20/10/2025) and Firestore started rejecting every request.

## Tareas

- Tareas: GitHub (this repo's issues)
- No GitHub Project. Each new issue is also added by hand to the owner's general board, and later ideas go to an umbrella issue «💡 Ideas a futuro» (label `paraguas`), opened with the first one.
- The revival goes in this order: #1 (workflow), #2 (dependencies), #3 (anonymous users and real Firestore rules), #4 (TMDB through a Vercel function), #5 (screenings that renew themselves).

## Compu

- Guía: README.md («Correrlo en la compu»)

## How it is worked

- The flow is in [docs/contributing.md](docs/contributing.md): issue, branch, draft PR with `scripts/ship-pr.sh`, review, merge with `scripts/ship-pr.sh --merge`. `master` only takes PRs with the `ci` check green.
- **Vercel deploys every merge to `master`** and builds a preview of every PR ([ADR 0001](docs/adr/0001-work-through-prs-and-vercel-deploys-every-merge.md)). There is no `deploy.sh`, version or tag. Anything a PR needs outside the repo (a Vercel variable, a Firebase setting) is done before its merge, and the PR says so.
- `scripts/check.sh` runs the checks locally, one line each.
- Language: code, comments, commits and `docs/` in English; the README, issues and PR bodies in Spanish.
- Commits and PRs go out under the owner's name only: no `Co-Authored-By` trailer and no generated-by line. He wrote the project; the revival only brings it back.

## Rules that win here

- **The repo is public:** no names, emails, nicknames, keys or IDs in anything tracked, commit messages included. There is no personal-data check here (decided in #1), so every diff is read for it before a PR. Firebase and TMDB values live only in Vercel's environment variables and a local `.env`, never in the repo.
- **Production is only read:** the Firebase console (turning on a sign-in provider, publishing rules) and any write to the production Firestore are the owner's steps, handed over as a ready Claude in Chrome prompt or a script he runs.
- **Firestore rules are never the test mode:** every change to `firestore.rules` comes with its emulator tests (from #3).
- **The old TMDB key is in the repo's public history** and another project uses it too: it is regenerated only once the site calls TMDB through the Vercel function (#4).
