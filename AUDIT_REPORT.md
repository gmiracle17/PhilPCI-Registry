# PhilPCI Registry audit

Reviewed: 29 October 2026. Scope: frontend, Electron bridge, Django API, models, serializers, migrations, exports, configuration, dependencies, tests, and setup/documentation.

This is a code and automated behavior review, not a claim that every possible defect has been ruled out. Application source was not changed. Backend probes used synthetic records in a separate in-memory SQLite database; no existing patient database was modified. A temporary Python environment was used to install dependencies. A temporary frontend race reproduction test was run and removed.

## Verification results

| Check | Result |
| --- | --- |
| Frontend TypeScript, renderer and Electron | Passed |
| ESLint | Passed |
| Existing Vitest suite | 13 tests passed across 3 files |
| Full frontend build, including Electron compilation | Passed |
| npm dependency audit | 12 affected packages: 2 critical, 7 high, 3 moderate; these are package counts, not independent exploit counts |
| Backend installation from requirements.txt alone | Installation succeeds, but startup fails: PostgreSQL driver is missing; openpyxl is also undeclared |
| Django system check after supplementing dependencies | Passed |
| Migration/model consistency, isolated SQLite configuration | No changes detected; migrations applied successfully |
| Existing backend tests | Zero tests discovered |
| Django deployment check | Failed: 1 error and 7 warnings |
| Synthetic API probes | Confirmed the defects detailed below |
| Frontend async race reproduction | Confirmed another patient's findings can replace those of the currently selected patient |

Not verified: an actual PostgreSQL connection/schema, existing database contents, GUI layout in a running Electron window, NSIS installer execution on a clean Windows machine, backups/restoration, multi-user load, and clinical correctness of vessel boundaries or medical categories. No Python vulnerability audit was performed. Dependency audit results are a point-in-time snapshot.

## Fix first

### 1. Critical: API records can be read, modified, exported, and deleted anonymously

Evidence: `backend/core/views.py:137`, `backend/core/views.py:314`, and `backend/config/settings.py`. No global permission policy or per-view access restrictions are configured. Anonymous probes returned 201 for creating a patient, 200 for listing records, and 204 for deleting a patient. Deleting that patient also deleted their findings through cascading relationships. Export probes also succeeded anonymously.

Impact: any process/client able to reach the API can access or change the registry. Localhost binding limits network reachability but does not authenticate local callers. `CORS_ALLOW_ALL_ORIGINS = True` additionally permits arbitrary browser origins to read allowed responses, subject to browser networking restrictions.

Update: establish clinician authentication, require authenticated access by default, restrict record/export/delete permissions, scope queries to authorized users or facilities, and restrict CORS. Design the Electron authentication/session flow together with these changes. Add authorization tests for every route.

### 2. High: switching patients during a save can display the wrong patient's findings

Evidence: `frontend/src/hooks/useFindings.ts:10`, `frontend/src/hooks/useFindings.ts:22`. A save captures patient A's `refresh` callback. If the user selects B while the request is pending, the eventual A refresh increments the shared request counter and can replace B's findings with A's results.

Confirmed with a deferred-promise hook test: load A, begin saving A, switch to B, resolve A's save; the hook returns findings with `patientId: 1` while its current input is patient 2. The same pattern exists for deletion.

Impact: misleading patient summaries; editing a displayed finding can combine its old ID with the newly active patient ID in `App.tsx`, risking reassignment.

Update: track patient identity/generation for all reads and mutations, ignore stale mutation completions, and keep mutation refreshes tied to the current scope. Add the reproduced race as a permanent regression test when fixing it.

### 3. High: the collection form overwrites the first historical record

Evidence: `backend/core/serializers.py:290` and `frontend/src/components/forms/patientDataSchema.ts:222`. Both choose the first episode, procedure, lab, ECG, outcome, and relevant echo instead of using an explicit encounter/record ID. The API write path provides no selection of a later record.

Confirmed: with two procedures present, submitting the collection form's procedure section changed the first procedure and left the second unchanged. The first procedure can also be linked automatically to the latest episode, which may not be the episode shown in the form.

Update: introduce explicit encounter/episode/procedure selection and record IDs in nested updates. Provide separate create-versus-edit actions. Preserve historical measurements and visits.

### 4. High: findings are not associated with procedures

Evidence: `backend/core/models.py:183`, `frontend/src/models/finding.ts:18`, and `frontend/src/App.tsx:63`. Findings belong only to a patient; the UI labels the patient's combined findings as the current procedure and procedure summary.

Impact: repeat PCI procedures cannot have separate maps, findings, device histories, or summaries. The separate `Lesion`/`Intervention` models are not the same records used by the map.

Update: settle one canonical procedure/lesion/intervention structure, migrate existing findings deliberately, and filter map/summary/export data by the selected procedure. Support multiple lesions/devices where required by the registry specification.

