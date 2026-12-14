# Aircraft Workshop

**0.1.0 · In development**

A local-first aircraft concept designer for visualization and worldbuilding. Create a generic aircraft, adjust its geometry, and see the same model in four orthographic views.

## Run locally

Use a supported Node.js LTS release satisfying the engine range in `package.json`, with npm. The existing Node 26 installation is compatible with this project's tooling.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite (normally `http://127.0.0.1:5173`). Use the same host and port when reopening your projects: browser storage belongs to that origin.

For a production build:

```sh
npm run build
npm run preview
```

The application needs no internet connection while served locally. The initial dependency/browser downloads require internet. It is not an installable offline PWA yet.

## Using 0.1

1. Choose **New aircraft** for fourteen generic airframes or an empty assembly. The catalog covers light sport and utility airplanes, regional and long-haul airliners, a delta transport, sailplane, amphibian, canard and blended-wing research concepts, and military transport, trainer and liaison roles. Each has an editable silhouette and cockpit; the blank project remains empty.
2. Select a component in the assembly or directly in a viewport. Adjust dimensions using sliders or numeric inputs. Numeric and text changes commit on Enter or when leaving the field.
3. Add fuselages, cockpits, wing pairs, or fins. A cockpit added to an aircraft attaches to the selected fuselage or the first fuselage. Use **Attach to** to change its parent, then adjust its local X/Y/Z placement. Hiding a parent hides its children. Moving a parent moves the assembly. Duplicate/delete acts on the selected subtree.
4. Use **Save** to store the project on this device. Modified projects autosave every 30 seconds. **Projects** opens saved designs, and the last saved project returns on startup.
5. Use **Export JSON** for a portable backup. **Import** validates the file and creates an independent project without overwriting its source. Current work is saved before project switches.

In **Projects**, sort saved work by name, date, or component amount. Rename one project inline, or select several and apply a numbered name prefix. Select one or more projects for deletion; every deletion shows a warning, and deleting the active project switches to another saved project or a blank unsaved project.

**Adjust placement** with the down and up buttons next to each offset. Press once for 0.1 m or hold to repeat. Space and Enter work on focused buttons. One undo reverses a whole hold.

**Edit points** in Properties opens a focused drawing. Drag circles to move anchors and gold squares to bend adjacent segments. Use arrow keys for 0.01 m increments or Shift with arrows for 0.1 m. Select an anchor by number to find closely spaced points. **Add point** splits the following edge at its midpoint. **Remove point** deletes the selected anchor and its controls. **Reset handles** clears the selected point's curves. **Reset outline** drops all point edits and restores the underlying parametric shape.

Each viewport also has an **Edit points** pen toggle for editing the selected, visible, unlocked part directly over the aircraft. Its camera, snapping and undo remain available. The active point has horizontal and vertical axis arrows that constrain its movement; Shift-click to select additional points and move the group with the same arrows. Snapping applies to these moves and Alt bypasses it. Use the point picker for overlapping stations and **Point tools** for insertion, removal and snap options. The menu's **Editing view** selector offers **Part only**, **Top**, **Front**, **Left side** and **Bottom** aircraft views. Properties still opens Part only by default. Front body controls edit half-width and upper half-height; the side view offers **Upper edge** and **Lower edge** so fuselage stations can be raised or lowered independently, with a matching lower-height slider. The same axis arrows edit points for every cockpit style, including surface details anchored to a fuselage. Bottom mirrors the lateral drag direction. Edge-on surfaces keep their existing constraints: wing Side edits fore/aft, fin Front edits height, and fin Top/Bottom edits fore/aft. Thickness and Tip rise remain dimension controls. The menu explains these limits. All views edit the same stored points and sliders.

**Point coordinates** in Properties lists the local meter values for every anchor. Each has matching sliders in the drawing for the two axes in view. A fuselage point at Z 1.5 m sits 1.5 m above the centerline. If it is the tallest point, the overall Height reads 3 m. Changing Height scales the profile. Wing span includes both halves. Chord and sweep use the forward and aft corners of the root and tip. A pointed end without a measurable chord has no chord slider.

**Snap** or **S** toggles snapping for drags. Hold **Alt** for free movement. Number fields, sliders and arrow keys stay precise regardless of snap settings. Individual switches retain their choices until the page reloads.

| Switch       | Effect                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------- |
| Metric grid  | Use the selected spacing from 0.05 to 1 m. Dense grids label the larger distance between visible lines. |
| Local axes   | Snap to zero on either local drawing axis.                                                              |
| Align points | Match another anchor's horizontal or vertical coordinate.                                               |
| Right angles | Form a square corner relative to the neighboring segment.                                               |
| Part anchors | Target a green point on a visible part.                                                                 |
| Part edges   | Target a dashed projected edge of a visible part.                                                       |

Part anchors take priority over edges, followed by right angles, axes, point alignment and the grid. These are alignment aids in a 2D view. They do not attach parts or change the assembly tree.

Wing and horizontal tail edits mirror across the centerline. For fuselages, edit height from the side and width from above. The two views share the same stations. Nose and tail stations stay at the ends. Edits apply immediately and use project undo and redo. **Done** or Escape returns to the drawings.

**Organize the assembly** by dragging the grip next to a name. A line marks an insertion point before or after a branch. A highlighted row makes that component the new parent. Drop on **Aircraft root** to detach. Moves keep the branch in place by recalculating its local offsets. The **Attach to** field instead keeps the offsets and moves the branch with its new parent. Unlock a branch and its descendants before dragging. Undo reverses the entire move.

