# Decisions for 0.1

## Release boundary

0.1.0 is the first usable development release: a generic aircraft catalog and a blank project, four synchronized orthographic views, fuselage/cockpit/paired-wing/fin editing, a parent-child assembly, undo/redo, local projects, autosave, and portable JSON backups. It implements the core Phase 1 workflow alongside the Phase 0 foundation. It does not complete the full SRS or promise Version 1.0 functionality.

Basic point and Bézier editing implements FR-024. Asymmetrical wings, rotations, propulsion, landing gear, interior design, liveries, visual exports, reference images, technology catalogs, and installable packs remain later milestones.

## Geometry and coordinates

Schema 4 distinguishes `conventional`, `bubble`, `open`, `flight-deck`, `flight-deck-roof` and `open-recess` cockpit styles. Conventional uses a faceted enclosed-cabin cross-section; bubble retains the rounded raised canopy; legacy `open` uses the independent rim, windscreen and shallow well; `flight-deck` uses compact framed side panes and a slanted windshield conforming to the attached fuselage without wrapping the roof; `flight-deck-roof` is the explicit roof-wrap alternative; and `open-recess` uses a body-colored coaming, short windscreen and dark surface recess. Surface styles are an exterior appearance only: they do not Boolean-cut or model a cockpit interior. Their outlines remain editable and drive the anchored pane or recess footprint. Length, width and fore/aft placement are meaningful surface controls. Switching styles preserves custom stations, placement, dimensions, identity, color and parentage; Reset outline restores the selected style's default profile. Style changes are undoable and respect locks. Schema 3 cockpits migrate to bubble without changing their geometry. New conventional components default to conventional, and template styles are assigned by class in catalog data. Jetliner templates use `flight-deck`; the sailplane and military trainer use `bubble`.

Schema 3 adds a cockpit component. It shares the body profile representation and ring mesh with fuselages, with smaller parameter bounds and an oval canopy default. Its color distinguishes it from the airframe. Every nonblank template adds one cockpit attached to its root fuselage. The Add menu attaches a new cockpit to the selected fuselage or the first fuselage when available. Blank projects permit an independent cockpit. This represents exterior canopy geometry only.

Each orthographic viewport owns pan and zoom state. Dragging empty space pans, and the hand tool permits dragging over parts. Wheel and per-view buttons zoom independently. Camera state survives layout changes and maximizing within the current project. Fit and project switches reset it. It is session-only state outside aircraft history and files.

All lengths are meters. The aircraft origin is the center of the initial fuselage. X runs from nose (negative) to tail (positive), Y toward the right wing, and Z upward. Components store translations relative to their parent. Root components use aircraft coordinates. Parent translations accumulate. The project stores no rotations or scaling transforms.

A deterministic geometry module generates polygon meshes from parameters. Defaults use six elliptical fuselage rings and trapezoidal surfaces. Optional control points define an open fuselage half-profile or a closed surface path in component coordinates. A wing path defines the right half and mirrors across its local centerline. Fuselage top and side profiles share longitudinal stations and use independent radii. Curves use cubic Bézier interpolation with eight subdivisions per curved segment for the mesh. Straight edges retain their original endpoints. The focused editor displays exact curves. Bounds and the four aircraft drawings use the sampled mesh. Self-intersections are possible in freeform surface outlines. These are conceptual shapes.

Every view projects the same mesh. Top maps (Y, X), bottom (-Y, X), front (Y, -Z), and left side (X, -Z) into SVG coordinates. Faces use painter ordering by average depth; intersecting surfaces can show simplified occlusion. Each viewport shares the same world-space framing extent and global zoom, then applies its own camera zoom and pan. Bounds and overall dimensions include hidden components; visibility affects rendering only.

## Point controls and snapping

