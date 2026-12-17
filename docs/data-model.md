# Data model

Firestore holds three collections. Movies are not stored: they come from TMDB. The rules in `firestore.rules` enforce everything marked "checked" below; [ADR 0004](adr/0004-a-purchase-is-one-batch-checked-by-the-rules.md) explains how a purchase is validated.

```mermaid
erDiagram
    salas ||--o{ screenings : "salaId"
    screenings ||--o{ orders : "funcion.funcionId"
    salas {
        string nombre
        number precio
        map layout
        list asientos
    }
    screenings {
        string salaId
        string sala
        string tipo
        string lenguaje
        timestamp horario
        list asientosOcupados
        number asientosDisponibles
        string ultimoPedido
    }
    orders {
        string userId
        map funcion
        map movie
        number cantidad
        number precio
        string paymentId
        string codigoParaRetirar
        timestamp fechaDeEmision
    }
```

## `salas/{salaId}`

One per room ([ADR 0003](adr/0003-each-room-is-a-document.md)), written only by the seed script.

| Field | What it is |
|---|---|
| `nombre` | Display name, such as `SALA 1` |
| `precio` | Price of one ticket |
| `layout` | What the seat picker draws: `totalRows`, and for the left, middle and right blocks their columns and the first row they start at |
| `asientos` | Every valid seat id, built from the layout: a row letter and a column number (`A1`, `T20`) |

Anyone can read; nobody writes from the browser.

## `screenings/{screeningId}`

A screening of any movie in a room, at a time. Written by the seed script; the browser can only take seats.

| Field | What it is |
|---|---|
| `salaId` | Its room |
| `sala`, `tipo`, `lenguaje` | Shown in the selects: room name, format (2D, 3D) and language |
| `horario` | When it starts |
| `asientosOcupados` | Seat ids already taken |
| `asientosDisponibles` | Free seats left |
| `ultimoPedido` | Id of the order that took seats last, so the rules can find it in the same batch |

Anyone can read. An update is checked: only those three last fields change, seats are only added, and the added seats are those of an order created in the same batch.

## `orders/{orderId}`

A purchase. Created by the browser together with its screening update, never edited or deleted.

| Field | What it is |
|---|---|
| `userId` | The anonymous visitor's uid (checked: the signed-in user) |
| `funcion` | A copy of the screening: `funcionId`, `salaId`, `sala`, `tipo`, `lenguaje`, `horario` and `seatsNumbers` (checked against the screening and its room) |
| `movie` | A copy of the TMDB movie: `movieId`, `title`, `poster_path`, `backdrop_path` |
| `cantidad` | Number of tickets (checked: 1 to 10, equal to the seats) |
| `precio` | Total paid (checked: `cantidad` times the room's price) |
| `paymentId`, `codigoParaRetirar` | The mock payment id and the pick-up code shown on the ticket |
| `fechaDeEmision` | When it was bought (checked: the server time of the write) |

Each visitor reads only their own orders. "Mis tickets" lists them by `userId` and newest first, which needs the composite index in `firestore.indexes.json`.
