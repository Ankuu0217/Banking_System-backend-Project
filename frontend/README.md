# Aura Bank — Next.js Frontend

A polished, premium-fintech frontend for the
[Banking_System-backend-Project](https://github.com/Ankuu0217/Banking_System-backend-Project)
(Node.js + Express 5 + MongoDB). Every screen maps one-to-one onto a real backend
endpoint — see [API_MAPPING.md](./API_MAPPING.md) for the full table.

**Stack:** Next.js (App Router) · TypeScript · hand-rolled CSS design system ·
Motion (motion.dev) for animation · lucide-react icons. No UI kit, no fake data.

**Repository layout:** this frontend lives in the `frontend/` folder of the
[Banking_System-backend-Project](https://github.com/Ankuu0217/Banking_System-backend-Project)
repository (monorepo): the Express backend is at the repository root and this
Next.js app is in `frontend/`.

## Design system

The interface follows the supplied `DESIGN.md` design guide ("human doodles,
liquid light") — its tokens and section recipes, with original Aura Bank copy
and substantiated backend facts only (no third-party names, logos, customer
identities or claims):

- **Canvas & chapters:** warm canvas `#f6f5f3` and porcelain `#fbfaf9`
  alternating with near-black `#111111` chapters; white paper panels with
  fine 4%-ink hairline borders and 12px corners.
- **Typography:** Inter (the guide's named substitute for Labil Grotesk).
  Headlines are weight 400 with tight tracking (56px/1, -0.05em hero;
  44px/1.1, -0.04em chapters) and isolated italic accent words; weight 500
  for buttons/eyebrows; weight 900 uppercase reserved for the glowing
  closing statement.
- **Controls:** compact and squared-soft — 40px buttons with 8px corners,
  48px fields with 12px corners, ink primary buttons (orange is a glow
  accent only, never everyday button fill).
- **Colour staging:** liquid-light orange `#e8400d` / cream `#ffeed8` /
  lavender `#d0b2ff` glows behind the hero product panel and closing word,
  cyan `#99fff9` atmosphere behind the capability deck, and a pastel proof
  mosaic (lemon, mint, pink, violet metric tiles with real backend facts).
- **Signature pieces:** centered promise with announcement chip and compact
  email/action form (routes to register with the email prefilled), oversized
  white product panel with overlapping notification cards, an original
  pencil-style SVG doodle, dark product theater, layered capability deck,
  split FAQ, and the weight-900 glowing close above a directory footer.
- The app interior (auth, dashboard, accounts, transfer, activity, system,
  settings) uses the same system: warm canvas, white paper cards, pastel
  account/metric accents and a dark total-balance panel with a subtle glow.
  Responsive at the guide's breakpoint families; `prefers-reduced-motion`
  is respected.

## Dark & light mode

- **Light** is the DESIGN.md palette above. **Dark** turns the near-black
  chapters into the canvas (`#111111`), charcoal panels (`#1e1d1c` /
  `#272625`), warm off-white text, white 8% hairlines and stronger
  liquid-light glow; pastel proof/alert cards keep ink text so contrast
  stays AA in both themes.
- **Controls:** an animated sun/moon toggle in the landing nav, auth pages,
  sidebar and mobile top bar, plus a Light / Dark / System appearance
  selector (sliding thumb) in Settings.
- **Persistence:** the choice is stored in `localStorage` under
  `aura-theme` (default: follow the operating system). An inline
  pre-paint script resolves the theme before first paint — no flash of the
  wrong theme — and switching cross-fades colours over ~300ms.
  `meta theme-color` follows the active theme.

## Motion design

One timing voice everywhere, centralised in `components/motion.tsx`
(easing `cubic-bezier(0.23, 1, 0.32, 1)`, 0.2s control feedback, 0.5s
scene movement, restrained springs for layout; transform/opacity only):

- **Landing:** staggered hero entrance, drifting liquid light, floating
  doodle and notification cards, scroll-revealed proof mosaic / capability
  deck / FAQ, breathing glow on the closing word.
- **App:** route fade-rise transitions, sliding sidebar and mobile-nav
  active indicators, staggered dashboard/accounts/activity entrances,
  animated INR balance count-ups (settle exactly on the ledger value),
  show/hide balance blur morph, hover lift and press feedback.
- **Transfer:** directional step transitions (form → review → pending →
  success), an animated source→destination flow line, sequential
  DEBIT/CREDIT ledger steps while settling, draw-on success check with a
  soft pastel ring, and a gentle shake on validation errors.
- **Everywhere:** spring toasts, icon morphs (copy→check, eye, sun/moon,
  regenerate spin), themed skeleton shimmer.
- **Reduced motion:** `MotionConfig reducedMotion="user"` plus CSS guards —
  with `prefers-reduced-motion`, animations collapse and all content and
  balances are shown immediately; nothing is ever hidden waiting for motion.

## Quick start

You need **two terminals** — the backend on port 3000 and this frontend on 3001.

```bash
# Terminal 1 — backend at the repository root
# (needs its own .env: MONGO_URI, JWT_SECRET_KEY, email vars)
cd Banking_System-backend-Project
npm install
npm run dev            # http://localhost:3000

# Terminal 2 — this frontend, from the frontend/ folder
cd Banking_System-backend-Project/frontend
npm install
cp .env.example .env.local   # BACKEND_API_URL=http://localhost:3000
npm run dev                  # http://localhost:3001
```

Then open <http://localhost:3001>, register, open an INR account, and transfer.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server on **port 3001** |
| `npm run build` | Production build (type-checks everything) |
| `npm run start` | Production server on **port 3001** |
| `npm run lint` / `npm run typecheck` | `tsc --noEmit` |

## Environment

| Variable | Default | Notes |
| --- | --- | --- |
| `BACKEND_API_URL` | `http://localhost:3000` | Server-side only. Point it at your deployed backend in production. |

## Architecture: why a BFF?

The backend has **no CORS middleware**, so the browser cannot call it directly
from another origin. Instead:

```
Browser ──▶ Next.js Route Handlers (/api/bff/*, port 3001)
              │  reads JWT from httpOnly cookie
              ▼
            Express backend (BACKEND_API_URL, port 3000)
              Authorization: Bearer <jwt>
```

- The backend returns the JWT in the auth response body **and** sets a `token`
  cookie. The BFF captures the token, stores it in its own **httpOnly cookie**
  (`banking_token`, 3-day expiry matching the JWT), strips it from the response,
  and forwards it as `Authorization: Bearer …` (the backend auth middleware
  accepts cookie or Bearer). **The token never reaches client JavaScript or
  localStorage.**
- The backend has no `/me` endpoint, so the non-sensitive profile
  (`_id`, `name`, `email`) from the login/register response is kept in a second
  server-side cookie (`banking_user`) for the app shell and Settings page.
- Logout calls the backend (which blacklists the token) and **always clears
  both cookies**, even if the backend is unreachable.
- Backend status codes and `{ success, message }` envelopes are preserved
  end-to-end. Network failures become a clean `502 { success:false,
  code:"BACKEND_UNREACHABLE", … }`; non-JSON responses (e.g. Express' HTML
  404 from an older backend build) become `code:"BACKEND_ROUTE_MISSING"`.
  The UI never crashes or hangs on a
  down backend, and Settings shows live backend reachability.

## Pages

| Route | What it does | Backend calls |
| --- | --- | --- |
| `/` | Marketing landing (real backend capabilities only) | — |
| `/register`, `/login` | Validated auth forms, password toggle, backend 422 messages mapped to fields | `POST /api/auth/register` · `POST /api/auth/login` |
| `/dashboard` | Total INR balance, account cards, quick actions, recent device-local receipts | `GET /api/account/get-account`, `GET /api/account/balance/:id` per account, `POST /api/account/create` |
| `/accounts` | List accounts, open new ones, copy account ID, per-account balance show/hide + refresh | same as above |
| `/transfer` | Source = your own accounts only, destination ID + amount validation (incl. insufficient-balance when known), auto-generated idempotency key, review step, secure pending state, success receipt, duplicate-key handling | `POST /api/transactions/transfer` |
| `/system` | Initial-funds seeding, clearly gated; graceful 401 for non-system users | `POST /api/transactions/system/initial-funds` |
| `/activity` | **Device-local** receipts (localStorage) — backend has no history endpoint | — |
| `/settings` | Session profile, backend connection status, API mapping summary | `GET /api/bff/health`, `GET /api/bff/auth/session` (frontend-only) |

Auth guard: unauthenticated visitors to protected pages are redirected to
`/login`; authenticated visitors to `/login` or `/register` go to `/dashboard`.

## Backend status & remaining limitations

All eight backend endpoints this frontend calls are wired and mapped
one-to-one — see [API_MAPPING.md](./API_MAPPING.md). That includes
`GET /api/account/get-account` and `GET /api/account/balance/:accountId`
(account listing and live ledger balances), the immutable double-entry
ledger and 3-day-TTL token-blacklist models, blacklist checks in the auth
middleware, and transfer validation (source account must belong to the
caller, amount must be > 0, no same-account transfers, completed transfers
report `status: "COMPLETED"`). Transfers settle without any artificial
delay; the generous BFF/client timeouts (40s/45s) are simply headroom for a
slow network or database.

> **Which backend copy?** Those fixes are on the `main` branch of the
> GitHub repository (commit `bc37640`), alongside this frontend in
> `frontend/`. If you run an older backend build, account listing/balances
> return 404 and the UI shows a defensive "older backend build" notice
> instead of faking data.

Genuinely remaining limitations the UI works around:

- **No transaction history endpoint** → `/activity` receipts are device-local
  and labelled as such. A future `GET /api/transactions` would replace them.
- **No user profile (`/me`) endpoint** → profile is captured at login (see
  Architecture).
- **No account lookup by ID** → destination account IDs must be pasted
  exactly; the UI validates the 24-char ObjectId shape and warns that
  transfers can't be reversed here.
- **MongoDB must support transactions** → transfers and initial funds use
  MongoDB sessions, so `MONGO_URI` must point at MongoDB Atlas or a replica
  set; a standalone local MongoDB will fail those operations. The backend
  also needs its email environment variables (`EMAIL_USER`, `CLIENT_ID`,
  `CLIENT_SECRET`, `REFRESH_TOKEN`) for welcome/transaction emails.
- **No CORS** → not needed thanks to the BFF; only add CORS if you later call
  the backend directly from a browser.

## Security notes

- JWT only in an httpOnly, SameSite=Lax cookie (Secure in production); never in
  JS, localStorage, or URLs.
- All backend traffic is server-to-server through the BFF; the browser only
  talks to this app's origin.
- Amounts are validated client-side for UX, but the backend remains the source
  of truth (balance, account status, idempotency).
- Device-local data (receipts, remembered accounts) contains no credentials and
  is labelled in the UI wherever it appears.

## Project structure

```
app/
  page.tsx                 Landing
  login/ register/         Auth (server-guarded)
  (bank)/                  Protected shell: dashboard, accounts, transfer,
                           system, activity, settings
  api/bff/                 BFF route handlers mirroring the backend 1:1
components/                AppShell, AuthForm, AccountCard, Toast, UI bits
lib/
  api.ts                   Typed browser client + ApiError
  server.ts                BFF proxy, session cookies, error normalisation
  useAccounts.ts           Accounts + balances with graceful degradation
  receipts.ts              Device-local receipts / remembered accounts
  format.ts  types.ts      INR (en-IN) formatting, backend-shaped types
```