### 5. High: backend validation permits invalid or contradictory records

Evidence: `backend/core/serializers.py:350`, `backend/core/models.py:5`, and the intake serializers. Synthetic API requests accepted age 999, negative height and weight, a performed intervention with negative diameter and no device length, and ER consultation before index chest pain.

The frontend validates some of these fields, but API callers can bypass it. Most numeric model fields have no domain minimum/maximum, and there is no cross-field timeline or intervention validation. Checkbox details can contradict their parent flags.

Update: add server-side domain validation and database constraints where appropriate. Validate finite numbers, dimensions, required device information, timeline order, patient/episode consistency, and conditional fields. Confirm clinical ranges and permissible unknown values with the registry owners.

### 6. High: installation is not reproducible from backend requirements

Evidence: `backend/requirements.txt` omits a PostgreSQL adapter and `openpyxl`, which is imported at module load by `backend/core/views.py:3`. A clean installation failed Django startup with `Error loading psycopg2 or psycopg module`.

Update: declare and pin the PostgreSQL driver and openpyxl, document Python/PostgreSQL versions, and test installation in a fresh environment. The current listed package versions resolved successfully during this review; the immediate defect is missing dependencies.

### 7. High: dependency audit reports affected Electron and toolchain packages

`npm audit --json` reported:

| Severity | Packages |
| --- | --- |
| Critical | concurrently, shell-quote |
| High | electron, vite, follow-redirects, http-cache-semantics, source-map-js, undici, zod |
| Moderate | vitest, @vitest/mocker, fast-uri |

Electron contributes to the shipped desktop runtime even though it is declared in devDependencies. Several other findings affect development/build/testing tools; exploitability depends on how those tools and vulnerable features are used. The counts alone do not establish an exploitable attack in every workflow.

The audit offered updates including concurrently 10.0.6, Vite 8.3.5, Vitest 5.0.5, and Electron 45.1.0. Treat these as the audit's suggested candidates, then verify compatibility and current advisories before updating. Replace blanket `latest` declarations with deliberately chosen versions/ranges and refresh the lockfile through reviewed updates. Do not apply forced upgrades blindly.

## API and data defects

### 8. High: null nested sections cause patient creation to return 500

Evidence: `backend/core/serializers.py:282`. `_pop_sections` only removes non-null sections from validated data, even though several section serializers explicitly allow null. Null sections remain as unexpected Patient constructor arguments.

Confirmed: POST with `{"patient_code":"NULL-1","smoking":null}` and the equivalent `episode:null` each returned 500 with `TypeError: Patient() got unexpected keyword arguments`. The transaction rolled back the patient creation.

Update: always remove recognized section keys, then handle null according to the documented leave-unchanged behavior. Test omitted, null, empty, and populated sections on create and update.

### 9. Medium: finding PATCH requests behave like full PUT requests

Evidence: `backend/core/views.py:323`. The custom update method does not pass `partial=True` through to the serializer.

Confirmed: PATCH containing only notes returned 400 requiring segment, lesion, stenosis, calcification, and intervention fields.

Update: honor the partial flag and define distinct semantics for create/upsert versus update. Upsert behavior should not bypass future object-level permission checks.

### 10. Medium: updating nested procedure lesions crashes

Evidence: `backend/core/serializers.py:101`. Nested lesions can be created, but there is no nested update implementation.

Confirmed: PATCH `/api/procedures/<id>/` with `{"lesions":[]}` raised DRF's writable-nested-fields AssertionError and produced a server error.

Update: implement an explicit atomic nested update with defined replace/merge/delete behavior, or reject nested updates with a clear validation error and expose dedicated child endpoints. Wrap procedure creation in a transaction as well; it currently lacks the atomic protection used for patient intake.

### 11. Medium: duplicate and unassigned findings are accepted

Evidence: `backend/core/models.py:203` and `backend/core/serializers.py:366`. Patient is optional and no uniqueness constraint prevents multiple findings for the same displayed segment.

Confirmed: two different finding IDs for one patient and segment both returned 201; an unassigned finding also returned 201. The UI chooses the first matching finding for editing and counts all rows as segments, so duplicates can produce inaccurate counts or negative remaining-segment totals.

Update: define whether the domain supports one or multiple lesions per segment. Either enforce uniqueness within a procedure or expose multiple lesions explicitly. Require a patient/procedure for new records and provide a deliberate migration/recovery path for legacy unassigned records. Count distinct segment IDs in segment summaries.

### 12. Medium: invalid patient filters silently return all findings

Evidence: `backend/core/views.py:318`. Non-numeric `?patient=` values fall back to an unfiltered queryset.

Confirmed: `?patient=invalid` returned 200 and all synthetic findings.

