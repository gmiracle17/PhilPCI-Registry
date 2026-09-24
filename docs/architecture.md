# Frontend architecture

The renderer owns interaction and form state. It calls a `FindingRepository`, currently backed by local storage. `ApiFindingRepository` is an inactive adapter for the future Django REST API. This dependency direction keeps storage details out of React components.

Electron enables context isolation, disables Node integration, and exposes only application metadata through the preload bridge. The renderer has no filesystem or unrestricted Node access.

The SVG geometry and all segment metadata live in `coronarySegments.ts`. The paths are a UI reconstruction of the supplied reference, not an anatomically authoritative model. Clinical review can change path geometry, marker coordinates, names, and boundaries without rewriting the workflow.
