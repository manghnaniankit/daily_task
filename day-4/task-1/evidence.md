# API Test Evidence

## 1. Valid Create (Task 1 — `201 Created`)

```bash
curl -i -s -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Setup DB"}'
```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
X-Request-Id: e9ba42ee-4294-4fe2-bf11-dddb3cc3ef29
Content-Type: application/json; charset=utf-8
Content-Length: 79
ETag: W/"4f-olIppLrnQPj+AdVJUbdb9e3VU54"
Date: Fri, 27 Nov 2026 10:02:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"Setup DB","status":"todo","dependsOn":[],"activityHistory":[]}
```

## 2. Valid Create with Dependency (Task 2 — `201 Created`)

```bash
curl -i -s -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Build API","dependsOn":[1]}'
```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
X-Request-Id: ce096850-3402-40fc-acb5-fdbbea5afe9a
Content-Type: application/json; charset=utf-8
Content-Length: 81
ETag: W/"51-JprVxIWFYPgmOB0IN2Zs17OyjV4"
Date: Fri, 27 Nov 2026 10:02:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":2,"title":"Build API","status":"todo","dependsOn":[1],"activityHistory":[]}
```

## 3. Create with Invalid Body (`400 Bad Request`)

```bash
curl -i -s -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Hi","status":"nope"}'
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
X-Request-Id: 1f6d8c29-cef7-4b48-9e56-190669391c8a
Content-Type: application/json; charset=utf-8
Content-Length: 275
ETag: W/"113-88GZCVlCzlb3vsf4XO9IjAynLzs"
Date: Fri, 27 Nov 2026 10:02:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid request body","code":"VALIDATION_ERROR","requestId":"1f6d8c29-cef7-4b48-9e56-190669391c8a","errors":[{"field":"title","message":"title must be a string between 3 and 100 characters"},{"field":"status","message":"status must be todo, in_progress, or done"}]}
```

## 4. Create with Unknown Dependency ID (`400 Bad Request`)

```bash
curl -i -s -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Deploy App","dependsOn":[999]}'
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
X-Request-Id: 2fa6561c-9f4c-4cdf-b028-db9782906233
Content-Type: application/json; charset=utf-8
Content-Length: 125
ETag: W/"7d-0geHhmLsdwiei7mkcrknu1PKjr8"
Date: Fri, 27 Nov 2026 10:02:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Dependency task 999 does not exist","code":"UNKNOWN_DEPENDENCY","requestId":"2fa6561c-9f4c-4cdf-b028-db9782906233"}
```

## 5. Status Change Blocked by Unfinished Dependency (`409 Conflict`)

```bash
curl -i -s -X PATCH http://localhost:3000/tasks/2/status \
  -H "Content-Type: application/json" \
  -d '{"status":"in_progress"}'
```

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
X-Request-Id: 8692dacf-aae5-4961-8712-2495efaf7376
Content-Type: application/json; charset=utf-8
Content-Length: 151
ETag: W/"97-XdCYRltLzvtIIhTaMyAcNQHDlsI"
Date: Fri, 27 Nov 2026 10:02:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Cannot move task to in_progress; unfinished dependencies: 1","code":"DEPENDENCY_NOT_DONE","requestId":"8692dacf-aae5-4961-8712-2495efaf7376"}
```

## 6. Finish Dependency & Valid Status Change (`200 OK`)

```bash
curl -i -s -X PATCH http://localhost:3000/tasks/1/status \
  -H "Content-Type: application/json" \
  -d '{"status":"done"}'
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
X-Request-Id: 890f36f6-b835-458b-bcd1-5560772bb46f
Content-Type: application/json; charset=utf-8
Content-Length: 138
ETag: W/"8a-sS9Ks74nWZRmmXTf2sbSv67b0ls"
Date: Fri, 27 Nov 2026 10:02:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"Setup DB","status":"done","dependsOn":[],"activityHistory":[{"from":"todo","to":"done","at":"2026-11-27T10:02:09.792Z"}]}
```

```bash
curl -i -s -X PATCH http://localhost:3000/tasks/2/status \
  -H "Content-Type: application/json" \
  -d '{"status":"in_progress"}'
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
X-Request-Id: a8a45a4f-6ee6-44f8-9a07-f1f7bcb180a0
Content-Type: application/json; charset=utf-8
Content-Length: 154
ETag: W/"9a-Wr1jOj6F+F8lrziq9JSrRoRJ0Vg"
Date: Fri, 27 Nov 2026 10:02:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":2,"title":"Build API","status":"in_progress","dependsOn":[1],"activityHistory":[{"from":"todo","to":"in_progress","at":"2026-11-27T10:02:09.800Z"}]}
```

## 7. GET Task Showing Activity History (`200 OK`)

```bash
curl -i -s http://localhost:3000/tasks/2
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
X-Request-Id: 900279ec-7ade-42eb-b7e0-2958d62bfff8
Content-Type: application/json; charset=utf-8
Content-Length: 154
ETag: W/"9a-Wr1jOj6F+F8lrziq9JSrRoRJ0Vg"
Date: Fri, 27 Nov 2026 10:02:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":2,"title":"Build API","status":"in_progress","dependsOn":[1],"activityHistory":[{"from":"todo","to":"in_progress","at":"2026-11-27T10:02:09.800Z"}]}
```

## 8. Malformed JSON (`400 Bad Request`)

```bash
curl -i -s -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title": "Broken'
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
X-Request-Id: e809d741-535c-4826-a819-f6cf16d8972b
Content-Type: application/json; charset=utf-8
Content-Length: 104
ETag: W/"68-iqSUREjfjIpIRhRGUje2kaxnOOQ"
Date: Fri, 27 Nov 2026 10:02:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Malformed JSON body","code":"INVALID_JSON","requestId":"e809d741-535c-4826-a819-f6cf16d8972b"}
```

## 9. Unknown Route (`404 Not Found`)

```bash
curl -i -s http://localhost:3000/unknown
```

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
X-Request-Id: 22716a00-1bd6-45b6-a657-8b040e57b776
Content-Type: application/json; charset=utf-8
Content-Length: 116
ETag: W/"74-RlG8rd+RHNid2SmTpRbBVSwNFaY"
Date: Fri, 27 Nov 2026 10:02:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Route GET /unknown not found","code":"ROUTE_NOT_FOUND","requestId":"22716a00-1bd6-45b6-a657-8b040e57b776"}
```

## 10. Server Logs

```text
Server running on http://localhost:3000
[e9ba42ee-4294-4fe2-bf11-dddb3cc3ef29] POST /tasks 201 8ms
[ce096850-3402-40fc-acb5-fdbbea5afe9a] POST /tasks 201 1ms
[1f6d8c29-cef7-4b48-9e56-190669391c8a] POST /tasks 400 0ms
[2fa6561c-9f4c-4cdf-b028-db9782906233] POST /tasks 400 0ms
[8692dacf-aae5-4961-8712-2495efaf7376] PATCH /tasks/2/status 409 1ms
[890f36f6-b835-458b-bcd1-5560772bb46f] PATCH /tasks/1/status 200 1ms
[a8a45a4f-6ee6-44f8-9a07-f1f7bcb180a0] PATCH /tasks/2/status 200 1ms
[900279ec-7ade-42eb-b7e0-2958d62bfff8] GET /tasks/2 200 1ms
[e809d741-535c-4826-a819-f6cf16d8972b] POST /tasks 400 1ms
[22716a00-1bd6-45b6-a657-8b040e57b776] GET /unknown 404 0ms
```
