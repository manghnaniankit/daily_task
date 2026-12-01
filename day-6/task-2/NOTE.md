# Pet Care Booking Service — Docker Compose Note

## 1. Services

| Service | Image / Build | Purpose | Ports |
|---|---|---|---|
| `db` | `mongo:7` | Stores owner profiles and service slots | None published (internal network only) |
| `app` | Built from `Dockerfile` (`node:20-alpine`, non-root `node` user) | Express + Mongoose REST API | `${APP_PORT}:3000` |

## 2. Environment Variables Flow

- `.env` (gitignored, copied from `.env.example`) holds `MONGO_USER`, `MONGO_PASSWORD`, `MONGO_DB`, and `APP_PORT`.
- Docker Compose substitutes `${VAR}` into `compose.yaml`:
  - `db` receives `MONGO_INITDB_ROOT_USERNAME` and `MONGO_INITDB_ROOT_PASSWORD`.
  - `app` receives `MONGO_URI=mongodb://${MONGO_USER}:${MONGO_PASSWORD}@db:27017/${MONGO_DB}?authSource=admin`.

## 3. Named Volume (`mongo_data`)

- Declared under top-level `volumes:` and mounted at `/data/db` inside `db`.
- Keeps MongoDB data outside the container lifecycle so `docker compose down` + `docker compose up -d` preserves all owners and slots (only `down -v` removes it).

## 4. Healthchecks & `service_healthy`

- `db` runs `mongosh --quiet --eval "db.adminCommand('ping').ok"` every `5s` (`start_period: 10s`).
- `app` uses `depends_on: db: condition: service_healthy`, so `app` does not start until MongoDB is actually accepting queries — avoiding the race where `app` starts first and exits on initial connection failure.
- `app` also has a `wget -q --spider http://127.0.0.1:3000/health` healthcheck.

## 5. How to Run

```bash
cp .env.example .env
docker compose up -d --build
docker compose ps
```

## 6. Edge Case: DB Goes Down While App Is Running

- Stopping `db` (`docker compose stop db`) drops Mongoose's connection.
- `app` stays up (does not crash) and `GET /health` returns `503 { "status": "db unavailable" }`, causing Docker to mark `app` as `unhealthy`.
- Starting `db` again (`docker compose start db`) allows Mongoose to reconnect automatically; `GET /health` returns `200 { "status": "ok" }` and existing data in `mongo_data` is still present.
