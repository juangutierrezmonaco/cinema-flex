# 0005. Firestore data and rules ship from the repo

- **Status:** Accepted
- **Date:** 2026-12-16
- **Issue:** [#3](../../../../issues/3)

## Context

The new rules need the rooms in production ([ADR 0003](0003-each-room-is-a-document.md)), the 2022 screenings have seats taken by orders that no longer exist, and "Mis tickets" needs a composite index. Rules pasted into the console by hand can drift from the ones the tests cover, and three lists of about 300 seats cannot be typed in. Production is written only by the owner.

## Decision

`firestore.rules`, `firestore.indexes.json` and `firebase.json` live in the repo and are published with the Firebase CLI (`firebase deploy --only firestore`), so production gets exactly what the emulator tests ran against. A Node seed script with the Admin SDK loads the rooms and replaces the screenings with the next days' ones; the owner runs it against production with a service-account key kept in his password vault, and #5 reuses it in a weekly Action.

## Alternatives

| Option | Pros | Cons |
|---|---|---|
| **CLI and a seed script from the repo** | What is published is what was tested; repeatable; the same script for the emulator, production and #5 | A one-time `firebase login` and a service-account key to generate |
| Rules pasted and data typed in the console | No login or key | Rules can drift from the tested ones; the seat lists are impractical by hand; the index goes separately |

## Consequences

- Before the merge that ships the new site: turn on anonymous sign-in, publish the rules and the index, and run the seed. The old site is already broken, so nothing that works stops working in between.
- The service-account key never enters the repo or the chat: it is read from the vault into a temporary file only while the script runs.
- The script refuses to touch production unless it is asked to explicitly.
