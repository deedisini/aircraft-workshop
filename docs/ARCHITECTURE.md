# Architecture

`schemas/project.ts` defines and validates portable project data. `catalog/templates.ts` supplies generic starter data. `geometry/aircraft.ts` generates meshes and projects them without browser or UI dependencies.

`stores/editor.ts` owns project edits, selection, bounded history, and dirty state. `storage/projects.ts` provides serialized IndexedDB writes and validated reads. `exports/project.ts` handles portable JSON. `editor/` contains the viewports, assembly tree, property controls, and project dialog. `App.tsx` connects these pieces and handles lifecycle/autosave.

`stores/organization.ts` calculates branch moves for both the drag preview and the committed edit. The component array stores sibling order. Reparenting by drag subtracts the new parent's world position from the branch's world position. Children retain their offsets.

`geometry/outline.ts` supplies default paths, point movement, subdivision and sampling. The point editor and mesh generator share its local coordinates. Anchors, optional lower fuselage radii and explicit handles are persisted; symmetric legacy body outlines simply omit the lower value. Selection, projection and pointer capture stay in the editor.

`stores/layout.ts` validates local workspace preferences under `aircraft-workshop.layout.v1`. Layouts store percentages per group, with separate desktop layouts for each visible sidebar combination. Resizing bypasses aircraft history. Invalid settings fall back to defaults and storage failures show a notice.

State flow: control action → validated immutable project update → mesh generation → four SVG projections. Saving serializes the project, never the SVG or mesh. Changing the renderer later does not change the persisted model.

History contains up to 100 prior snapshots. A slider drag is one history transaction; numeric edits commit on blur or Enter. Selection and view preferences are transient and do not enter project history. New/open/import resets history to the incoming project.

Only the local development/build tools access the network. The built application has no remote assets, analytics, APIs, or account dependency. Serve `dist/` locally to use it without internet; installation as an offline PWA is not part of 0.1.
