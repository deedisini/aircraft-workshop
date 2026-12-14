# Assembly, workspace and point editor review

Reviewed in Chromium on 2026-12-14 using the standalone antislop guide in During mode. This review covers the workspace, project library and their controls. It does not certify every browser or assistive technology.

## Hard gates

- R-02 PASS. A source search found no em dash in the interface or HTML metadata.
- R-03 PASS. Browser measurements at 320, 390, 600, 601, 768, 900, 901, 1150 and 1440 px showed no page overflow. At 390 px all visible editor buttons and fields and library buttons measured at least 44 by 44 px.
- R-17 PASS. Bounds drive the dimensions. Grid and zoom settings supply the view labels. Counts come from the project or local database.
- R-18 PASS. The editor contains no testimonials.
- R-23 PASS. The product name, existing controls and aircraft geometry supply the identity and previews. This work added no branding assets.
- R-24 PASS. Projects and New aircraft open the two library views. Toolbar actions target the active editor.
- R-25 PASS. The lowest measured contrast for active HTML text against its solid background was 5.47 to 1 on desktop and 6.07 to 1 in the sampled phone view. The check included the library and lock states and excluded disabled controls.
- R-26 PASS. The interaction record below covers toolbar, library, assembly, properties and drawing controls.
- R-27 PASS. A blank project and an empty library show instructions. Startup and storage work have progress feedback. Invalid imports, rejected moves, unavailable storage and unreadable layout settings have recovery messages.
- R-28 PASS. There is no FAQ.
- R-32 PASS. Keyboard checks covered picking up, moving, cancelling, dropping, resizing, panning, saving and closing the dialog. Grips, dividers, drawings and form controls have visible focus styles.
- R-33 PASS. Changes are in the TypeScript and CSS sources. No rewrite utility is part of the project.
- R-34 PASS. The single graphite theme follows SRS section 4.1. Blueprint changes the drawing only.
- R-35 PASS. The production build, lint, 54 unit tests and 31 Chromium tests passed. The additional browser walkthrough reported no console errors. Vite reported a bundle size advisory.
- R-36 PASS. The UI makes no performance, certification or customer claims.
- R-37 PASS. The design read before implementation used SRS section 4.1 and the existing workspace design.
- R-38 PASS. All template previews come from the geometry generator. Saved rows reflect real local projects.

## Purpose checks

- R-01 PASS. The subdued blue on graphite distinguishes the active destination from the drawing background.
- R-04 PASS. The grip indicates movement, eye and lock toggle state, and directional arrows change sibling order. The existing icon set keeps these small controls consistent.
- R-06 PASS. System UI type keeps labels readable offline. Fixed-width digits make changing measurements easier to compare.
- R-07 PASS. The drawing grid follows the metric zoom scale. The template grid locates the aircraft silhouette in its preview.
- R-08 PASS. Directional arrows move a selection or mark the nose. Template buttons use the aircraft name.
- R-09 PASS. Counts, component types and the current-project marker report actual state.
- R-10 PASS. Opening the library or the point editor blurs the inactive workspace.
- R-12 PASS. Shadows separate temporary drag, dialog and notification layers from the working surface.
- R-13 PASS. Outlines and bars mark focus and drop targets without glow.
- R-14 PASS. Equivalent template choices share a preview area. Saved projects use rows with dates and component counts.
- R-19 PASS. Live resizing and dragging follow input. The busy spinner respects reduced motion.
- R-22 PASS. Project geometry produces both the working drawings and the previews.

## Visual direction

- Dials PASS. ENERGY 1 / RHYTHM 1 / MOTION 1.
- Consistency PASS. Stable tool positions, matching drawing frames and immediate manipulation support precise editing.
- Focus PASS. The four drawings occupy the center. In the library the template or saved project is the main choice.
- Spacing PASS. Grips, insertion gaps and gutters separate movement, selection and resizing.
- Accent PASS. Muted blue links the selected part to its outline and drop target.
- Identity PASS. Orthographic projections, metric grid and nose directions identify the aircraft workspace.
- Design read PASS. The SRS gives the audience, desktop CAD layout, palette and editing priorities.

## Craftsmanship and consistency

- C-1 PASS. [Design decisions](DESIGN_SYSTEM.md) explain the visual choices.
- C-2 PASS. The tested controls changed state or reported a specific limitation.
- C-3 PASS. The assembly panel uses its space for the tree, move feedback and editing controls.
- C-4 PASS. Tests exercised empty, error, saved and edited states plus narrow screens and keyboard actions.
- C-5 PASS. The recorded results come from the local build, browser and test runs.
- R-05 PASS. A component hierarchy, orthographic drawing area and contextual inspector follow the SRS.
- R-11 PASS. Straight dividers, small control corners and larger dialog corners distinguish their functions.
- R-15 PASS. New aircraft, Save, Export JSON and Reset layout name their actions.
- R-16 PASS. Move feedback describes the target and the operation in plain language.
- R-20 PASS. The drawings and assembly tree identify the editor independently of its name.
- R-21 PASS. The SRS specifies a dark CAD interface for concept design.
- R-29 PASS. Graphite, neutral labels and blue interaction cues dominate. Gold squares mark curve handles. Gold, green and red also convey status.
- R-30 PASS. The layout follows the project's own four-view editing requirements.
- R-31 PASS. The design system records the purpose of the layout, palette, type, spacing, previews and controls.

