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
   URL-encode reserved characters in a password before placing it in `DATABASE_URL` (for example, `@` as `%40`). Changing `POSTGRES_PASSWORD` after the PostgreSQL data volume has been initialized does not change the stored database role password. Do not remove the volume to fix an authentication error; use the password already configured in PostgreSQL or have an authorized database administrator update the role password.
   FastAPI and Alembic use the same settings loader: the absolute `backend/.env` file is used unless a process-level `DATABASE_URL` is set, in which case that environment variable takes precedence for both.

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
   .\.venv\Scripts\alembic.exe upgrade head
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

## Database connectivity and migrations

Run these commands from the repository root after setting up `backend/.env`. They use the same validated `DATABASE_URL` as FastAPI:

```powershell
Set-Location backend
.\.venv\Scripts\alembic.exe current
.\.venv\Scripts\alembic.exe upgrade head
@'
from sqlalchemy import create_engine, text
from app.config import settings

engine = create_engine(settings.database_url)
try:
    with engine.connect() as connection:
        print(connection.execute(text("SELECT 1")).scalar_one())
finally:
    engine.dispose()
'@ | .\.venv\Scripts\python.exe -
Set-Location ..
```

`SELECT 1` should print `1`. A healthy `/health` response only verifies the API process, not database connectivity.

## Test customer, agent, and admin login

Set the following environment variables from a secure source for accounts already seeded in PostgreSQL. This command prints only each role's pass/fail result, not credentials or tokens:

```powershell
$accounts = @(
  @{ role = "customer"; email = $env:CUSTOMER_EMAIL; password = $env:CUSTOMER_PASSWORD },
  @{ role = "agent"; email = $env:AGENT_EMAIL; password = $env:AGENT_PASSWORD },
  @{ role = "admin"; email = $env:ADMIN_EMAIL; password = $env:ADMIN_PASSWORD }
)
foreach ($account in $accounts) {
  $body = @{ email = $account.email; password = $account.password } | ConvertTo-Json -Compress
  $response = Invoke-RestMethod -Method Post `
    -Uri "http://localhost:8000/api/v1/auth/login" `
    -ContentType "application/json" -Body $body
  if ($response.user.role -ne $account.role) {
    throw "$($account.role) login returned an unexpected role"
  }
  Write-Output "$($account.role) authentication passed"
}
```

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

Set `TEST_DATABASE_URL` to the isolated connection. For migrations, temporarily point `DATABASE_URL` at that same test URL; the Alembic environment intentionally reads `DATABASE_URL`, not `TEST_DATABASE_URL`. The backend test fixture also verifies the test URL does not target the configured development database before it runs any `TRUNCATE` statements.

```powershell
$previousDatabaseUrl = $env:DATABASE_URL
$env:TEST_DATABASE_URL = "postgresql+psycopg://assistflow_test:<test-only-password>@127.0.0.1:55440/assistflow_test"
cd backend
try {
  $env:DATABASE_URL = $env:TEST_DATABASE_URL
  .\.venv\Scripts\alembic.exe upgrade head
  if ($LASTEXITCODE -ne 0) { throw "Test database migration failed" }
  if ($null -eq $previousDatabaseUrl) {
    Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
  } else {
    $env:DATABASE_URL = $previousDatabaseUrl
  }
  .\.venv\Scripts\python.exe -m pytest -v
  if ($LASTEXITCODE -ne 0) { throw "Backend tests failed" }
} finally {
  if ($null -eq $previousDatabaseUrl) {
    Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
  } else {
    $env:DATABASE_URL = $previousDatabaseUrl
  }
  Remove-Item Env:TEST_DATABASE_URL -ErrorAction SilentlyContinue
  Set-Location ..
}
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