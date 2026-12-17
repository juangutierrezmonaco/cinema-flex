# Docs

- [Contributing](contributing.md): issues, branches, PRs, the required checks and the deploy.
- [Data model](data-model.md): the Firestore collections and what the rules check.
- [Outside services](services.md): Firebase, TMDB and Vercel, with their free limits.
- [Decisions](adr/): one ADR per decision.
  - [0001](adr/0001-work-through-prs-and-vercel-deploys-every-merge.md) Work through PRs, and Vercel deploys every merge
  - [0002](adr/0002-current-dependencies-same-look.md) Current dependencies, without changing how the site looks
  - [0003](adr/0003-each-room-is-a-document.md) Each room is a document with its price and seats
  - [0004](adr/0004-a-purchase-is-one-batch-checked-by-the-rules.md) A purchase is one batch, checked from both sides by the rules
  - [0005](adr/0005-firestore-data-and-rules-ship-from-the-repo.md) Firestore data and rules ship from the repo
- [Designs](design/): the full story of each designed issue.
  - [0003](design/0003-anonymous-users-and-rules.md) Anonymous users and real Firestore rules
