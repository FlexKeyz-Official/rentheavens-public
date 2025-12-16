Local Dev DB (Docker) — RentHeavens

This file explains how to run a local Postgres instance with Docker, push the Prisma schema, and seed initial users so the local dev server behaves like production.

Prerequisites

- Docker and Docker Compose installed on your machine
- Node.js (recommended 18+)
- `npm` available

Quick start

1. Copy example env to `.env.local` and edit if needed:

```bash
cp .env.local.example .env.local
# edit .env.local if you want different credentials
```

On Windows PowerShell run:

```powershell
Copy-Item .env.local.example .env.local
# then edit .env.local in your editor
```

2. Start the local Postgres container:

```bash
npm run local:start-db
```

> Important: if you already have a `.env.local` with production credentials, do NOT overwrite it unless you intend to. Instead copy the example to a new file and update `DATABASE_URL` to point to the local DB before running `npm run db:push`.

For a one-off command on PowerShell that uses the local DB connection without modifying your files, you can set the env var for the command like this:

```powershell
$env:DATABASE_URL = "postgresql://rentheavens:rentheavens@localhost:5432/rentheavens"
npm run db:push
```

3. Wait a few seconds for Postgres to initialize, then push the Prisma schema and seed the DB:

```bash
npm run db:push
npm run db:seed
```

4. Start the dev server:

```bash
npm run dev
```

Notes and tips

- The seed script (`prisma/seed.ts`) creates a small set of test users: `admin@rentheavens.com` (password `admin123`), `owner@rentheavens.com` (password `landlord123`), and `user@rentheavens.com` (password `user123`).

- If you already have a running Postgres on port 5432, either stop it or change the port mapping in `docker-compose.yml` and update `.env.local`.

- To stop the DB container:

```bash
npm run local:stop-db
```

- If you want a fresh DB, remove the `postgres-data` Docker volume (this will delete local data):

```bash
docker-compose down -v
```

Security note

- Do NOT push `.env.local` to version control. The `.env.local.example` file is safe to commit and contains non-sensitive defaults for local development.

If you want, I can also add a small npm script to automatically run `db:push` + `db:seed` after the DB is started.
