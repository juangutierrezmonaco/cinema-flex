# 0002. Current dependencies, without changing how the site looks

- **Status:** Accepted
- **Date:** 2026-12-16
- **Issue:** [#2](../../../../issues/2)

## Context

The dependencies were from 2022 (Firebase 9, Vite 3, React 18.2, React Router 6.3) and the lock had 37 known vulnerabilities, three of them critical (protobufjs and websocket-driver under Firebase, `@babel/traverse` under Vite). Two libraries were abandoned: `react-credit-cards` only accepts React 15 or 16 as a peer, which forced `--legacy-peer-deps` (and an `.npmrc` for Vercel), and `use-state-with-callback` has not changed since 2022. The revival needs current versions before the Firestore rules (#3) are written on top of them, and the site should look the same afterwards.

## Decision

Every dependency moves to its latest version (Firebase 13, Vite 8 with `@vitejs/plugin-react` 6, React 19, React Router 7), except Tailwind and DaisyUI, which stay on their majors (Tailwind 3.4, DaisyUI 2.52) because the next ones restyle the components. The abandoned libraries go: `react-credit-cards-2`, a maintained fork with the same props, replaces `react-credit-cards`; a ten-line hook in `PurchaseContext.jsx` replaces `use-state-with-callback`; `crypto.randomUUID()` replaces `uuid` for the mock payment id; and the unused `prop-types` goes. `npm audit` is a required step of `ci`.

## Alternatives

| Option | Pros | Cons |
|---|---|---|
| **Latest versions, Tailwind 3 and DaisyUI 2 kept** | No known vulnerabilities; the site looks the same; no peer-dependency workaround | A later move to Tailwind 4 and DaisyUI 5 is still pending |
| Tailwind 4 and DaisyUI 5 too | Everything on its latest major | Components change their look, and the config moves to CSS: a redesign, not an update |
| Only the fixes inside each major (`npm audit fix`) | Smallest change | Firebase's vulnerabilities need its next major, and the abandoned libraries stay |

## Consequences

- `npm ci` works with no flags, and the `.npmrc` is gone.
- The bundle grew from about 670 kB to about 1 MB (290 kB gzipped), mostly Firebase. Splitting it is a separate improvement.
- `npm run sass` still compiles, with deprecation warnings for `@import`, which Dart Sass 3 will remove.
- React 19 ignores `propTypes` and function `defaultProps`; the code uses neither.
