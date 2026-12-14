# Changelog

## Unreleased

- Rebuilt the starter catalog around fourteen distinct aircraft classes, including amphibious utility, canard and blended-wing research layouts, and military airlift, trainer and liaison roles. Removed overlapping swept-wing and combat-jet placeholders; the blank project remains.

- Refined airliner cockpit geometry with a slanted, compact flight-deck windshield and side panes that leave the roof clear by default. Added an explicit roof-wrap variant and enabled anchored point editing for every cockpit style.

- Added independent fuselage upper/lower edge editing in the side view. Existing outlines remain symmetric until a lower edge is changed; the lower-height controls and generated rings stay synchronized.

- Added horizontal and vertical drag arrows to active outline points. The arrows constrain point movement and work across fuselage, wing, fin and all cockpit styles, including surface cockpits attached to the fuselage.

- Added Shift-click point grouping. Axis arrows now move the selected outline anchors together across each component's existing geometry rules.

- Added point editing directly to every aircraft viewport and all four aircraft projections to the point-editor menu, while retaining Part only focus. Shared controls include snapping, handles, sliders and undo.

- Distinguished conventional enclosed cabins, bubble/fighter canopies, integrated flight decks and open cockpit/biplane representations with an editable style selector. New templates choose an appropriate style; schema 4 preserves existing saved cockpit geometry.

- Added independent camera pan and zoom for each viewport, visible hand tools, wheel zoom and camera retention through maximizing.
- Added editable cockpit canopies to all aircraft templates and the component menu. Older projects load unchanged through the documented schema 4 migration.

- Corrected cockpit representation against the anatomy reference: airliner templates now use compact framed flight-deck panes conforming to the fuselage, and the open cockpit/biplane option uses a clearly described recessed exterior appearance. Surface details preserve the host silhouette and follow fuselage edits.

- Expanded the local project library with sorting by name/date/component amount, inline and numbered batch rename, selection-based batch deletion, and confirmation warnings for project and assembly deletion. Removing the active saved project opens another saved project or a blank unsaved workspace.

- Earlier catalog additions included a sailplane, wide-body airliner and military airlifter; this release reorganizes and expands those generic entries.
- Removed real-aircraft inspiration labels from the template library.

- Added four editable generic airframes with authoring sources documented in TEMPLATE_REFERENCES.md.

- Point coordinates and dimension controls follow edits in either direction. Inserting or deleting an anchor updates its sliders in Properties and the point editor.
- Added six independent snapping options for point and handle drags. Press S to toggle snapping or hold Alt to bypass it.

- Hold the placement arrows to adjust X, Y or Z repeatedly. Each hold has a single undo step.
- Edit points and Bézier handles for fuselages, mirrored wings, horizontal tails and fins. Split segments, remove points or restore the parametric outline.
- Open version 1 projects and write schema 2 with optional outlines. Earlier builds require a version 1 backup.

- Drag a branch to reorder it, attach it to another component, or move it to the aircraft root. Its world position stays fixed and a single undo restores the hierarchy.
- Resize both desktop sidebars, the viewport rows and each row's columns. Sizes and the resize lock persist locally. Reset layout restores default sizes.
- Added keyboard support for moving branches, resizing panes and panning drawings.

## 0.1.0 — 2026-12-13

First usable development release of Aircraft Workshop.

- Added three generic aircraft templates, blank projects, and a shared parametric aircraft model.
- Added four orthographic views, component selection, grid/blueprint modes, pan, zoom, and maximization.
- Added fuselage, paired-wing, and vertical-fin controls with validated numeric inputs and sliders.
- Added parent-child assemblies, visibility, editing locks, component duplication/deletion, and colors.
- Added bounded undo/redo, local saving/loading, startup restoration, and 30-second autosave.
- Added project duplication and validated portable `.aircraft.json` imports/exports.
- Documented schema 1, architecture, geometry conventions, content boundaries, and release scope.
- Added automated tests for deterministic geometry, integrity, edit history, persistence, imports, and recovery behavior.

This is an in-development conceptual editor. Advanced geometry, visual exports, propulsion/gear details, reference assets, technology catalogs, and content-pack installation are planned for later releases.
