# PhilPCI Frontend

## Overview

PhilPCI is a Windows desktop healthcare data-entry client for the Philippine PCI Registry. This `frontend/` directory contains the desktop client; it does not diagnose, interpret images, or recommend treatment.

## Current Phase

Phase 1 — Patient intake and interactive coronary map. The app opens on Home, with an Add new patient button that opens the intake form. The form's Home button returns to Home without submitting. After saving or selecting an existing patient, physicians can view patient details, including weight, beside the coronary map, select any of 11 configured segments, and record lesion and intervention findings. Home, Patient records, Findings, and Procedure summary are available from the sidebar. The intake page is not a sign-in: no clinician identity is verified until backend authentication is integrated.

## Tech Stack

- Electron with an isolated preload bridge
- React and strict TypeScript
- Vite
- Accessible interactive SVG
- Vitest and React Testing Library
- electron-builder (NSIS)

## Backend Architecture

The backend is maintained separately and is expected to use Django REST Framework with PostgreSQL. The desktop renderer communicates only through a REST API; it must never connect directly to PostgreSQL.

## Development

```powershell
cd frontend
npm install
npm run dev
```

`npm run dev` starts Vite and launches the Electron application. The layout adapts to smaller laptop windows, though a wider window is preferable for the map and finding editor together.

## Quality Commands

```powershell
npm run typecheck
npm run lint
npm run test
npm run build
npm run dist
```

`npm run dist` creates a Windows NSIS package in `release/`. Code signing is intentionally not configured.

## Project Structure

- `electron/` — secure main process and minimal preload bridge
- `src/components/coronary/` — SVG map and accessible segments
- `src/components/home/` — Home and patient intake pages
- `src/components/forms/` — finding entry workflow
- `src/config/` — centralized 11-segment model and SVG geometry
- `src/models/` — clinical data-entry types
- `src/repositories/` — storage boundary and local/API implementations
- `src/api/` — configurable future REST client
- `src/test/` — validation, persistence, and workflow tests

## Coronary Map

The actual client-supplied `coronary-map.jpg` is shown in the application and bundled into its production build. The original remains unchanged at the repository root. Separate SVG vessel paths are traced against its visible vessel strokes, with wide transparent hit targets and clearly visible selection lines. Hover or keyboard focus reveals the segment name; selection strengthens the trace and opens a compact editor beside the vessel. A segment picker in the toolbar offers a precise alternative to pointer selection. Saved findings have a check marker. Exact segment boundaries, PLB/PDA correspondence, and final labels remain subject to clinical validation.

## Persistence and API Integration

Production startup contains no fake clinical data. In Electron, patient records and findings use the existing Django API through the preload bridge; in a browser preview they use local storage. The backend patient model does not yet include weight, so weight is stored on this device by patient ID. The backend also has no patient-to-finding relationship; the frontend stores that association locally and shows findings only for the selected patient on that device. These fields must be moved to the backend before multi-device or production clinical use. Set a non-secret development URL in `.env` using `.env.example`; frontend environment values are public configuration.

The expected API must provide authenticated CRUD endpoints for findings, define validation/error formats, supply stable IDs and timestamps, and document DTO casing and versioning. Authentication, CSRF/session policy, and offline/conflict behavior must be agreed before enabling remote storage.