## Interaction record

The repeatable checks are in [organization.spec.ts](../tests/organization.spec.ts) and [workshop.spec.ts](../tests/workshop.spec.ts). Additional Chromium walkthroughs covered the remaining control types.

### Coordinate and snapping checks

- PASS. Added and removed a station, restored it with Undo and reopened the saved outline. The editor showed two fields per station and Properties showed three. A continuous slider drag reverted in one undo.
- PASS. Moving an anchor changed the measured height. Changing Height moved the anchor proportionally. The same checks covered span and tip chord.
- PASS. Changed grid spacing, dragged onto the grid, held Alt for a free drag and toggled Snap with S and the button. The selected options survived closing and reopening the drawing.
- PASS. Toggled Local axes, Align points and Right angles. Geometry tests matched zero, aligned coordinates and formed a perpendicular against a sloped segment.
- PASS. Toggled Part anchors and Part edges. Projected targets appeared. Dragging near another part's anchor displayed the target cue. Geometry tests checked edge projection and hidden parents.
- PASS. The editor and expanded coordinate list had no horizontal overflow across nine widths from 320 to 1440 px. At 390 px the drawing controls, sliders and fields measured at least 44 px in each direction.

### Workspace controls

The rebuilt catalog contains fourteen generic aircraft classes and the blank project. Overlapping swept-wing and combat-jet placeholders were removed; new silhouettes include amphibious utility, canard research, blended-wing research, military trainer and military liaison classes. Every airframe template includes an editable cockpit; blank stays empty. The catalog remains editable geometry rather than embedded reference imagery. The additions compile and pass lint; browser-level review of the newly added previews remains to be performed. Research decisions and sources are recorded in [TEMPLATE_REFERENCES.md](TEMPLATE_REFERENCES.md).

The camera and cockpit follow-up passed these checks:

- Each of the four views responded to arrow-key pan, keyboard zoom, both zoom buttons, Center and hand-tool toggling. Empty-space drag, wheel zoom, hand-tool drag over a part and Home reset passed the Chromium acceptance test. Panning did not select a part or create an aircraft undo entry.
- Camera transforms survived maximize/restore, sidebar hide/show and entering/leaving the point editor. Changing Top left Front unchanged. Fit reset the camera.
- The new camera controls had no page overflow across nine widths from 320 to 1440 px. At 320, 390 and 600 px every camera button measured at least 44 by 44 px. Desktop and phone screenshots were inspected.
- Cockpit dimensions and points were edited, saved and reloaded. Lock, duplicate, delete and undo behaved as expected. The Add menu created another editable cockpit attached to the fuselage. Unit checks verified one cockpit and finite deterministic geometry for every nonblank template; versions 1 and 2 migrated without extra components.
- Fuselage side editing switched between Upper edge and Lower edge. Moving a lower station changed the lower-height slider and measured body height while leaving the upper Z slider unchanged; the asymmetric profile survived validation and reload.

The cockpit-style follow-up passed these checks:

- Cockpit style changed the visible geometry between the conventional cabin, bubble canopy and open rim/windscreen. Undo and redo restored the previous style and polygons. Keyboard arrow keys changed the native selector. Lock disabled it.
- Custom points and their measured height survived style changes. The open style survived save/reload and duplication. Reset outline removed the custom points and restored the selected style's profile. The six supported styles retained matching point, dimension and mesh bounds where their representation is editable; surface styles preserved the host bounds and kept custom outlines anchored and active.
- Catalog checks verified conventional cabins on the general civilian/utility templates, integrated flight decks on both airliner templates, and bubble canopies on the sailplane and twin-tail jet. The surface patch tests confirmed compact framed panes, preserved host bounds and finite deterministic geometry; the recessed open cockpit retained its dark exterior well and body-colored coaming. Old schema 3 default and edited canopies migrated with exact geometry. Invalid style values and unsupported schemas were rejected.
- The selector stayed inside the page across nine widths from 320 to 1440 px. Its height was 44 px through 900 px. Desktop and phone screenshots showed readable labels and descriptions; the browser walkthrough reported no page errors. Close-up local browser screenshots of the airliner top view showed compact framed panes without roof wrap, while the roof-wrap variant extended glazing onto the roof; the open-recess top view showed the distinct dark opening and short windscreen. Front, left-side and bottom views remained finite and attached to the fuselage. Surface details are shallow conceptual exterior geometry and do not cut into or model an interior; the UI explains that limitation.