For keyboard moves, focus the grip, press Space, use Up or Down to choose the indicated destination, then press Space to drop or Escape to cancel. The three buttons below the tree also move a selection up, down, or to the root.

**Resize the workspace** by dragging a divider or focusing it and using the arrow keys. The horizontal divider sets row height. Each row has its own width split. Above 900 px you can also resize both sidebars. At smaller widths the properties panel moves below the views. **Lock layout** freezes the dividers. **Reset layout** unlocks them and restores default proportions. The browser remembers sizes and the lock separately from aircraft files.

Grid and Blueprint toggle the drawing appearance. Drag empty drawing space to move an individual camera. Enable its hand tool to drag over aircraft parts too. Alt-drag and middle-drag also pan. Scroll over a drawing or use its magnifiers to zoom only that view. Arrow keys pan, plus/minus zoom and Home resets the focused camera. The main zoom controls affect all views. Fit resets all cameras. Camera positions survive maximizing and resizing for the current project, and reset on project switches or page reload.

Every aircraft template includes an editable cockpit. Select it and use **Cockpit style** in Properties to choose **Conventional enclosed cabin**, **Bubble canopy / fighter**, **Integrated flight deck**, **Integrated flight deck / roof wrap**, or **Open cockpit / biplane**. New civilian and utility templates use the conventional cabin; airliner templates use the non-roof-wrap integrated flight deck; the twin-tail jet and sailplane use the bubble canopy. The default integrated flight deck shows compact framed side panes and a slanted windshield that follow the attached fuselage without wrapping the roof. The roof-wrap option is explicit when glazing should continue across the fuselage roof. The open cockpit / biplane option has a body-colored coaming, short windscreen and shallow dark recess; it is an exterior appearance and does not cut into the parent fuselage or model an interior. Legacy open geometry remains readable for older projects. Every cockpit style supports on-the-fly point editing; surface-style points stay anchored to the attached fuselage and drive their pane or recess footprint. Surface styles expose length, width and fore/aft placement; the other styles also expose height, color and placement. Switching styles preserves custom points; **Reset outline** in the point editor restores the chosen style's default profile. The blank project stays empty. Existing saved designs keep their shapes and can receive a cockpit through **Add a component**.

**Keyboard:** Ctrl/Cmd+S saves, Ctrl/Cmd+Z undoes, Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y redoes. Text inputs retain their native undo behavior. Sliders support arrow keys. In a fuselage side view, switch between Upper edge and Lower edge before dragging stations vertically. Escape restores a maximized view or closes the project library.

All distances use meters. Positive X points aft, positive Y toward the right wing, and positive Z up. Geometry is conceptual and does not calculate flight performance. Dimensions include hidden components. Locks protect direct component edits; an assembly with locked descendants cannot be deleted or duplicated.

## Data and recovery

Projects are saved in IndexedDB under the `aircraft-workshop` database. Browser profiles and origins have separate storage. Clearing site data removes local projects, so keep JSON backups of important work. Unsaved changes trigger the browser's close/reload warning when supported; manual saving is the safest way to close a session.

Schema 4 distinguishes cockpit styles. Version 1, 2 and 3 projects open with their original geometry; version 3 cockpits retain their bubble shape. Saving or exporting writes version 4, so keep an original backup for older builds. Imports accept up to 10 MiB and reject unsupported schema versions without changing the open design. Stored projects embed their geometry and require no external content packs. No project data is uploaded.

Undo/redo retains up to 100 operations for the current session and resets on project switches. This release assumes one editing tab per project; it does not merge simultaneous edits across tabs. Projects can be created, renamed, copied, reopened, sorted, and deleted from the library. Deletion is permanent for local storage, so export a JSON backup first when recovery may be needed.

## Validation

```sh
npx playwright install chromium
npm run check
```

`check` runs the production build/type check, lint, formatting check, Vitest tests, and Chromium acceptance tests. Playwright starts an isolated server at port 4173; the Vite `--bypass-lock` flag allows it to coexist with an active development server. Port 4173 must be available.

Individual commands: `npm test`, `npm run test:e2e`, `npm run lint`, `npm run format:check`. Use `npm run format` for formatting; it excludes the original SRS. Browser failures retain traces/screenshots in ignored test-output directories.

Direct dependency versions and the npm lockfile are pinned. TypeScript 6.0.3 satisfies the installed TypeScript ESLint package's supported range. The installed UI/storage/test libraries come from the SRS; advanced libraries are available for future milestones without implying their features are implemented.

## Scope and documentation

0.1 includes the basic create–edit–save–reopen workflow. Visual exports, reference images, asymmetric wings, rotations, propulsion/gear, interiors, technology catalogs, and installable content packs remain future work. The mesh approximates curves with straight edges. Outlines can cross themselves and intersecting surfaces can have simplified occlusion. Resource budgets in the SRS remain provisional.

- [SRS](aw-srs.md) and [development rules](AGENTS.md)
- [Architecture](docs/ARCHITECTURE.md), [decisions](docs/DECISIONS.md), and [data model](docs/DATA_MODEL.md)
- [Design system](docs/DESIGN_SYSTEM.md) and [content-pack boundary](docs/CONTENT_PACK_SPEC.md)
- [Roadmap](docs/ROADMAP.md) and [changelog](CHANGELOG.md)

Private assets belong outside the repository or in ignored `private/` / `private-content-packs/` directories. Public distribution and licensing remain undecided.
