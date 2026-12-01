# AssistFlow

AssistFlow is a local MVP for customer support tickets and a public knowledge base.

## Prerequisites

- Python 3.13
- Node.js 24
- Docker and Docker Compose
- PostgreSQL 16 through Docker Compose

## Development setup

1. Create the root Compose environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Replace `POSTGRES_PASSWORD` in `.env` with a strong local password.

3. Create the backend environment file:

   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```

4. Use the same PostgreSQL password and database values in `DATABASE_URL`. Replace `JWT_SECRET` and any seed bootstrap passwords with values kept only in `backend/.env`.

5. Start PostgreSQL:

   ```powershell
   docker compose up -d postgres
   docker compose ps postgres
   ```

   Redis is included for shared login rate limiting:

   ```powershell
   docker compose up -d postgres redis
   ```

6. Install and start the backend:

   ```powershell
   cd backend
   py -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
   ```

7. Install and start the frontend in a separate terminal:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

The API health and documentation URLs are `http://localhost:8000/health` and `http://localhost:8000/docs`. The frontend default URL is `http://localhost:5173`.

Never commit `.env`, database credentials, JWT secrets, or seed bootstrap passwords.

## PostgreSQL test database

Backend tests must use an isolated PostgreSQL database and require `TEST_DATABASE_URL`.
Do not run tests against the development `assistflow` database. Create a separate disposable database before pytest:

```powershell
docker run --detach --rm --name assistflow-test-postgres `
  -e POSTGRES_DB=assistflow_test `
  -e POSTGRES_USER=assistflow_test `
  -e POSTGRES_PASSWORD=<test-only-password> `
  -p 55440:5432 postgres:16-alpine
```

Set `TEST_DATABASE_URL` to the isolated connection, apply migrations, and run pytest:

```powershell
$env:TEST_DATABASE_URL="postgresql+psycopg://assistflow_test:<test-only-password>@127.0.0.1:55440/assistflow_test"
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m pytest -v
docker stop assistflow-test-postgres
```

## Phase 10 verification

With a dedicated PostgreSQL test database and the backend running against it:

```powershell
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m pytest -v

cd ..\frontend
npm test
npm run build
npm audit
npx playwright install chromium
npm run test:e2e
git diff --check
```

Playwright uses `frontend/playwright.config.ts`. Mutation workflows run once on desktop, while public/RBAC and overflow checks run across desktop, mobile, tablet, and laptop/wide-desktop projects.