# API Mapping — Frontend ⇄ Backend

Every frontend action maps to exactly one backend endpoint, proxied through a
Next.js Route Handler (BFF) under `/api/bff/*`. The BFF forwards the session
JWT as `Authorization: Bearer …` and preserves the backend's status code and
`{ success, message, … }` envelope. Base URL: `BACKEND_API_URL`
(default `http://localhost:3000`).

All eight endpoints below are wired in the fixed backend copy delivered with
this frontend (pending commit/push to GitHub; an older GitHub clone may still
404 the two account GET routes — see the error table).

## Endpoint table

| # | Frontend page / action | BFF route | Backend endpoint | Auth | Payload | Success response | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `/register` — create login | `POST /api/bff/auth/register` | `POST /api/auth/register` | — | `{ name, email, password }` (password ≥ 6) | `201 { user:{_id,name,email}, token, success, message }` — BFF stores `token` in httpOnly cookie and strips it | ✅ Wired |
| 2 | `/login` — log in | `POST /api/bff/auth/login` | `POST /api/auth/login` | — | `{ email, password }` | `200 { user, token, success, message }` — same cookie handling | ✅ Wired |
| 3 | App shell — log out | `POST /api/bff/auth/logout` | `POST /api/auth/logout` | Bearer | — | `200 { success, message }`; token blacklisted backend-side; BFF always clears cookies | ✅ Wired |
| 4 | Dashboard / Accounts — open account | `POST /api/bff/account/create` | `POST /api/account/create` | Bearer | *(none — backend defaults `status:"ACTIVE"`, `currency:"INR"`)* | `201 { success, message, account:{_id,user,status,currency,createdAt,updatedAt} }` | ✅ Wired |
| 5 | Dashboard / Accounts / Transfer — list my accounts | `GET /api/bff/account/get-account` | `GET /api/account/get-account` | Bearer | — | `200 { success, message, accounts:[…] }` | ✅ Wired |
| 6 | Dashboard total + per-account balance | `GET /api/bff/account/balance/:accountId` | `GET /api/account/balance/:accountId` | Bearer | — | `200 { success, message, balance }` (ledger aggregation: credits − debits) | ✅ Wired |
| 7 | `/transfer` — send money | `POST /api/bff/transactions/transfer` | `POST /api/transactions/transfer` | Bearer | `{ fromAccount, toAccount, amount, idempotencyKey }` | `200 { success, message, transaction:{_id,fromAccount,toAccount,amount,status:"COMPLETED",idempotencyKey} }` | ✅ Wired |
| 8 | `/system` — seed initial funds | `POST /api/bff/transactions/system/initial-funds` | `POST /api/transactions/system/initial-funds` | Bearer + `systemUser` | `{ toAccount, amount, idempotencyKey }` | `200 { success, message, transaction }` | ✅ Wired (401 for non-system users) |

### Frontend-only BFF routes (no backend equivalent)

| Route | Purpose |
| --- | --- |
| `GET /api/bff/auth/session` | Returns the session profile captured at login (backend has no `/me`). |
| `GET /api/bff/health` | Backend reachability probe for Settings (any HTTP response = up; network failure = down). |

## Error mapping

The client (`lib/api.ts`) throws a typed `ApiError` preserving status, backend
`message`, and a machine-readable `code` where the BFF adds one:

| Situation | Backend behaviour | Frontend handling |
| --- | --- | --- |
| Register: missing fields / email taken | `422 { success:false, message:"Invalid Format" \| "User already exists with email" }` | Message mapped onto the email field / form alert |
| Login: unknown email / wrong password | `422 "User not found"` / `422 "Invalid Password"` | Mapped onto email / password field |
| No/expired/blacklisted token | `401 { success:false, message:"Unauthorized" }` (auth middleware checks the token blacklist; invalid/expired JWTs also return clean 401) | Session-expired messaging; guard redirects to `/login` |
| Transfer: bad format / amount ≤ 0 or non-finite / same-account / malformed or invalid account / source account not owned by caller / inactive / insufficient funds | `400 { success:false, message:… }` (insufficient includes current balance; another user's source account is indistinguishable from a non-existent one) | Shown verbatim in the review step; client pre-checks amount vs known balance and only offers the caller's own accounts as source |
| Transfer: duplicate idempotency key, already completed | `400 { message:"Transaction already exists", transaction }` *(no `success` field — BFF normalises it)* | Treated as “already sent, not charged again”; original transaction shown; fresh-key button offered |
| Transfer: duplicate key, still pending | `200 { message:"Transaction is already in progress" }` | Surfaced as the result message |
| Initial funds as non-system user | `401 "Unauthorized"` | Dedicated “not a system user” explanation with operator instructions |
| Initial funds: duplicate idempotency key | Same handling as transfer (completed → `400` with original transaction; pending → `200` in-progress) | Surfaced as the result message; no duplicate seeding |
| Account GET routes return 404 (older backend build only) | Express HTML `404` | BFF converts to JSON `404 { code:"BACKEND_ROUTE_MISSING" }`; UI explains the backend build is likely older than the fixed copy, balances = *Unavailable* (never faked), device-local account cache keeps the app usable |
| Backend down / unreachable | connection refused | BFF `502 { code:"BACKEND_UNREACHABLE" }` with start instructions; no crash/hang |
| Backend too slow | — | BFF timeout 15s (40s for transfers); client 20s (45s for transfers), with “may still complete — check balance before retrying” guidance |

## Data-shape notes (from reading the backend source)

- **User:** `{ _id, name, email }` in auth responses; password min length 6,
  bcrypt-hashed, `select:false`; `systemUser` boolean, immutable, `select:false`.
- **Account:** `{ _id, user, status: ACTIVE|FROZEN|CLOSED, currency:"INR",
  createdAt, updatedAt }`. No account number/name fields — the `_id` *is* the
  shareable account ID.
- **Transaction:** `{ _id, fromAccount, toAccount, amount, status:
  PENDING|COMPLETED|FAILED|REVERSED, idempotencyKey }` (unique index on the key).
- **Balance:** computed by aggregating ledger entries
  (`Σ CREDIT − Σ DEBIT`), returned as a plain number in INR.
- **JWT:** signed `{ userId }`, 3-day expiry; accepted via `token` cookie or
  Bearer header. The BFF uses Bearer.
- **Validation the UI mirrors:** email regex from the user model, password
  ≥ 6, 24-hex ObjectId shape for account IDs, amount > 0.
- **Ownership:** the transfer controller verifies that `fromAccount` belongs
  to the caller (looked up by `_id` + `user`), requires a finite amount > 0,
  and rejects same-account transfers. The UI likewise only offers the
  signed-in user's own accounts as source.
