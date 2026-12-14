# Workspace design

The 0.1 workspace uses graphite surfaces, muted blue controls, fine borders, and locally available Segoe UI/system fonts. No external fonts, imagery, or design services are required.

The header identifies the application, release, and current project. The toolbar groups history, file actions, view options, and help. A left assembly panel and right properties panel surround four orthographic SVG viewports. Derived dimensions and shared zoom sit beneath the canvas; local save state appears in the status bar.

Blue outlines mark the selected component in every view. Gold indicates unsaved work or locked components. Text and icons accompany status colors. Controls have accessible names and visible keyboard focus. Native numeric fields accompany sliders; edits commit on blur or Enter. The project library uses Radix Dialog for focus containment and Escape behavior, with selection, sorting, rename actions and explicit deletion warnings.

Panels can be collapsed. Above 900 px both sidebar widths can be adjusted. Below that breakpoint, properties move below the canvas. At phone widths, all panels stack. The drawing area has one row divider and separate column dividers. The browser remembers divider positions and the resize lock. Zoom, pan, maximization and sidebar visibility are session settings.

## Interaction decisions

The SRS specifies a desktop CAD workspace for aircraft concept designers. ENERGY 1 / RHYTHM 1 / MOTION 1 keeps the four drawings easy to compare during edits.

- Graphite keeps the drawings prominent. Muted blue identifies selection, insertion and focus. Gold and red distinguish unsaved work and rejected actions.
- The repeated viewport frames, centerlines and metric grids support comparisons across projections. Template previews use the actual model outlines against a drafting grid.
- Segoe UI and system fallbacks keep controls legible offline. Monospaced dimensions align digits as values change.
- Tight tree rows preserve space for long assemblies. Indentation and guide lines show parentage. Larger touch targets accommodate narrow screens.
- A dotted grip moves a branch. A solid bar resizes a boundary. Arrows move a selection through its siblings and the bent arrow returns it to the root.
- A line marks a gap and a frame marks a parent. Destination text names the action before committing it.
- Paired chevrons next to each placement field support single steps and sustained movement. Pointer capture keeps release predictable outside the button.
- A focused drawing keeps point editing optional. Circles mark anchors, gold squares control curvature and dashed lines show the tangent. The active anchor or selected group has horizontal and vertical drag arrows for axis-constrained movement. Shift-click adds or removes anchors from the group. Numbered selection helps when points are close. Framing stays fixed through each drag.
- A pen toggle on each viewport shows the selected component's points over the aircraft. The same point editor offers Part only and all four aircraft views, preserving the focused workflow. A point picker resolves overlapping stations in edge-on projections; Point tools opens the existing editing menu for insertion, removal and snapping settings.
- The active point and its slider row share a blue highlight. The coordinate list moves below the drawing on narrow screens. Turning on references shows green targets. A ring and text identify the current snap. The grid skips tightly spaced lines and labels the visible interval. Fuselage side editing offers Upper edge and Lower edge modes so the two vertical boundaries can be shaped independently; the lower-height slider stays synchronized with the selected edge.
- Equal template tiles make the airframes comparable. The blank tile uses the new-file icon because it has no geometry.
- Each drawing has a hand tool, zoom buttons and a reset control when its camera changes. Empty-space dragging leaves part clicks available for selection. Camera movement stays outside aircraft undo history and survives maximizing the view.
- Cockpits use a muted blue-gray surface to distinguish the canopy from the airframe. Their dimensions and profile controls reuse the body editor, so point editing, locks and hierarchy behave consistently.
- A labeled Cockpit style selector distinguishes conventional enclosed cabins, bubble/fighter canopies, non-roof-wrap and roof-wrap integrated flight decks, and open cockpit representations. It sits beside the profile editing controls. Surface styles use the attached fuselage: the default integrated flight deck shows compact framed side panes and a slanted windshield, while the optional roof-wrap style extends glazing onto the roof. The open-recess style uses a dark well bounded by a body-colored coaming and a short windscreen. Every style keeps the point editor available; surface points remain anchored to the fuselage. None implies interior modeling; legacy open geometry remains available for compatibility.
- Shadows mark transient layers over the editor. The library backdrop separates the modal from inactive controls. Movement tracks direct manipulation and the spinner signals pending storage work.

All displayed actions are implemented. Unsupported later features are omitted from the workspace rather than shown as nonfunctional controls.
