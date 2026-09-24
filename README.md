# PhilPCI Frontend

## Overview

PhilPCI is a Windows desktop healthcare data-entry client for the Philippine PCI Registry. This repository contains the frontend only; it does not diagnose, interpret images, or recommend treatment.

## Current Phase

Phase 1 — Interactive Coronary Artery Map. Physicians can select any of 11 configured coronary segments, open a floating finding editor, record lesion and intervention details, save/edit/delete local findings, and review a procedure summary.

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
npm install
npm run dev
```

`npm run dev` starts Vite and launches the Electron application. The supported minimum viewport is 1024 × 720.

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
- `src/components/forms/` — finding entry workflow
- `src/config/` — centralized 11-segment model and SVG geometry
- `src/models/` — clinical data-entry types
- `src/repositories/` — storage boundary and local/API implementations
- `src/api/` — configurable future REST client
- `src/test/` — validation, persistence, and workflow tests

## Coronary Map

The actual client-supplied `coronary-map.jpg` is shown in the application and bundled into its production build. The original remains unchanged at the repository root. Separate SVG vessel paths are aligned over it, providing wide transparent hit targets and 11 permanently visible, numbered segment labels connected to their vessels. Selected and saved segments have distinct visual states, including a checkmark for saved findings. Selecting a segment opens a temporary bottom editor. Exact segment boundaries, PLB/PDA correspondence, and final labels remain subject to clinical validation.

## Persistence and API Integration

Production startup contains no fake clinical data. Phase 1 uses `LocalFindingRepository` and browser local storage. Components depend on the `FindingRepository` interface, so the Django team can enable `ApiFindingRepository` once endpoints and DTOs are agreed. Set a non-secret development URL in `.env` using `.env.example`; frontend environment values are public configuration.

The expected API must provide authenticated CRUD endpoints for findings, define validation/error formats, supply stable IDs and timestamps, and document DTO casing and versioning. Authentication, CSRF/session policy, and offline/conflict behavior must be agreed before enabling remote storage.
