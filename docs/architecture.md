# Frontend architecture

The renderer owns interaction and form state. It calls a `FindingRepository`, currently backed by local storage. `ApiFindingRepository` is an inactive adapter for the future Django REST API. This dependency direction keeps storage details out of React components.

Electron enables context isolation, disables Node integration, and exposes only application metadata through the preload bridge. The renderer has no filesystem or unrestricted Node access.

The supplied JPEG is displayed inside the coronary SVG. SVG centerlines in `coronarySegments.ts` sit over the actual image and provide vessel-shaped hit targets, leader lines, persistent numbered labels, and selection highlights. Clinical review can change path geometry, label coordinates, marker coordinates, names, and boundaries without rewriting the workflow. The current segment mapping is a provisional UI interpretation of an unlabeled drawing.
