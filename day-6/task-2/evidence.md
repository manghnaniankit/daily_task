# Docker Compose Verification Evidence

> **Note:** Docker Desktop / `docker` was not available in this environment (`/usr/local/bin/docker` symlink target missing), so the commands below could not be executed here. Run them inside `day-6/task-2/` once Docker is running and paste the real output under each step.

## 1. Build, Start, and Healthchecks

```bash
cp .env.example .env
docker compose up -d --build
docker compose ps
docker compose logs db app
```

_Paste real output here (confirming `db` and `app` are `healthy` and `app` started after `db`)._

## 2. Health, Create Owner & Slot, and Read Back

```bash
curl -i http://localhost:3000/health

curl -s -X POST http://localhost:3000/owners \
  -H "Content-Type: application/json" \
  -d '{"name":"Ankit","phone":"9876543210","petName":"Bruno"}'

# Replace <OWNER_ID> with the _id returned above
curl -s -X POST http://localhost:3000/slots \
  -H "Content-Type: application/json" \
  -d '{"ownerId":"<OWNER_ID>","service":"grooming","startsAt":"2026-12-05T10:00:00Z","reminderMinutesBefore":30}'

curl -s http://localhost:3000/owners
curl -s http://localhost:3000/slots
```

_Paste real output here._

## 3. Persistence Across `down` / `up`

```bash
docker compose down
docker compose up -d
curl -s http://localhost:3000/owners
docker volume ls
```

_Paste real output here (confirming owners still exist and `mongo_data` volume is listed)._

## 4. Edge Case: Stop `db` -> `503` / `unhealthy` -> Start `db` -> `200`

```bash
docker compose stop db
curl -i http://localhost:3000/health
sleep 15
docker compose ps

docker compose start db
sleep 10
curl -i http://localhost:3000/health
curl -s http://localhost:3000/owners
```

_Paste real output here._

## 5. Optional: Clean Up Volume (`down -v`)

```bash
docker compose down -v
docker compose up -d
curl -s http://localhost:3000/owners
```

_Paste real output here (confirming `[]` after volume removal)._
