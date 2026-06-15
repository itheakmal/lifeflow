# LifeFlo — Cursor / agent context

LifeFlo (UI copy may still say “Life Flow” in places) is a **health and organ donation** web platform: donations (equipment, medicine, blood registry, organ/tissue pledges), **fundraising**, **doctor chat**, **SOS alerts** with geolocation, **patient aid requests**, **hospital/lab** org directory, and **admin** verification. Product requirements are summarized in [docs/Health.md](docs/Health.md) (text from the proposal); the PDF lives at [docs/Health_and_Organ_Donation_Platform_proposal.pdf](docs/Health_and_Organ_Donation_Platform_proposal.pdf).

## Monorepo layout

```
sumil/
├── package.json              # npm workspaces + dev scripts
├── cursor-prompt.md          # this file
├── docs/                     # proposal + Health.md extract
├── frontend/                 # Vite + React 19 SPA
│   ├── package.json
│   ├── vite.config.js        # dev proxy /api → backend :4000
│   ├── eslint.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── lib/api.js        # fetch helper, Bearer token, /api prefix
│       ├── lib/chatUiStyles.js
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   └── LocationContext.jsx
│       ├── components/Navbar.jsx
│       ├── features/SOSButton.jsx
│       └── pages/            # includes Dashboard, ConsultationChat
├── backend/                  # Fastify + TypeScript + Prisma + MySQL
│   ├── package.json
│   ├── tsconfig.json
│   ├── eslint.config.js
│   ├── .env.example
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── seed.ts
│   │   └── migrations/
│   └── src/
│       ├── index.ts          # app entry, CORS, rate limits, route mount
│       ├── hooks/auth.ts
│       ├── lib/              # env, prisma, jwt, password, user helpers
│       └── routes/           # REST modules
└── node_modules/             # hoisted (workspace root)
```

## Tech stack

| Layer | Choice |
|--------|--------|
| Frontend | React 19, React Router 7, Vite 7 |
| Backend | Node 20+, Fastify 5, Zod validation |
| ORM / DB | Prisma 6, **MySQL 8** |
| Auth | JWT in `Authorization: Bearer`, bcrypt password hashes |

## Environment variables

**Backend** — copy `backend/.env.example` to `backend/.env`:

- `DATABASE_URL` — e.g. `mysql://lifeflo:lifeflo@127.0.0.1:3306/lifeflo`
- `JWT_SECRET` — long random string (min 8 chars enforced in code)
- `PORT` — default `4000`
- `CORS_ORIGIN` — e.g. `http://127.0.0.1:5173` (comma-separated list supported)
- `UPLOAD_DIR` — relative path for donation photo uploads (default `./uploads`)

**Frontend** — uses relative `/api` in development (Vite proxy). Optional `VITE_API_URL` is not required when proxying.

## Local setup: MySQL

Use **native MySQL** on your machine (Homebrew on macOS; MySQL Installer / winget / Chocolatey on Windows). Match credentials in `backend/.env.example` unless you change `DATABASE_URL`.

### macOS (Homebrew)

**1) Check if MySQL is installed**

```bash
which mysql
mysql --version
brew list mysql 2>/dev/null || true
```

**2) Install (if missing)**

```bash
brew update
brew install mysql
```

**3) Start the server**

```bash
brew services start mysql
# wait a few seconds, then:
mysqladmin ping -u root --silent && echo "MySQL is up"
```

Stop / restart when needed:

```bash
brew services stop mysql
brew services restart mysql
```

**4) Create database and app user** (run as MySQL `root`; on a fresh Homebrew install, `root` often has **no password** until you run `mysql_secure_installation`).

```bash
mysql -u root <<'SQL'
CREATE DATABASE IF NOT EXISTS lifeflo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'lifeflo'@'localhost' IDENTIFIED BY 'lifeflo';
CREATE USER IF NOT EXISTS 'lifeflo'@'127.0.0.1' IDENTIFIED BY 'lifeflo';
CREATE USER IF NOT EXISTS 'lifeflo'@'%' IDENTIFIED BY 'lifeflo';
GRANT ALL PRIVILEGES ON lifeflo.* TO 'lifeflo'@'localhost';
GRANT ALL PRIVILEGES ON lifeflo.* TO 'lifeflo'@'127.0.0.1';
GRANT ALL PRIVILEGES ON lifeflo.* TO 'lifeflo'@'%';
FLUSH PRIVILEGES;
SQL
```

**5) Verify login**

```bash
mysql -u lifeflo -plifeflo -h 127.0.0.1 -e "USE lifeflo; SELECT 1 AS ok;"
```

If `root` has a password: `mysql -u root -p` then paste the same SQL.

> This repo was smoke‑tested with **Homebrew MySQL 9.x**; Prisma targets MySQL 8+ syntax. Oracle **MySQL 8.0** LTS is also fine.

---

### Windows

**1) Check if MySQL is installed**

```powershell
where.exe mysql
Get-Service -Name "*mysql*" -ErrorAction SilentlyContinue
```

**2) Install (pick one)**

