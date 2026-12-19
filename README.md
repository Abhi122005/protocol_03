# Jivaka

Jivaka is a family emergency-readiness prototype for the CV-P03-036 / Hostile Takeover challenge. It provides a single vault-owner demo covering an emergency passport, emergency contacts, first-hour tasks, hospital information, a life vault document list, upload and original-file viewing, legacy-mode UI, SOS UI, and audit logs.

> This repository is a hackathon prototype. Several trust/security features shown in the UI are demonstrations, not production security implementations.

## Repository structure

```text
oneman/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── requirements.txt
│   ├── .env.example
│   └── uploaded_documents/       # runtime uploads; gitignored
└── frontend/
    ├── pages/
    ├── public/
    ├── package.json
    └── package-lock.json
```

## Requirements

- Windows 10/11
- Node.js 20 LTS or a compatible supported Node.js version
- npm
- Python 3.11
- PostgreSQL 18 (PostgreSQL 17 can also be used if paths/commands are adjusted)
- Git

Check installed tools:

```powershell
node --version
npm --version
python --version
git --version
```

## 1. Clone and enter the repository

```powershell
git clone https://github.com/Abhi122005/protocol_03.git
cd protocol_03
```

If the project is already cloned:

```powershell
cd "C:\Users\abhishek\OneDrive\Desktop\oneman"
```

## 2. Install frontend dependencies

The repository contains `package-lock.json`, so use `npm ci`.

```powershell
cd "C:\Users\abhishek\OneDrive\Desktop\oneman\frontend"
npm ci
```

If `npm ci` reports `EPERM`, stop running Next.js/npm processes, then retry:

```powershell
Get-CimInstance Win32_Process |
  Where-Object { $_.CommandLine -like "*oneman*frontend*" -and $_.Name -match "node|npm" } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force }

npm ci
```

Do not run `npm run build` while `npm run dev` is using the same frontend directory; running both can conflict in `.next`.

## 3. Install backend dependencies

Create and activate a virtual environment:

```powershell
cd "C:\Users\abhishek\OneDrive\Desktop\oneman\backend"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

If PowerShell blocks script activation:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

To deactivate later:

```powershell
deactivate
```

## 4. Install PostgreSQL

PostgreSQL is optional for viewing the local fallback, but it is used by this repository when `DATABASE_URL` is configured.

If PostgreSQL is not installed:

1. Download PostgreSQL for Windows from https://www.postgresql.org/download/windows/
2. Run the installer.
3. Install PostgreSQL Server and command-line tools.
4. Keep port `5432` unless intentionally changing it.
5. Set and remember a password for the `postgres` superuser.
6. Optionally install pgAdmin 4 using Stack Builder or the installer.

Verify PostgreSQL 18:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\pg_isready.exe" -h localhost -p 5432
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" --version
```

Expected readiness output:

```text
localhost:5432 - accepting connections
```

If PostgreSQL is installed in another version folder, use that folder instead.

## 5. Create the Jivaka database

Open SQL Shell/`psql`:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -h localhost
```

Enter the `postgres` password set during installation. At `postgres=#`, run:

```sql
CREATE DATABASE jivaka;
\l
\q
```

If `jivaka` already exists, skip the `CREATE DATABASE` step.

## 6. Configure backend environment

From the backend directory:

```powershell
Copy-Item .env.example .env
```

Edit `backend/.env`:

```text
DATABASE_URL=postgresql+psycopg2://postgres:YOUR_PASSWORD@localhost:5432/jivaka
```

Replace `YOUR_PASSWORD`. URL-encode password characters that are reserved in URLs. For example, `@` becomes `%40`. Prefer a strong password and a URL-encoding tool or application configuration for special characters.

Do not commit `.env`; it is gitignored.

Without `DATABASE_URL`, the backend attempts to use `jivaka_data.json` fallback data and will not use PostgreSQL. If the database cannot be reached, the backend also attempts JSON fallback.

## 7. Run the backend

Open terminal 1:

```powershell
cd "C:\Users\abhishek\OneDrive\Desktop\oneman\backend"
.\.venv\Scripts\Activate.ps1
python main.py
```

Backend URLs:

- API health: http://localhost:8000/
- Vault API: http://localhost:8000/api/vault
- Interactive API docs: http://localhost:8000/docs

Verify:

```powershell
curl.exe -sS http://localhost:8000/
curl.exe -sS http://localhost:8000/api/vault
```

## 8. Run the frontend

Open terminal 2:

```powershell
cd "C:\Users\abhishek\OneDrive\Desktop\oneman\frontend"
npm run dev
```

