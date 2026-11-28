# PhilPCI Registry

Working directory: `D:\CMSC 128.2\PhilPCI-Registry`.

## Backend

Use Python 3.12 or newer supported by Django 6.1. In PowerShell from the repository root:

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r backend/requirements.txt
$env:DB_NAME = "philpci"
$env:DB_USER = "postgres"
$env:DB_PASSWORD = "your-local-password"
$env:DB_HOST = "localhost"
$env:DB_PORT = "5432"
.\.venv\Scripts\python backend/manage.py migrate
.\.venv\Scripts\python backend/manage.py createsuperuser
.\.venv\Scripts\python backend/manage.py runserver 127.0.0.1:8765
```

Create the PostgreSQL database first if this is a new installation. `DB_*` environment variables override the defaults in `backend/config/settings.py`. The development server must stay running while using the desktop app. Admin is at http://127.0.0.1:8765/admin/.

## Frontend

In a second PowerShell terminal:

```powershell
cd "D:\CMSC 128.2\PhilPCI-Registry\frontend"
npm ci
npm run dev
```

Use Node.js 24.15 or newer in the Node 24 series, or another version supported by the locked dependencies. The Electron app uses the Django API on port 8765. Running Vite in a plain browser uses local browser storage for patients and findings; the full data collection form needs Electron and the backend.

## Model refactor

`Finding` is the only lesion and intervention storage. Its numeric `segment_id` matches the 11 segments in the coronary map. New device choices include semi-compliant balloon, non-compliant balloon, drug-eluting stent, and drug-eluting balloon. Existing balloon, bare-metal stent, and other values remain readable and editable.

`PciProcedure` retains procedure dates, cardiologist text, artery notes, revascularization details, SYNTAX score, episode association, and complications. The duplicated `used_ivus`, `used_oct`, and `used_rotational_atherectomy` flags are removed; these are recorded on Findings. Old procedure payloads containing those flags or nested `lesions` return an explicit validation error instead of silently ignoring the data.

The patient, episode, MACCE, ECG, laboratory, troponin, echo, and outcome relationships retain the existing API and form contracts. This avoids the unrelated data loss and single-record uniqueness changes in the unfinished model rewrite. Labs still use `LabResult` and `TroponinSerial`; they are used by the data collection form and exports.

### Existing databases

Migrations `0001` and `0002` are unchanged. Apply the new `0003` using `migrate`; do not reset the database or fake migration history. It preserves existing patients, findings, procedures, labs, and complications.

Before removing the obsolete tables and flags, migration `0003` checks that `Lesion` and `Intervention` have no rows and that the retired procedure flags are all false. If any legacy data exists, the migration stops atomically before removing anything. Back up and reconcile those records into the appropriate Findings, verify the transferred values, then retry. The migration does not guess segment mappings or collapse multiple interventions into one finding. Reversing the schema migration recreates empty legacy tables and default false flags; it cannot recreate data manually removed during reconciliation.

The existing local PostgreSQL login must be configured before applying migrations to your registry. The refactor was tested on a separate temporary PostgreSQL 18 instance; your existing registry was not migrated.

## Verification

Backend tests include intake round trips, omitted-section preservation, finding writes and partial updates, device choices and validation, procedure API compatibility, exports, and an upgrade from the old schema. Upgrade tests verify retained data and refusal to drop populated legacy storage.

```powershell
# Isolated SQLite tests; no PostgreSQL credentials needed.
.\.venv\Scripts\python backend/manage.py test core --settings=config.test_settings --noinput
.\.venv\Scripts\python backend/manage.py check --settings=config.test_settings
.\.venv\Scripts\python backend/manage.py makemigrations --check --dry-run --settings=config.test_settings

# PostgreSQL tests: use credentials with permission to create test databases.
# Set DB_NAME to a dedicated name, such as philpci_refactor_verify.
# Django creates and destroys test_<DB_NAME>.
.\.venv\Scripts\python backend/manage.py test core

cd frontend
npm run typecheck
npm test
npm run lint
npm run build
```