- **Installer (recommended):** download [MySQL Community Server](https://dev.mysql.com/downloads/mysql/) → choose “MySQL Server” + “MySQL Shell” or “MySQL Command Line Client” → note the **root password** you set.
- **winget (if available):**

```powershell
winget install Oracle.MySQL
```

- **Chocolatey (if you use choco):**

```powershell
choco install mysql -y
```

**3) Start the Windows service** (service name is often `MySQL80` or `MySQL` — adjust to match `Get-Service` output):

```powershell
net start MySQL80
# or
Start-Service MySQL80
```

**4) Create database and app user** (from elevated or normal cmd/PowerShell; you will be prompted for `root` password if configured):

```powershell
mysql -u root -p
```

Then in the `mysql>` prompt, run:

```sql
CREATE DATABASE IF NOT EXISTS lifeflo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'lifeflo'@'localhost' IDENTIFIED BY 'lifeflo';
CREATE USER IF NOT EXISTS 'lifeflo'@'127.0.0.1' IDENTIFIED BY 'lifeflo';
CREATE USER IF NOT EXISTS 'lifeflo'@'%' IDENTIFIED BY 'lifeflo';
GRANT ALL PRIVILEGES ON lifeflo.* TO 'lifeflo'@'localhost';
GRANT ALL PRIVILEGES ON lifeflo.* TO 'lifeflo'@'127.0.0.1';
GRANT ALL PRIVILEGES ON lifeflo.* TO 'lifeflo'@'%';
FLUSH PRIVILEGES;
```

**5) Verify login**

```powershell
mysql -u lifeflo -plifeflo -h 127.0.0.1 -e "USE lifeflo; SELECT 1 AS ok;"
```

---

### Link the backend to MySQL (after DB exists)

**macOS / Linux:**

```bash
cd /path/to/sumil
cp backend/.env.example backend/.env
# Edit backend/.env if your password/host/port differ
npm install
npm run db:migrate
npm run db:seed
```

**Windows (PowerShell):**

```powershell
cd C:\path\to\sumil
Copy-Item backend\.env.example backend\.env
npm install
npm run db:migrate
npm run db:seed
```

`DATABASE_URL` in `backend/.env` must match your server, e.g. `mysql://lifeflo:lifeflo@127.0.0.1:3306/lifeflo`.

---

### Smoke test the API (backend running)

Terminal 1 — start API:

```bash
cd /path/to/sumil
npm run dev --workspace=backend
```

**macOS / Linux:**

```bash
curl -sS http://127.0.0.1:4000/api/health
curl -sS http://127.0.0.1:4000/api/public/stats
curl -sS -X POST http://127.0.0.1:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"patient@lifeflo.local\",\"password\":\"password123\"}"
```

**Windows PowerShell:**

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:4000/api/health -Method Get
Invoke-RestMethod -Uri http://127.0.0.1:4000/api/public/stats -Method Get
Invoke-RestMethod -Uri http://127.0.0.1:4000/api/auth/login -Method Post `
  -ContentType "application/json" `
  -Body '{"email":"patient@lifeflo.local","password":"password123"}'
```

Expected: health returns `ok`; stats return numeric fields; login returns a `token` and `user` object (after seed).

---

## Commands

From repository root:

| Command | Purpose |
|---------|---------|
| `cp backend/.env.example backend/.env` | Create backend env file (macOS/Linux) |
| `Copy-Item backend\.env.example backend\.env` | Same on Windows PowerShell |
| `npm install` | Install all workspace dependencies |
| `npm run db:migrate` | Apply Prisma migrations (`migrate deploy` on backend) |
| `npm run db:seed` | Seed demo users, doctors, org, metrics, sample aid request |
| `npm run dev` | Run **frontend** (Vite) and **backend** (Fastify) together |
| `npm run build` | Build frontend + backend |
| `npm run lint` | ESLint (frontend + backend workspaces) |

Backend-only:

```bash
npm run dev --workspace=backend
npm run db:generate --workspace=backend
npm run db:migrate:dev --workspace=backend   # dev migrate (needs DB)
```

Frontend-only:

```bash
npm run dev --workspace=frontend
```

## Admin portal (frontend)

- **`/admin`** — separate layout (sidebar, no public navbar). **ADMIN role only**; others redirect to `/`.
- Sub-routes: `/admin/users`, `/admin/doctors`, `/admin/donations`, `/admin/funding`, `/admin/aid`
- Navbar shows **Admin portal** link when logged in as admin.
- Login as `admin@lifeflo.local` redirects to `/admin` after sign-in.

## API surface (`/api/...`)

All routes are prefixed with **`/api`**. The Vite dev server proxies `/api` → `http://127.0.0.1:4000`.

