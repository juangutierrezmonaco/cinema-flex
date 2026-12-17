# 0003. Anonymous users and real Firestore rules

Design of [#3](../../../../issues/3): reopen Firestore, which rejects everything since its test-mode rule expired on 2025-10-20, with real rules and without the site's own accounts.

## How it works

- Every visitor signs in anonymously with Firebase Auth when the site opens; their uid owns their orders, which they see in "Mis tickets" in that browser. The registration and login forms, and the `users` collection, are gone. The cart lives in the browser.
- A strip above the navbar says it is a demo: nothing is charged and tickets stay in this browser.
- A purchase is one batched write of the order and its screening's seats, checked from both sides by the rules ([ADR 0004](../adr/0004-a-purchase-is-one-batch-checked-by-the-rules.md)), against the room's price and seat list ([ADR 0003](../adr/0003-each-room-is-a-document.md)). The data model is in [data-model.md](../data-model.md).
- Rules, index and data ship from the repo: the Firebase CLI publishes the rules and the index, and a seed script loads the rooms and the screenings ([ADR 0005](../adr/0005-firestore-data-and-rules-ship-from-the-repo.md)).

```mermaid
sequenceDiagram
    participant V as Visitor's browser
    participant A as Firebase Auth
    participant F as Firestore rules
    V->>A: signInAnonymously
    A-->>V: uid
    V->>F: read salas and screenings
    V->>F: batch: create order + add seats to screening (ultimoPedido = order id)
    F->>F: order: owner, 1–10 seats, no repeats, seats in the room and free, price = cantidad × room price, future screening, screening after the batch holds the seats
    F->>F: screening: only seats added, the added seats are the new order's
    F-->>V: both written, or neither
```

## Rollout

The old site is already broken, so these steps go before the merge, in this order:

1. The owner generates a Firebase service-account key and keeps it in his vault.
2. Anonymous sign-in is turned on in the Firebase console (a Claude in Chrome prompt).
3. `firebase deploy --only firestore` publishes the rules and the index (one `firebase login` first).
4. The seed script loads the rooms and replaces the 2022 screenings with this week's.
5. The merge: Vercel deploys the new site.

## Tests

The rules run in the Firestore emulator with `@firebase/rules-unit-testing`, as a step of `ci` (with Java 25). They cover a valid purchase and each abuse: an edited price, 0, −1 or 11 tickets, a repeated, occupied or nonexistent seat, a past screening, a screening update without its order or that frees seats, reading or creating another visitor's order, editing or deleting an order, writing rooms, and any write without a session. The seed script runs against the emulator in the same step.

## Decisions taken

- 2026-12-16: demo mode with anonymous Firebase Auth users; the site's own registration goes (issue).
- 2026-12-16: real rules, never test mode, with emulator tests (issue).
- 2026-12-16: the demo notice is a strip above the navbar, always (issue).
- 2026-12-16: at most 10 tickets per purchase.
- 2026-12-16: the seed script also replaces the 2022 screenings once, so the demo works when this ships; #5 makes it weekly.
- 2026-12-16: one document per room with its price and seats ([ADR 0003](../adr/0003-each-room-is-a-document.md)).
- 2026-12-16: a purchase is one batch, checked from both sides by the rules ([ADR 0004](../adr/0004-a-purchase-is-one-batch-checked-by-the-rules.md)).
- 2026-12-16: rules and index published with the Firebase CLI; data loaded by a seed script with a service-account key ([ADR 0005](../adr/0005-firestore-data-and-rules-ship-from-the-repo.md)).

## Discarded, by branch

| Decision | Not chosen | Its main pro | Why not | Worth revisiting when |
|---|---|---|---|---|
| Ticket cap | No cap | As before: any amount up to the free seats | One order could take a whole room | Never for a public demo |
| Screenings until #5 | Keep the 2022 ones | No production data change in #3 | The demo would show 2022 dates and phantom taken seats | — |
| Room data | Copied into every screening | Rules read one document | ~300 seats repeated per screening; price changes rewrite them all | If the extra reads ever matter |
| Room data | Written into the rules | No data to load | Price changes become rules changes; huge rules | — |
| Purchase | A Vercel function with admin rights | Validation in plain JavaScript | An admin key in Vercel and a second place with logic | If the purchase grows real payment or server-only steps |
| Loading data | By hand in the console | No key | Three lists of ~300 seats | — |
| Publishing rules | Pasted with Chrome | No terminal login | Can drift from the tested rules; the index goes separately | — |

## What came up along the way

- The seat picker numbers the right block as `j + middleColumns + rightColumns + 1`, which only matches `leftColumns + middleColumns + j + 1` because every room is symmetric. The seed builds the seat list with the general formula, and the picker gets the same fix, so they cannot drift.
- A visitor who scripts many purchases can still fill a room; the weekly cartelera of #5 clears it.
- Testing a purchase in the preview showed a regression from #2: `react-credit-cards-2` skips its validity callback when the typed number is already spaced like its drawing, so every card read as invalid. The form now checks the number itself and, since it is a demo, accepts any complete number, invented ones included (13 to 19 digits); `payment` is now a direct dependency (it formats the number), and the autocomplete uses future expiry years.

## Open questions

- None for now. Whether a composite index from 2022 still exists does not matter: the CLI publishes the one in the repo.
