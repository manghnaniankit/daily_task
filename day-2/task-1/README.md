# Restaurant Reservation API

Simple REST API for managing restaurant table reservations, built with Node.js and Express using an in-memory array (`5` tables max per date/time slot).

## Endpoints

| Method | Path | Request JSON / Query | Response JSON | Status Codes | Validation Rules |
|---|---|---|---|---|---|
| `POST` | `/reservations` | `{ "name": "Ankit", "date": "2026-11-28", "time": "19:00", "partySize": 4 }` | `{ "id": 1, "name": "Ankit", "date": "2026-11-28", "time": "19:00", "partySize": 4, "createdAt": "..." }` | `201`, `400`, `409` | `name` non-empty string; `partySize` integer `1..10`; `date` (`YYYY-MM-DD`) and `time` (`HH:MM`) valid and in the future; slot must have `< 5` bookings (`409` if full) |
| `GET` | `/availability` | Query: `?date=2026-11-28&time=19:00&partySize=4` | `{ "date": "2026-11-28", "time": "19:00", "partySize": 4, "available": true, "tablesLeft": 4 }` | `200`, `400` | `partySize` integer `1..10`; `date` (`YYYY-MM-DD`) and `time` (`HH:MM`) valid and in the future |
| `GET` | `/reservations/:id` | None | `{ "id": 1, "name": "Ankit", "date": "2026-11-28", "time": "19:00", "partySize": 4, "createdAt": "..." }` | `200`, `404` | `id` must match an existing reservation |
| `DELETE` | `/reservations/:id` | None | `{ "message": "Reservation cancelled", "id": 1 }` | `200`, `404`, `409` | `id` must exist; reservation time must be more than `2` hours in the future (`409` if `<= 2` hours away) |

## Error Response Format

All errors return a consistent JSON shape:

```json
{
  "error": "No tables available for this slot",
  "code": "SLOT_FULL"
}
```

## Reservation & Cancellation Flow

```mermaid
flowchart TD
    A[Client Request] --> B{Endpoint}
    B -->|POST /reservations| C[Validate name, partySize 1-10, future date/time]
    C -->|Invalid| D[400 INVALID_INPUT / INVALID_PARTY_SIZE / PAST_DATETIME]
    C -->|Valid| E{Tables left > 0?}
    E -->|No| F[409 SLOT_FULL]
    E -->|Yes| G[Save reservation & return 201]

    B -->|DELETE /reservations/:id| H{Reservation exists?}
    H -->|No| I[404 NOT_FOUND]
    H -->|Yes| J{More than 2 hours away?}
    J -->|No| K[409 CANCEL_TOO_LATE]
    J -->|Yes| L[Remove reservation & return 200]
```