The project-library follow-up passed these checks:

- Saved projects sorted deterministically by name, date and component amount. One project renamed inline; two selected projects received a numbered batch prefix.
- Single and batch deletion opened an explicit warning before changing storage. Cancelling preserved all rows. Confirming a batch removed exactly the selected rows; deleting the active project opened the blank unsaved fallback when no saved rows remained.
- Assembly deletion also opened a warning while preserving the existing undo path.

| Control                             | Observed result                                                                                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Projects and New aircraft           | Opened the local list and template grid. The tabs switched views. Close and Escape dismissed the dialog.                                                           |
| Template tiles                      | Distinct light, utility, transport, research and support-aircraft classes opened editable dimensions. Blank opened an empty assembly.                              |
| Local project rows                  | Switching and reopening retained edits, including changes to the current project.                                                                                  |
| Save, Ctrl+S and autosave           | Restored the saved edits on reopening. Simulated quota failure left the document open and export available.                                                        |
| Duplicate project                   | Opened a separately named copy.                                                                                                                                    |
| Import and Export JSON              | Opened the chooser, downloaded a backup, restored independent IDs and rejected an unsupported schema.                                                              |
| Undo and Redo                       | Restored and reapplied edits. One undo reversed a slider gesture or branch move.                                                                                   |
| Help and Close help                 | Revealed and dismissed the shortcut guide.                                                                                                                         |
| Show and hide panels                | Removed and restored each sidebar and its divider.                                                                                                                 |
| Assembly grips and root             | Reordered, attached and detached a branch. The destination cue appeared before release. A cycle was rejected.                                                      |
| Space, Up, Down and Escape          | Keyboard selection of destinations, commit and cancellation left history consistent.                                                                               |
| Move up, down and to root           | Changed sibling order or detached the selected branch.                                                                                                             |
| Selection, eye and lock             | Synchronized the inspector and drawings, hid and restored descendants, and disabled protected edits.                                                               |
| Component type and Add              | Added a fuselage, cockpit, paired wing and vertical fin.                                                                                                           |
| Duplicate and Delete                | Copied and removed a branch with children. Undo restored the removed branch.                                                                                       |
| Project and component names         | Committed renamed entries and saved the project.                                                                                                                   |
| Attach to, offsets and reset        | Changed parent, applied a local X offset and reset it to zero.                                                                                                     |
| Placement arrows                    | Clicked each axis up and down by 0.1 m. A pointer hold on Z and Enter on Y repeated. Release outside stopped movement. Undo reverted the hold. Z stopped at 200 m. |
| Edit points, Done and Escape        | Opened a focused drawing from Properties. Done and Escape returned to the aircraft.                                                                                |
| Point circles and handle squares    | Dragged a wing tip and incoming handle. Used arrows on a fin handle. At 390 px both a tip and its nearby handle could be dragged independently.                    |
| Height and width                    | Nudged a fuselage station in both views. Switching back preserved the first edit.                                                                                  |
| Point picker, Add and Remove        | Inserted and removed a seventh station. Selecting the first station disabled removal.                                                                              |
| Reset handles and Reset outline     | Cleared a bend while retaining the moved anchor. Resetting the outline restored the original drawing.                                                              |
| Point history, Save and reopen      | Reversed and reapplied two drags separately, saved, reloaded and compared the wing polygon coordinates.                                                            |
| Dimension fields, sliders and reset | Changed length and span, blocked an invalid length and restored the default length.                                                                                |
| Surface color                       | Changing the color updated its displayed hex value.                                                                                                                |
| Grid and Blueprint                  | Toggled grid visibility and drawing style.                                                                                                                         |
| Zoom in, Zoom out and Fit           | Changed shared magnification and restored the default.                                                                                                             |
| All four corner controls            | Maximized each drawing and restored the four-view arrangement.                                                                                                     |
| Drawing click, pan, Center and Home | Selected the wing, panned by mouse and keyboard, and restored the centered drawing.                                                                                |
| Both sidebar dividers               | Changed each width and restored saved proportions on reload.                                                                                                       |
| Row and two column dividers         | Changed row heights and gave the two rows opposite width splits.                                                                                                   |
| Lock, Unlock and Reset layout       | Blocked resizing, enabled it again and restored initial sizes without adding an aircraft edit.                                                                     |
| Notices                             | Dismissed project notifications and the invalid-layout warning. Reset repaired stored layout settings.                                                             |
| Phone layout                        | At 390 px the properties field stayed reachable, a branch attached to a new parent, and a divider responded to the keyboard.                                       |
