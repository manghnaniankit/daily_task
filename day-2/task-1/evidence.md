# API Test Evidence

Server started with `node server.js` (`Server running on http://localhost:3000`).

## 1. Create Reservation (201 Created)

```bash
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/reservations \
  -H "Content-Type: application/json" \
  -d '{"name":"Ankit","date":"2026-11-28","time":"19:00","partySize":4}'
```

Output:
```text
{"id":1,"name":"Ankit","date":"2026-11-28","time":"19:00","partySize":4,"createdAt":"2026-11-27T09:46:40.618Z"}
Status: 201
```

## 2. Check Availability (200 OK)

```bash
curl -s -w "\nStatus: %{http_code}\n" "http://localhost:3000/availability?date=2026-11-28&time=19:00&partySize=4"
```

Output:
```text
{"date":"2026-11-28","time":"19:00","partySize":4,"available":true,"tablesLeft":4}
Status: 200
```

## 3. Get Reservation by ID (200 OK)

```bash
curl -s -w "\nStatus: %{http_code}\n" http://localhost:3000/reservations/1
```

Output:
```text
{"id":1,"name":"Ankit","date":"2026-11-28","time":"19:00","partySize":4,"createdAt":"2026-11-27T09:46:40.618Z"}
Status: 200
```

## 4. Invalid Party Size (400 Bad Request)

```bash
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/reservations \
  -H "Content-Type: application/json" \
  -d '{"name":"Riya","date":"2026-11-28","time":"19:00","partySize":15}'
```

Output:
```text
{"error":"partySize must be a whole number from 1 to 10","code":"INVALID_PARTY_SIZE"}
Status: 400
```

## 5. Slot Full (409 Conflict)

Filled the remaining 4 tables in the `2026-11-28 19:00` slot:

```bash
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/reservations -H "Content-Type: application/json" -d '{"name":"User2","date":"2026-11-28","time":"19:00","partySize":2}'
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/reservations -H "Content-Type: application/json" -d '{"name":"User3","date":"2026-11-28","time":"19:00","partySize":2}'
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/reservations -H "Content-Type: application/json" -d '{"name":"User4","date":"2026-11-28","time":"19:00","partySize":3}'
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/reservations -H "Content-Type: application/json" -d '{"name":"User5","date":"2026-11-28","time":"19:00","partySize":2}'
```

Output:
```text
{"id":2,"name":"User2","date":"2026-11-28","time":"19:00","partySize":2,"createdAt":"2026-11-27T09:46:40.664Z"}
Status: 201
{"id":3,"name":"User3","date":"2026-11-28","time":"19:00","partySize":2,"createdAt":"2026-11-27T09:46:40.677Z"}
Status: 201
{"id":4,"name":"User4","date":"2026-11-28","time":"19:00","partySize":3,"createdAt":"2026-11-27T09:46:40.685Z"}
Status: 201
{"id":5,"name":"User5","date":"2026-11-28","time":"19:00","partySize":2,"createdAt":"2026-11-27T09:46:40.693Z"}
Status: 201
```

6th booking attempt on the same slot:

```bash
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/reservations \
  -H "Content-Type: application/json" \
  -d '{"name":"User6","date":"2026-11-28","time":"19:00","partySize":2}'
```

Output:
```text
{"error":"No tables available for this slot","code":"SLOT_FULL"}
Status: 409
```

## 6. Successful Cancel (200 OK)

```bash
curl -s -w "\nStatus: %{http_code}\n" -X DELETE http://localhost:3000/reservations/1
```

Output:
```text
{"message":"Reservation cancelled","id":1}
Status: 200
```

## 7. Cancel Too Late (409 Conflict)

Created a reservation less than 2 hours away (`2026-11-27 16:00`), then tried to cancel it:

```bash
curl -s -w "\nStatus: %{http_code}\n" -X POST http://localhost:3000/reservations \
  -H "Content-Type: application/json" \
  -d '{"name":"LateUser","date":"2026-11-27","time":"16:00","partySize":2}'
curl -s -w "\nStatus: %{http_code}\n" -X DELETE http://localhost:3000/reservations/6
```

Output:
```text
{"id":6,"name":"LateUser","date":"2026-11-27","time":"16:00","partySize":2,"createdAt":"2026-11-27T09:46:40.716Z"}
Status: 201
{"error":"Reservations can only be cancelled more than 2 hours in advance","code":"CANCEL_TOO_LATE"}
Status: 409
```

## 8. Not Found (404 Not Found)

```bash
curl -s -w "\nStatus: %{http_code}\n" http://localhost:3000/reservations/999
```

Output:
```text
{"error":"Reservation not found","code":"NOT_FOUND"}
Status: 404
```