Update: validate filters and return 400 for malformed values. Ensure authorization scoping happens independently of filters. Apply filtering on the server for Electron instead of fetching every patient's findings and filtering in the renderer.

### 13. Medium: the older findings export is unsafe and fragile

Evidence: `backend/core/views.py:333`. The findings-only export writes raw strings, unlike the patient registry export, which sanitizes illegal characters and forces formula-looking text to string cells.

Confirmed: notes `=1+1` produced an Excel formula cell in `/api/findings/export/excel/`. Notes with a control character caused that endpoint to return 500. The main patient registry export handled both tested cases correctly.

Update: consolidate export code around the existing safe helpers. Include patient and procedure identity in findings exports, check permissions, and test formulas/control characters. The main registry export also omits legacy Lesion/Intervention records despite claiming to export all registry data; include them if that model remains supported. Include stable relationship IDs so multiple lab/episode records can be reconstructed from exported sheets.

## Frontend reliability and user experience

### 14. Medium: unsaved edits can be lost

Evidence: `frontend/src/components/forms/FindingForm.tsx:13`, `frontend/src/components/forms/FindingPopover.tsx`, and `frontend/src/components/forms/PatientDataForm.tsx:69`.

Navigation, Escape, closing the popover, and selecting another segment discard draft state without a dirty-state warning. Form inputs remain editable while saves are pending; the response resets form state and can erase edits made during the request. Finding refresh also clears the list before refetching, temporarily resetting the editor and summary.

Update: track dirty state, offer save/discard/cancel on navigation, preserve drafts where useful, and disable editing during a save or merge responses without overwriting newer drafts.

### 15. Medium: intervention details remain saved when the user chooses No

Evidence: `frontend/src/components/forms/FindingForm.tsx:23`. Choosing No only changes `performed`; device details and imaging/therapy flags remain in the payload. Backend validation does not normalize or reject the contradiction.

Update: agree whether the hidden values should be cleared or retained as a draft. Save a consistent record, and make exports and summaries follow the same rule.

### 16. Medium: loading and connection recovery are incomplete

Evidence: `frontend/src/hooks/useFindings.ts:10`, `frontend/src/App.tsx:119`, and `frontend/electron/main.ts:9`.

Patient loading runs once and offers no explicit retry. Findings refresh does not set loading status, and editors can open before existing findings have loaded. Fetch calls have no application-defined timeout or cancellation. If the backend starts after the app or a request stalls, the user receives limited guidance.

Update: show backend connectivity, loading and retry controls; prevent saving a new finding before initial scope loading finishes; use request timeouts/cancellation and structured errors. Keep existing findings visible during background refreshes.

### 17. Medium: browser and desktop modes use different data stores without a clear distinction

Evidence: `frontend/src/App.tsx:19`, `frontend/src/repositories/patientRepository.ts`, and `frontend/src/repositories/ApiFindingRepository.ts`.

Browser preview uses localStorage; Electron uses Django. Browser-entered data does not automatically reach the registry. The data collection form is offered in the browser but requires Electron. The unused API findings adapter ignores its patient filter contract and would return all findings if activated as written.

Update: label preview/demo storage clearly and disable unsupported actions, or implement one supported browser API mode. Repair or remove unused adapters and procedure components. Validate localStorage shapes and report corruption instead of silently treating it as an empty registry, which can later be overwritten.

### 18. Low/medium: clinical and UI representations disagree

Evidence: `frontend/src/models/pci.ts`, `frontend/src/models/finding.ts`, `backend/core/models.py:132`, and `frontend/src/config/coronarySegments.ts`.

There are two lesion category systems (A/B/C versus A/B1/B2/C), two device vocabularies, and different segment definitions. Backend sex includes O, while frontend Patient typing excludes it and displays it as unspecified. Procedure status is always In progress; no completion state is persisted. Some text says all data is on this device even though backend deployment is a separate concern.

Update: publish one versioned data dictionary and use it across UI, API, exports, and migrations. Add an explicit draft/completed/amended workflow. Confirm the map geometry and clinical labels with a qualified reviewer; this audit does not validate anatomy.

### 19. Low: accessibility and presentation need a real-window pass

The code supports keyboard selection and labels many controls, which is a useful starting point. The popover moves focus into its editor but does not explicitly restore focus to the invoking vessel on close. The segment picker All segments option resolves to ID 0 and does not clear the current selection. Coordinate calculations use the SVG bounding box even though CSS adds padding, so keyboard/picker anchors can drift from the actual rendered vessel.

Update: restore focus after closing, define the picker reset action, calculate SVG screen coordinates with its transformation matrix, and test keyboard-only workflows, zoom, contrast, long errors, scrolling, and the 1024x720 minimum window. These layout/accessibility observations are code-derived, not a completed visual inspection.

