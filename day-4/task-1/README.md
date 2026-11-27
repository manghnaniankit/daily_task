# Team Task Board API

Simple Express API for a team task board with task dependencies, status transitions, activity history, request ID logging, plain-JS validation middleware, and centralized error handling.

## Routes

| Method | Path | Request Body | Response | Status Codes |
|---|---|---|---|---|
| `POST` | `/tasks` | `{ "title": "Setup DB", "status": "todo", "dependsOn": [1] }` | Task object with `id`, `title`, `status`, `dependsOn`, `activityHistory` | `201`, `400` |
| `PATCH` | `/tasks/:id/status` | `{ "status": "in_progress" }` | Updated task object with new entry in `activityHistory` | `200`, `400`, `404`, `409` |
| `GET` | `/tasks/:id` | None | Task object with full `activityHistory` | `200`, `404` |

## Middleware Order

1. `requestLogger` — generates `req.id` (`crypto.randomUUID()`), sets `X-Request-Id` header, logs `[requestId] METHOD url status Xms` on finish.
2. `express.json()` — parses JSON body (forwards malformed JSON to error handler).
3. `validate(...)` — plain-JS validation middleware on `POST /tasks` and `PATCH /tasks/:id/status`.
4. Route handlers (`POST /tasks`, `PATCH /tasks/:id/status`, `GET /tasks/:id`).
5. Unknown-route 404 middleware — forwards `ROUTE_NOT_FOUND` to error handler.
6. Centralized error handler `(err, req, res, next)` — returns `{ "error": "...", "code": "...", "requestId": "..." }` (plus `errors` list on validation failures).

## Example Request & Response

Request:
```json
POST /tasks
{
  "title": "Build API",
  "dependsOn": [1]
}
```

Response (`201 Created`):
```json
{
  "id": 2,
  "title": "Build API",
  "status": "todo",
  "dependsOn": [1],
  "activityHistory": []
}
```

## Request Flow

```mermaid
flowchart LR
    A[Request] --> B[request-id / logger]
    B --> C[express.json + validation]
    C --> D[Route Handler]
    D -->|OK| F[Response]
    C -->|Invalid| E[Error Handler]
    D -->|next err| E
    E --> F
```
