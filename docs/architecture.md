# Frontend architecture

The renderer owns interaction and form state. It calls a `FindingRepository`, currently backed by local storage. `ApiFindingRepository` is an inactive adapter for the future Django REST API. This dependency direction keeps storage details out of React components.

The opening screen is a local access gateway, not authentication. It states that no account is connected, reads the local finding count through the same hook as the map and summary, and does not create sample clinical data or a separate procedure record. A verified sign-in flow must wait for the Django authentication contract.

Electron enables context isolation, disables Node integration, and exposes only application metadata through the preload bridge. The renderer has no filesystem or unrestricted Node access.

The supplied JPEG is displayed inside the coronary SVG. SVG paths in `coronarySegments.ts` are traced against visible vessel strokes and provide vessel-shaped hit targets and selection highlights. The map toolbar also provides a segment picker for keyboard or precise selection. A compact editor is placed beside the click and clamped inside the window. Clinical review can change path geometry, marker coordinates, names, and boundaries without rewriting the workflow. The current segment mapping is a provisional UI interpretation of an unlabeled drawing.
