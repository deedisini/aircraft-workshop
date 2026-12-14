# Development roadmap

## 0.1.0 — first local editor

- Documented geometry, coordinates, project schema, persistence, and catalog boundaries.
- Four linked orthographic SVG views generated from one aircraft model.
- Generic templates across civil, research and military support aircraft classes plus blank projects.
- Eight additional generic airframes covering high-wing training, utility, airliners, delta transport, sailplanes and military silhouettes.
- Fuselage, cockpit canopy, paired wing/horizontal tail, and vertical-fin parameters. Every nonblank template includes an editable cockpit.
- Parent-child assembly, naming, visibility, locks, duplication, and deletion.
- Sliders, numeric fields, parameter resets, local placement, and per-component colors.
- 100-operation undo/redo with grouped slider edits.
- IndexedDB local projects, automatic restoration, and 30-second autosave.
- Project duplication and validated JSON backup/import as independent copies.
- Grid/blueprint toggles, shared and independent zoom, per-view pan, maximize, and collapsible panels.
- Unit and browser acceptance tests, including invalid input and storage failures.

This completes the defined 0.1 release boundary and the SRS's basic MVP acceptance workflow. It does not complete every functional requirement assigned to later phases.

## Further 0.1 development

The generic aircraft catalog and differentiated cockpit representations are available. Remaining 0.1 work should stay focused on corrections to the current editor and geometry rather than adding propulsion systems.

## Suggested next milestone — 0.2

Begin civilian engine-installation appearance as a separate, conceptual component system: generic nacelles, pylons, cowlings, inlets, visible fan or propeller, spinner and exhaust. Keep the engine housing distinct from propulsion metadata, and do not imply engineering or performance validation. Reference-sheet exports and reusable component libraries remain later workflow additions.

## Subsequent 0.x releases

Add reference assets and liveries, technology/metadata libraries, and data-only content packs in independently testable steps. Define each system's schema and acceptance criteria before implementation.

## 1.0

Complete SRS Phases 0–3 and the full Version 1.0 acceptance criteria. No franchise-specific pack or private reference document is required.