Point editing is available directly over each orthographic viewport and in the existing focused dialog. The dialog offers Part only plus all four aircraft projections. Both routes reuse the same point tools, station/handle constraints, snapping and history. Aircraft context uses accumulated parent offsets; drags are inverted in projected local meters. Bottom reverses the lateral axis. Front edits body half-width/upper half-height without changing longitudinal stations; Side can edit the lower edge independently; a fin's front view changes height only. Wing front drags follow the existing coupled span/rise direction while preserving hidden X. Wing side drags edit X only, and fin top/bottom drags edit X only, since the current surface basis has no independent transverse points. These constraints are explained beside the editor. Overlapping projected stations remain accessible from the point picker. Camera transforms and framing remain fixed during a gesture. The optional lower-edge field is backward-compatible with schema 4 and needs no version bump.

The schema 2 outline remains the only source of point coordinates. Each anchor gets metric controls in local axes. X is the longitudinal station, Y the right-hand offset and Z the upward offset. Fuselage controls use half-width and upper half-height; an optional lower half-height keeps the lower side independently editable while old outlines remain symmetric. The side-view point editor switches between Upper edge and Lower edge, and the lower-height slider uses the same stored value and constraints. Nose and tail stations follow Length. Moving an anchor through a field, a slider or a drawing uses the same constraints and carries its explicit handles. The list follows path order, including after undo and import.

For custom outlines, overall width, height, span and tip rise use the sampled profile that drives the views. Changing one scales its basis parameter by the requested to measured ratio. For a wing or fin, take the two anchors nearest each end within its half of the span or height, including ties. This keeps a slanted cap measurable. Chord is their X range. Sweep is the X difference between the forward anchors. On a custom outline, chord edits scale this group from its leading edge and sweep translates the tip group. A pointed end with no chord has no chord slider. No duplicate measurements are stored. The default unedited shape retains the original parameter controls.

Straight-edge subdivisions between corner anchors remain part of the cap without replacing the corners. Adding an intermediate point on a straight tip therefore preserves its measured chord.

Snapping works in projected component-local meters with a screen-space capture distance. Targets include local axes, a metric grid, other anchor coordinates, right angles and projected anchors and edges of visible parts with accumulated parent translations. Anchors and handles share the drag rules. Exact numeric edits, sliders and keyboard nudges bypass snapping. Snapping preferences are workspace state and do not modify projects or history.

## Storage and recovery

Schema version 4 is independent of application version 0.1.0. Zod validates imported and stored data, component limits, unique identifiers, parent references, cycles, and depth. See DATA_MODEL.md for migration from versions 1, 2 and 3.

Dexie/IndexedDB stores complete project snapshots and the last opened project ID. Saves are serialized, and a save only clears the dirty flag for the exact snapshot written. Autosave runs every 30 seconds when modified. Switching or creating a project saves the current project first; a storage failure leaves the current work open. Closing with unsaved work invokes the browser's unload warning. Browser storage is origin-specific and can be cleared by the browser; JSON backups provide portability.

The local project library sorts saved projects by date, name or component count. Inline rename updates one stored snapshot; batch rename applies a numbered prefix in the displayed order. Single and batch deletion require an explicit warning. Deleting the active project removes it from storage, then opens the newest remaining project or creates a blank unsaved workspace when none remain.

Imports create independent project copies with new IDs and retain the component hierarchy. Unknown fields, invalid numbers, unsupported schemas, files larger than 10 MiB, and malformed data are rejected without replacing the current project. User text is rendered as text, never HTML. No data is uploaded.

## Content boundary

The built-in generic aircraft classes are catalog data in `src/catalog/templates.ts`. The geometry engine does not depend on template names or any fictional universe. Projects embed editable parameters, outlines and colors. No external catalog reference is required to reopen an aircraft. Installable content packs and their final manifest contract are deferred until that system is implemented. See `CONTENT_PACK_SPEC.md` for the boundary.

## Tooling

Retain the installed React/TypeScript/Vite stack. Zustand owns editor state, Dexie owns persistence, and Zod owns runtime validation. Vitest verifies geometry/data/history behavior; Playwright verifies the complete browser editing and persistence workflow. No dependency additions are needed for 0.1.
