# Running the Banking System (full stack)

This repository is a monorepo:

- **Root** — Node.js / Express 5 / MongoDB backend API (port **3000**)
- **`frontend/`** — Next.js frontend, "Aura Bank" UI with light/dark mode and motion design (port **3001**)

The frontend never calls the backend from the browser. It proxies through
Next.js server Route Handlers (BFF) and keeps the JWT in an httpOnly cookie,
so no CORS setup is needed.

## 1. Backend

```bash
git clone https://github.com/Ankuu0217/Banking_System-backend-Project.git
cd Banking_System-backend-Project
cp .env.example .env   # then fill in the values below
npm install
npm run dev            # http://localhost:3000
```

`.env` values (see `.env.example`):

| Variable | What it is |
|---|---|
| `MONGO_URI` | MongoDB Atlas / replica-set URI. Transfers use MongoDB transactions, so a standalone local MongoDB will fail on transfer and initial-funds. |
| `JWT_SECRET_KEY` | Long random secret for signing JWTs (3-day expiry). |
| `EMAIL_USER`, `CLIENT_ID`, `CLIENT_SECRET`, `REFRESH_TOKEN` | Gmail OAuth2 credentials for email notifications. |

## 2. Frontend (separate terminal)

```bash
cd Banking_System-backend-Project/frontend
npm install
npm run dev            # http://localhost:3001
```

The frontend reads `BACKEND_API_URL` (defaults to `http://localhost:3000`,
see `frontend/.env.example`).

## 3. Try it

1. Open http://localhost:3001 and register.
2. Create an account from the Accounts page.
3. Balances are computed from the immutable double-entry ledger, so a new
   account starts at ₹0 until it is funded (system initial-funds or a
   transfer from a funded account).

## Known remaining limitations

- No transaction-history endpoint yet — Activity receipts are device-local.
- No `/me` profile endpoint — the session profile comes from login/register.
- No account lookup by ID endpoint.