| Method | Path | Auth | Notes |
|--------|------|------|--------|
| GET | `/health` | — | Liveness |
| POST | `/auth/register` | — | Self-serve roles: DONOR, PATIENT, DOCTOR (creates empty doctor profile for DOCTOR) |
| POST | `/auth/login` | — | Returns JWT + user |
| GET | `/auth/me` | Bearer | Current user |
| GET | `/public/stats` | — | Home page metrics |
| GET | `/doctors` | — | `?specialty=` optional filter |
| GET | `/donations` | — | `?category=EQUIPMENT` etc. |
| GET | `/donations/mine` | Bearer | Current user’s donation offers |
| POST | `/donations` | Bearer | JSON or `multipart/form-data` (`category`, `selection`, `details`, `address`, `contactPhone`, optional `photo` file) |
| GET | `/funding/campaigns` | — | Includes raised total |
| GET | `/funding/contributions/mine` | Bearer | Logged-in user’s fund contributions |
| POST | `/funding/contributions` | Optional Bearer | Mock-completed payment record |
| POST | `/consultations` | Bearer PATIENT | `{ doctorId }` — `doctorId` is **Doctor.id** from `/doctors` |
| GET | `/consultations` | Bearer | Patient / doctor / admin listing; other roles get `[]` |
| GET | `/consultations/:id` | Bearer | Participant |
| GET/POST | `/consultations/:id/messages` | Bearer | Chat log + send |
| POST | `/sos/alerts` | Optional Bearer | `{ lat, lng }` — notifies HOSPITAL_LAB + ADMIN users |
| (side effect) | Consultations | — | Starting a consultation notifies the **doctor**; each **patient/doctor** chat message notifies the **other party** (`Notification` rows for `GET /notifications`) |
| POST | `/aid-requests` | Bearer PATIENT | Patient aid application |
| GET | `/aid-requests` | Bearer | Patient: own; Admin: all |
| GET | `/organizations` | — | Public directory |
| POST | `/organizations` | Admin | Create org |
| POST | `/organizations/:id/members` | Admin | Attach user by email; sets user role HOSPITAL_LAB |
| GET | `/registry/blood-donors` | Hospital_lab or Admin | Blood donation offers |
| GET | `/admin/stats` | Admin | Platform counts (users by role, donations, funding, aid) |
| GET | `/admin/users` | Admin | `?role=` optional filter |
| GET | `/admin/users/:id` | Admin | Single user + doctor profile |
| POST | `/admin/users` | Admin | Create donor/patient/hospital user |
| PATCH | `/admin/users/:id` | Admin | Update email, password, displayName, role, verified; optional `doctor` object when role is DOCTOR |
| PATCH | `/admin/users/:id/verify` | Admin | `{ verified: boolean }` |
| GET | `/admin/doctors` | Admin | All doctor profiles |
| POST | `/admin/doctors` | Admin | Create doctor account + profile |
| PATCH | `/admin/doctors/:id` | Admin | Update specialty, presence, experience |
| GET | `/admin/donations` | Admin | All donation offers; `?category=` |
| POST | `/admin/donations` | Admin | Record offer (optional `donorEmail`) |
| PATCH | `/admin/donations/:id` | Admin | `{ status }` |
| GET | `/admin/funding/campaigns` | Admin | Campaigns with raised totals |
| POST | `/admin/funding/campaigns` | Admin | New zakat/fund campaign |
| PATCH | `/admin/funding/campaigns/:id` | Admin | Update title, goal, currency |
| GET | `/admin/funding/contributions` | Admin | All contributions |
| GET | `/admin/aid-requests` | Admin | All patient aid requests |
| PATCH | `/admin/aid-requests/:id` | Admin | `{ status }` |
| GET | `/admin/audit-events` | Admin | Recent admin audit log |
| GET | `/notifications` | Bearer | In-app inbox |
| DELETE | `/notifications/:id` | Bearer | Remove a notification you own (used after open/dismiss in UI) |

## Seeded demo accounts (`password123`)

| Email | Role |
|-------|------|
| `admin@lifeflo.local` | ADMIN |
| `patient@lifeflo.local` | PATIENT |
| `donor@lifeflo.local` | DONOR |
| `hospital@lifeflo.local` | HOSPITAL_LAB (member of City General Hospital) |
| `dr.rafay@lifeflo.local` … `dr.hassan@lifeflo.local` | DOCTOR (with profiles / presence) |

## Security notes (FYP / dev)

- JWT is stored in **`localStorage`** on the client for simplicity; this is **XSS-sensitive**. Production apps often prefer httpOnly cookies + CSRF strategy.
- Passwords are hashed with **bcrypt** (cost 10).
- Rate limiting: tighter limits on `/auth/*` and `/sos/*` route groups.
- Donation photos are stored on **local disk** under `UPLOAD_DIR`; production should use object storage + signed URLs.
- Funding uses a **mock** `COMPLETED` payment (`providerRef` prefixed with `mock_`) — integrate Stripe (or similar) for real money.

## Out of scope (per proposal)

AI donor–recipient matching, full hospital information systems, and live integrations with national transplant databases are **not** implemented; schema leaves room for future fields only.

## Conventions for agents

- Prefer **small, focused diffs**; match existing formatting and patterns.
- After schema changes: `npm run db:generate` and a new Prisma migration (or coordinated `db push` in solo dev).
- Do **not** commit real secrets; use `.env` locally (gitignored).
