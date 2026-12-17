# 0004. A purchase is one batch, checked from both sides by the rules

- **Status:** Accepted
- **Date:** 2026-12-16
- **Issue:** [#3](../../../../issues/3)

## Context

A purchase writes two things: the order, and the seats it takes in the screening. Before, the browser wrote them separately and trusted itself, so anyone could store any price, buy −1 tickets, take an occupied seat or free seats. The site runs on Firebase's free Spark plan, so there are no Cloud Functions to validate on a server, and the site is a public demo with anonymous visitors.

## Decision

The browser writes the order and the screening update in one batched write, and the rules check each side against the other: the order's rules require that, after the batch, its screening holds exactly its seats and names it as the last order; the screening's rules require that the batch creates that order, that seats are only added, and that the added seats are the order's. The order is also checked against its room: a price equal to quantity times the room's price, between 1 and 10 tickets, no repeated seats, seats that exist in the room and were free, and a screening still in the future.

## Alternatives

| Option | Pros | Cons |
|---|---|---|
| **One batch, checked from both sides by the rules** | No server and no secret; two people buying the same seat at once cannot both succeed | The rules are long, so every case has an emulator test |
| A Vercel function that writes with admin rights | The validation is plain JavaScript | An admin key in Vercel, a second place with logic, cold starts; the rules would then deny all writes |

## Consequences

- The screening keeps a `ultimoPedido` field: the id of the order that took seats last, which is how its rules find the order in the same batch.
- A lost race (the seat was taken a moment before) fails the whole batch; the app tells the visitor to pick other seats.
- The rules use `getAfter`, `existsAfter` and `get`: up to four document reads per purchase.
- No order can be edited or deleted from the browser, and each visitor only reads their own.
