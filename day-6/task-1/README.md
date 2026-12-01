# Campus Event Registration API (JWT Auth)

Minimal Express API for campus event signup with capacity limits, waitlisting, JWT authentication, and role/ownership authorization.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Generate a 32+ byte `JWT_SECRET` and put it in `.env`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
4. Set `ORGANIZER_EMAIL` and `ORGANIZER_PASSWORD` in `.env`, then start the server:
   ```bash
   npm start
   ```

## Routes

| Method | Path | Who Can Call | Success / Error Codes |
|---|---|---|---|
| `POST` | `/auth/register` | Public (always creates `student`) | `201`, `400`, `409` |
| `POST` | `/auth/login` | Public | `200`, `401` |
| `POST` | `/events` | Organizer only (`Bearer` token) | `201`, `400`, `401`, `403` |
| `POST` | `/events/:id/register` | Any logged-in user | `201`, `401`, `404`, `409` |
| `DELETE` | `/registrations/:id` | Registration owner or organizer | `200`, `401`, `403`, `404` |

## Auth Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Express Server
    C->>S: POST /auth/login (email, password)
    S-->>C: 200 { token } (HS256, sub + role, 15m)
    C->>S: POST /events (Authorization: Bearer token)
    S->>S: Verify JWT (HS256) & check role === organizer
    S-->>C: 201 Event created (or 401/403)
```

## Decisions

- **Why bcryptjs (cost 10):** Slow, salted hashing protects passwords if memory/data is dumped.
- **Why short expiry (`15m`):** Limits damage if a token is leaked, since stateless JWTs have no server-side session store.
- **Why role is never taken from the body:** `/auth/register` hardcodes `student` so callers cannot self-assign `organizer`.
- **Why ownership is checked on the server:** Prevents a logged-in student from cancelling another student's registration by guessing `:id`.

## Threat Note

- **Password theft:** Mitigated with `bcryptjs` cost 10 and generic login errors (no user enumeration).
- **Token theft & secret leakage:** Short `15m` expiry (HTTPS required in production); `JWT_SECRET` is env-only, `.gitignore`d, and must be rotated if leaked.
- **Privilege escalation & IDOR:** Role is assigned server-side and `DELETE /registrations/:id` enforces owner-or-organizer checks.
- **Brute force & revocation:** Rate limiting is **not** implemented (next step for `/auth/login`), and a stateless JWT cannot be revoked before it expires.