## Configuration, operations, and maintenance

### 20. High before deployment: configuration is development-only

Evidence: `backend/config/settings.py:23`, `backend/config/settings.py:59`, and `frontend/electron/main.ts:7`.

The Django secret and database password are committed; DEBUG is enabled, CORS is unrestricted, and database credentials are hardcoded. The desktop API URL is fixed at `127.0.0.1:8765/api`; `.env.example` advertises port 8000 and does not configure that bridge. The deployment check reports a console email backend error plus seven security warnings, including DEBUG, empty production hosts, insecure secret, and transport/cookie settings.

Update: separate development/production settings, load secrets/database connection/API endpoint from explicit configuration, rotate credentials before deployment, and use a restricted database account. Apply HTTPS/cookie/HSTS settings to the actual deployment architecture; do not blindly force them on a loopback-only development setup. The installer bundles the frontend, not Django or PostgreSQL, so document and implement backend installation/startup/health checks.

### 21. Medium: queries and exports will become expensive as the registry grows

Patient list responses include full nested records and have no pagination. Their prefetches do not cover all nested procedure lesions/interventions/complications and lab troponins. Intake responses re-query the patient without the optimized relationships. Electron lists all findings across all patients. Exports build a complete in-memory workbook and scan all cells to size columns.

Update: provide lightweight patient summaries and paginated searches, load full details on demand, filter findings by selected procedure/patient, measure query counts and add missing prefetches, and use background/streaming exports for large datasets. Update frontend response handling when introducing pagination.

### 22. Medium: concurrency, auditing, and recovery are missing

There is no record revision check or user attribution/change history. Two editors can overwrite each other's work. Intake replaces comorbidities and troponin rows, changing child IDs and making historical changes hard to reconstruct. Most clinical rows have no creation/update timestamps. Backup/restore and record amendment procedures are not documented.

Update: add optimistic concurrency, actor/timestamp audit events, stable child IDs and explicit deletion semantics, tested backups, and a deliberate archival/deletion policy. Decide which fields distinguish unknown from no: many boolean defaults currently collapse that distinction.

### 23. Medium: test coverage and documentation lag behind the implementation

Backend tests are an empty scaffold. Existing frontend tests exercise localStorage mode, not the real Electron/API bridge, full collection form, exports, or delayed-request behavior. There is no checked-in CI workflow. The root README contains only the project title; frontend README and architecture notes still describe missing weight/patient links and an earlier preload bridge, although those features now exist. A SQLite database is tracked even though active settings use PostgreSQL; its contents were not inspected.

Update: add CI for clean installation, typecheck, lint, tests, build, migration drift and dependency scans. Prioritize API permission checks, cross-patient race tests, null sections, nested updates, validation, duplicate handling, export safety, and form save/reopen round trips. Add PostgreSQL integration tests and an Electron smoke test. Document setup, backend port, database ownership, migrations, backup/restore, installer prerequisites, and browser-preview behavior. Remove the tracked database if it is an obsolete development artifact after checking whether any data must be retained; do not remove it blindly. Compiled Python cache files are also tracked despite ignore rules; remove those generated files from Git tracking so routine execution does not create repository noise.

## Recommended implementation order

1. Repair dependency declarations and create a reproducible setup; fix anonymous access and the cross-patient race.
2. Agree on encounter/procedure/lesion ownership and migrate data without losing historical records.
3. Add backend validation and fix null sections, PATCH semantics, nested updates, filtering, duplicates, and export safety.
4. Upgrade audited dependencies with compatibility tests; configure Electron navigation/new-window restrictions, a production CSP, denied-by-default permissions, and validated IPC senders/arguments. Existing context isolation, sandboxing, and disabled Node integration are good foundations.
5. Add dirty-state handling, reliable loading/retry, procedure selection, and clear storage/connection indicators.
6. Add CI, PostgreSQL integration tests, query/load checks, backup restoration testing, and clean-machine installer verification.

Suggested feature improvements after these fixes: searchable patient records, explicit episode/procedure timelines, multiple lesions/devices per segment where required, persisted completion/amendment states, structured field-level validation, export previews with selected scope, and an audit-history view. Prioritize correctness and record identity before adding dashboards.

## Reference guidance

- [DRF permissions](https://www.django-rest-framework.org/api-guide/permissions/): the default permission policy allows unrestricted access unless overridden.
- [Django deployment checklist](https://docs.djangoproject.com/en/6.0/howto/deployment/checklist/): environment-specific secrets, DEBUG, hosts, deployment checks, and production servers.
- [Electron security guidance](https://www.electronjs.org/docs/latest/tutorial/security): current runtime versions, CSP, navigation/window restrictions, permissions, and IPC sender validation.

The vulnerability counts and suggested update candidates above came from the local npm audit command, not from the general reference pages.
