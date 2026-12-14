# Schema 4

Schema 4 adds a required cockpit `style`: `conventional`, `bubble`, `open`, `flight-deck`, `flight-deck-roof` or `open-recess`. Cockpits retain length, width and height in meters and the same optional station outline as a fuselage. Loading schema 1, 2 or 3 upgrades the version without changing geometry or adding components. New saves use version 4 and require this build. The application remains version 0.1.0.

An aircraft project contains `schemaVersion`, `id`, `name`, `createdAt`, `updatedAt`, and `components`. IDs are UUIDs and timestamps are ISO UTC strings. A project may be empty and may contain up to 256 components.

Every component has an ID, name, kind, nullable parent ID, visibility, editing lock, hex color, translation (`x`, `y`, `z`), and kind-specific parameters. A parent defines local translation and inherited visibility. A component lock protects that component's direct edits; deleting/duplicating a subtree is blocked if it contains a locked component. Maximum hierarchy depth is 16.

- Fuselage and cockpit have length, width and height.
- Cockpit style controls the default station profile and mesh representation. Conventional is a faceted enclosed cabin, bubble is a rounded raised canopy, and legacy `open` is an independent rim, forward windscreen and shallow well. `flight-deck` is an attached-fuselage detail with compact framed side panes and a slanted windshield that leaves the roof clear; `flight-deck-roof` is the explicit roof-wrap variant; `open-recess` uses a body-colored coaming, a short windscreen and a dark recess. Surface details do not subtract geometry from their parent or model an interior. Custom outlines survive style changes and drive the editable anchored footprint; removing an outline restores that style's defaults. Derived face colors distinguish panes, frames and the recess without storing a separate mesh.
- Paired wing / horizontal tail: span, root chord, tip chord, rearward tip sweep offset, tip rise, thickness.
- Vertical fin: height, root chord, tip chord, rearward tip sweep offset, thickness.

Parameter ranges are defined once in `schemas/project.ts` and reused by inputs and validation. Bounds are numerical integrity limits, not engineering validity limits. Dimensions are derived from geometry; other performance specifications are not calculated.

## Outline coordinates

Each optional `outline` is an array of nodes with a `point` and optional absolute `incoming` and `outgoing` handles in the same dimensionless basis. A missing handle lies one third of the way to the adjacent anchor. Splitting a segment uses de Casteljau subdivision at its midpoint. Removing the outline restores the parameterized defaults.

- Wings and fins have 3 to 128 anchors. In each triple `[u,v,w]`, u (0 to 1.5) scales half-span and rise for a wing or height for a fin. X in meters is `-rootChord/2 + u*sweep + v*rootChord + w*tipChord`. Both chord weights range from -4 to 4. This affine basis preserves sweep and chord edits after subdivision.
- Fuselages and cockpits have 2 to 32 stations. Triples hold a fraction of length from the center and multipliers of half-width and upper half-height (0 to 3). Body nodes may also store an optional lower half-height multiplier, defaulting to the upper value for backward-compatible symmetry. Stations increase strictly from -0.5 to 0.5. Handle stations must stay between their anchors.

## Migration

Loading schema 1, 2 or 3 from IndexedDB or JSON upgrades the version to 4 in memory. Version 1 has no outline field. Versions 1 and 2 cannot contain cockpits. Version 3 cockpits receive `style: bubble`, preserving the original default canopy and any custom outline, parameters, color and placement. A style field in version 3 is rejected rather than discarded. No database index changes are needed. The next save or export writes schema 4, which older builds cannot open. Keep an original backup for use with those builds. Imports clone validated project and component IDs to avoid overwrites. Other versions and unknown cockpit styles are rejected.
