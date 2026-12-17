# 0003. Each room is a document with its price and seats

- **Status:** Accepted
- **Date:** 2026-12-16
- **Issue:** [#3](../../../../issues/3)

## Context

The price of a ticket depends on the room (SALA 1 and 2 at 800, SALA 3 at 1000), and so does the seat map. Both lived in the app's code, so nothing stopped a visitor from sending any price or any seat. Firestore rules have to check an order against them, and rules cannot loop over a list or read code: they can only compare against data in Firestore.

## Decision

We keep one document per room in a `salas` collection, with its display name, its price, the layout the seat picker draws, and the full list of valid seat ids. Each screening points to its room by id. The rules read the screening and its room to validate an order; the app reads the rooms to price tickets and draw the seat picker.

## Alternatives

| Option | Pros | Cons |
|---|---|---|
| **A document per room** | One place per price and map; the app and the rules read the same data | The rules read two documents per order (screening and room) |
| Price and seats copied into every screening | The rules read one document | About 300 seat ids repeated in every screening; a price change means rewriting them all |
| Price and seats written into the rules | No data to load | A price change is a rules change, and the seat lists make the rules huge |

## Consequences

- The rooms have to exist in production before the new site goes live: the seed script loads them ([ADR 0005](0005-firestore-data-and-rules-ship-from-the-repo.md)).
- Changing a price or a layout is a change to the seed data, run again.
- Each validated order costs two extra document reads, far below the Spark plan's 50,000 per day.
