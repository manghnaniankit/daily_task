# Auth & Authorization Test Evidence

All tests ran against `node server.js` using dummy passwords in `.env`, with tokens truncated to the first 20 characters.

## 1. Register Students (`201 Created`)

```bash
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","email":"alice@campus.edu","password":"dummy_password_1"}'

curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Bob","email":"bob@campus.edu","password":"dummy_password_2"}'
```

```text
{"id":2,"name":"Alice","email":"alice@campus.edu","role":"student"}
Status: 201
{"id":3,"name":"Bob","email":"bob@campus.edu","role":"student"}
Status: 201
```

## 2. Login (`200 OK`) & Wrong Password (`401 Unauthorized`)

```bash
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@campus.edu","password":"dummy_password_1"}'

curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@campus.edu","password":"wrong_password"}'
```

```text
{"token":"eyJhbGciOiJIUzI1NiIs..."}
Status: 200
{"error":"invalid email or password"}
Status: 401
```

## 3. Protected Route with No Token (`401`) & Expired Token (`401`)

No token:
```bash
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/events \
  -H "Content-Type: application/json" \
  -d '{"title":"Tech Talk","capacity":1}'
```

```text
{"error":"Missing or invalid authorization header"}
Status: 401
```

Expired token (server started with `JWT_EXPIRES_IN=2s node server.js`, waited 3s):
```bash
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..." \
  -d '{"title":"Late Event","capacity":10}'
```

```text
{"error":"Invalid or expired token"}
Status: 401
```

## 4. Role Check: Student (`403`) vs Organizer (`201`)

```bash
# Student token
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..." \
  -d '{"title":"Tech Talk","capacity":1}'

# Organizer token
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..." \
  -d '{"title":"Tech Talk","capacity":1}'
```

```text
{"error":"Forbidden: insufficient role"}
Status: 403
{"id":1,"title":"Tech Talk","capacity":1,"createdBy":1}
Status: 201
```

## 5. Confirmed vs Waitlisted Registration (`201`)

```bash
# Student 1 registers (capacity 1 -> confirmed)
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/events/1/register \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."

# Student 2 registers (full -> waitlisted)
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/events/1/register \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

```text
{"id":1,"eventId":1,"userId":2,"status":"confirmed","createdAt":"2026-12-01T04:14:21.304Z"}
Status: 201
{"id":2,"eventId":1,"userId":3,"status":"waitlisted","createdAt":"2026-12-01T04:14:21.312Z"}
Status: 201
```

## 6. Ownership Check (`403`) & Waitlist Promotion (`200`)

```bash
# Student 2 tries to cancel Student 1's registration
curl -s -w "\nStatus: %{http_code}\n" -X DELETE http://localhost:3000/registrations/1 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."

# Student 1 (owner) cancels -> Student 2 (id 2) promoted
curl -s -w "\nStatus: %{http_code}\n" -X DELETE http://localhost:3000/registrations/1 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

```text
{"error":"Forbidden: you do not own this registration"}
Status: 403
{"message":"Registration cancelled","promotedRegistrationId":2}
Status: 200
```

## 7. Secret Safety (`git check-ignore` & `git ls-files`)

```bash
git check-ignore -v .env
git ls-files .
```

```text
day-6/task-1/.gitignore:1:.env	.env
```
(`.env` is ignored and does not appear in `git ls-files`.)