Open http://localhost:3000.

The frontend currently calls `http://localhost:8000` directly. It must be changed to a configurable deployed API URL before a separately deployed frontend is usable by judges.

## 9. Build the frontend

Stop `npm run dev` before a production build, or run the build in a separate clean `.next` directory. On this project:

```powershell
cd "C:\Users\abhishek\OneDrive\Desktop\oneman\frontend"
npm run build
npm start
```

Do not run `next dev` and `next build` against the same `.next` directory simultaneously.

## 10. Test document upload

The repository includes a sample PDF:

- `frontend/public/jivaka_sample_health_policy.pdf`
- Direct URL while frontend is running: http://localhost:3000/jivaka_sample_health_policy.pdf

Test through the UI:

1. Download or open the sample PDF.
2. Open Jivaka in the browser.
3. Open **Life Vault & Docs**.
4. Optionally enter a document title.
5. Click **+ Upload Doc**.
6. Select a PDF, PNG/JPEG, or TXT file.
7. Confirm the document card appears.
8. Click **View Original** for uploaded documents.

Test by API:

```powershell
$pdf = "C:\Users\abhishek\OneDrive\Desktop\oneman\frontend\public\jivaka_sample_health_policy.pdf"
curl.exe -sS -F "title=Jivaka Sample Health Policy" -F "category=Insurance" -F "file=@$pdf" http://localhost:8000/api/vault/documents/upload
```

Runtime uploaded files are stored in `backend/uploaded_documents/`. That directory is gitignored and is local disk storage, not PostgreSQL/object storage.

## 11. Git workflow

Repository:

```text
https://github.com/Abhi122005/protocol_03.git
```

Check and push changes:

```powershell
cd "C:\Users\abhishek\OneDrive\Desktop\oneman"
git status
git add .
git commit -m "feat: describe the change"
git push origin main
```

Do not commit:

- `backend/.env`
- PostgreSQL passwords
- `node_modules/`
- `.next/`
- Python virtual environments/caches
- Runtime uploaded files

## 12. Deployment notes

The judges need a deployed URL and working API. This repository is not automatically deployment-ready:

- Replace frontend `http://localhost:8000` calls with `NEXT_PUBLIC_API_URL` or another environment configuration.
- Set the deployed frontend URL in backend CORS configuration.
- Configure a deployed PostgreSQL `DATABASE_URL`, or intentionally use JSON fallback.
- Configure persistent disk/object storage for uploaded files. Platform ephemeral filesystem storage can delete uploads on restart/redeploy.
- Configure allowed hosts/origins and public HTTP/HTTPS routing.
- Test the deployed frontend in a private/incognito window.
- Test upload and original-file viewing on the deployed backend.

Do not expose a real PostgreSQL password or checked-in `.env`.

## Demo behavior and known limitations

- The prototype is currently organized around one vault owner (Rohan S.), not a multi-patient population.
- SOS is a UI demonstration and does not send real SMS/emergency calls or GPS broadcasts.
- AES-256, OCR, AI extraction, hash chaining, Shamir, and legacy-release labels are presentation/demo concepts unless separately implemented.
- The legacy passcode is a hard-coded demo value and is not production authentication.
- Hospital and policy matching use sample/static data.
- `View Original` opens stored uploaded files; metadata-only documents use a details modal.
- PostgreSQL persistence and local uploaded-file persistence are separate mechanisms.
- Deployment, authentication, authorization, encryption-at-rest, real OCR, secure secret management, and multi-patient isolation require additional work.
- Next.js 15.1.0 has known npm vulnerability warnings; review with `npm audit` and upgrade deliberately before a production deployment.

## Troubleshooting

### Frontend cannot reach backend

- Confirm backend is running on port `8000`.
- Confirm frontend is running on port `3000`.
- Check browser/network console for CORS errors.
- For deployed frontend, replace hard-coded localhost API URLs.

### PostgreSQL connection fails

- Confirm `pg_isready` reports `accepting connections`.
- Confirm the `jivaka` database exists.
- Confirm `.env` contains the correct password, host, port, and database.
- URL-encode reserved password characters.
- Restart `python main.py` after editing `.env`.

### Upload fails

- Confirm the backend is running.
- Confirm the file field is multipart and not empty.
- Confirm `backend/uploaded_documents/` exists and is writable.
- Check FastAPI logs and the browser Network tab.

### Port already in use

Stop the existing process or run an alternative port:

```powershell
python -m uvicorn main:app --host 0.0.0.0 --port 8001
```

If port `8000` changes, update frontend API URLs.
