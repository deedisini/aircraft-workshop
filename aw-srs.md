# SOFTWARE REQUIREMENTS SPECIFICATION
## Aircraft Workshop

| Document information | Details |
|---|---|
| Project name | Aircraft Workshop (working title) |
| Document version | 1.3 |
| Initial application version | 0.1.0 |
| Development status | In development — 0.1 local editor |
| Application type | Parametric aircraft concept designer |
| Primary platform | Desktop web application |
| Development model | Personal, independent project |
| Intended distribution | Private use; public release undecided |

---

# 1. Introduction

## 1.1 Purpose

Aircraft Workshop is a parametric aircraft design and worldbuilding application intended to provide an accessible, extensive, and visually coherent environment for creating civilian, military, experimental, and fictional aerospace vehicles.

The application allows users to construct aircraft through configurable templates, modular components, graphical editing tools, numerical parameters, and extensive sliders.

Its primary purposes are conceptual design, visual presentation, and fictional aerospace development. Professional engineering analysis and flight simulation remain outside its initial scope.

## 1.2 Project inspirations

The application draws conceptual and functional inspiration from:

- **Automation:** vehicle customization, manufacturer identity, and product families.
- **SimplePlanes:** modular aircraft construction.
- **Flyout:** aircraft geometry and extensive customization.
- **OpenVSP:** parametric geometry and orthographic visualization.
- **Kerbal Space Program:** modular aerospace construction.
- **The Sims 4:** accessible customization, sliders, and expandable content libraries.
- **Cities: Skylines II:** asset organization, filtering, and extensibility.
- **Ace Combat and Project Wingman:** fictional aerospace technologies and aircraft design identities.

## 1.3 Design philosophy

The application shall prioritize:

1. Creative freedom.
2. Ease of use.
3. Visual fidelity.
4. Geometric consistency.
5. Customizability and extensibility.
6. Conceptual plausibility.
7. Computational efficiency.

Complex functionality shall be progressively disclosed to avoid overwhelming users. Ordinary design operations shall require minimal mathematical or engineering knowledge.

The application shall remain independent of any particular fictional universe, franchise, manufacturer, or proprietary technology library.

## 1.4 Intended users

- Worldbuilders and fiction writers.
- Aircraft enthusiasts.
- Concept artists and illustrators.
- Fictional vehicle designers.
- Aerospace hobbyists.
- Users seeking accessible aircraft visualization tools.

---

# 2. Overall Description

## 2.1 Product perspective

Aircraft Workshop shall operate as a standalone, local-first application using browser-based technologies. Its core functionality shall remain available offline after installation or local deployment.

The application shall maintain a shared parametric aircraft model from which all visual representations, component configurations, measurements, and project information are derived.

Universe-specific content shall be handled through optional, independently managed content packs.

## 2.2 Major application modules

| Module | Responsibility |
|---|---|
| Project Manager | Creation, storage, duplication, and organization of aircraft |
| Geometry Engine | Generation and modification of conceptual aircraft geometry |
| Viewport Renderer | Orthographic and supplementary visualization |
| Component Editor | Individual aircraft component customization |
| Template Library | Reusable aircraft and component configurations |
| Technology Library | Real-world and fictional technology entries |
| Interior Designer | Passenger, cargo, and specialized interior arrangements |
| Appearance Editor | Liveries, colors, materials, and markings |
| Aircraft Registry | Specifications, manufacturers, variants, and lore |
| Content Pack Manager | Installation, validation, and management of optional content |
| Export Manager | Aircraft configurations and visual documentation |
| Settings Manager | Application preferences and workspace configuration |

## 2.3 Design modes

| Mode | Description |
|---|---|
| Basic | Template selection and essential customization |
| Advanced | Individual components and extensive parameters |
| Expert | Custom outlines, control points, and detailed geometry |
| Sandbox | Unrestricted conceptual experimentation |
| Worldbuilder | Specifications, technologies, manufacturers, and lore |
| Presentation | Reference sheets and polished visual exports |

All modes shall operate on the same aircraft project and preserve existing modifications when switching between modes.

---

# 3. Functional Requirements

## 3.1 Aircraft creation and classification

| ID | Requirement |
|---|---|
| FR-001 | Users shall be able to create aircraft from blank projects or existing templates. |
| FR-002 | Aircraft shall support multiple classifications simultaneously. |
| FR-003 | Users shall be able to modify an aircraft's classification without losing its design. |
| FR-004 | Users shall be able to duplicate aircraft and create independent derivatives. |
| FR-005 | Aircraft templates shall remain customizable after selection. |

Supported classifications shall include:

- Civilian passenger aircraft.
- General aviation and business aircraft.
- Cargo and heavy-lift aircraft.
- Fictional military aircraft.
- Helicopters and rotorcraft.
- VTOL, STOL, and conventional aircraft concepts.
- Maritime and amphibious aircraft.
- Uncrewed aircraft concepts.
- Research and emergency-service aircraft.
- Experimental aircraft.
- Spaceplanes, SSTOs, TSTOs, and suborbital vehicles.
- Unconventional and user-defined aircraft.

## 3.2 Viewport and visualization

| ID | Requirement |
|---|---|
| FR-006 | The application shall provide top, bottom, front, and side orthographic views. |
| FR-007 | All views shall derive their appearance from a shared aircraft model. |
| FR-008 | Aircraft modifications shall update every relevant viewport immediately. |
| FR-009 | Users shall be able to zoom, pan, and maximize individual viewports. |
| FR-010 | Viewports shall support synchronized and independent scaling. |
| FR-011 | Users shall be able to toggle grids, rulers, centerlines, and annotations. |
| FR-012 | Selected components shall be highlighted consistently across views. |
| FR-013 | Users shall be able to isolate, hide, or reveal individual components. |
| FR-014 | The application shall support silhouette, blueprint, and colored visualization modes. |
| FR-015 | The application should support reference-image overlays and aircraft comparisons. |
| FR-016 | Later versions should support rear, cross-sectional, exploded, X-ray, and perspective views. |

## 3.3 Aircraft geometry

| ID | Requirement |
|---|---|
| FR-017 | Aircraft geometry shall be generated deterministically from stored parameters. |
| FR-018 | Users shall be able to customize individual fuselage sections. |
| FR-019 | Users shall be able to select and customize wing templates. |
| FR-020 | Users shall be able to select and customize tail and secondary surface templates. |
| FR-021 | Components shall support independent visual transformations. |
| FR-022 | Symmetrical editing shall be enabled by default and may be disabled. |
| FR-023 | Aircraft may contain multiple fuselages, wings, tails, and propulsion housings. |
| FR-024 | Users should be able to modify component outlines using control points and Bézier handles. |
| FR-025 | Users should be able to save modified components as reusable templates. |
| FR-026 | Later versions should support template morphing, proportional editing, and geometric shape combination. |

### Fuselage customization

The fuselage editor shall support conceptual adjustment of:

- Overall size and proportions.
- Section length, width, and height.
- Nose and rear-body profiles.
- Cross-sectional shape.
- Surface curvature and angularity.
- Cockpit and canopy appearance.
- Raised, flattened, enlarged, or blended body profiles.
- Multiple fuselages and tail booms.

### Wing and tail templates

Available visual templates shall include straight, swept, forward-swept, delta, double-delta, cranked, elliptical, blended-wing, flying-wing, tandem-wing, and other unconventional configurations.

Tail templates shall include conventional, T-tail, V-tail, twin-tail, cruciform, inverted-V, and tailless arrangements.

All geometric parameters are intended for conceptual visualization and illustration.

## 3.4 Component management

| ID | Requirement |
|---|---|
| FR-027 | Aircraft components shall be organized in a hierarchical assembly structure. |
| FR-028 | Users shall be able to select, rename, duplicate, delete, group, and reorder components. |
| FR-029 | Components shall support visibility and editing locks. |
| FR-030 | Users shall be able to replace components without resetting unrelated aircraft properties. |
| FR-031 | Components shall support parent-child relationships. |
| FR-032 | Users shall be able to save component configurations for reuse. |
| FR-033 | Common component details shall be generated through configurable defaults to reduce manual assembly. |

Supported component categories shall include:

- Fuselages and structural body sections.
- Wings and secondary surfaces.
- Cockpits, canopies, and passenger windows.
- Engines, nacelles, and visual propulsion components.
- Landing gear, skids, and floats.
- Doors, ramps, and access panels.
- Antennas, lights, vents, and fairings.
- Civilian and scientific equipment.
- Representational fictional military equipment.
- Decals and decorative components.

## 3.5 Technology library

| ID | Requirement |
|---|---|
| FR-034 | Users shall be able to associate technologies with aircraft and individual components. |
| FR-035 | Technologies shall be organized into searchable and filterable content packs. |
| FR-036 | Each technology shall identify its originating universe and category where applicable. |
| FR-037 | Users shall be able to create custom technology entries. |
| FR-038 | Technologies shall support descriptive information, visual assets, and fictional attributes. |
| FR-039 | Users shall be able to enable or disable individual content packs. |
| FR-040 | Canonical and crossover technologies shall remain distinguishable. |
| FR-041 | Technology revisions shall support updated and legacy entries. |
| FR-042 | Fictional military technologies shall remain representational and shall not implement functional weapon engineering or combat simulation. |

### Technology categories

- Materials and composites.
- Propulsion and energy systems.
- Energy storage.
- Avionics and onboard computing.
- Cockpits and human-machine interfaces.
- Environmental and life-support systems.
- Safety and emergency systems.
- Maintenance and diagnostic systems.
- Scientific and civilian mission equipment.
- Experimental and speculative technologies.
- Representational fictional equipment.
- User-defined technology categories.

### Content-pack ecosystem

| Content pack | Distribution | Coverage |
|---|---|---|
| Core Aviation | Built-in | Generic aircraft components and real-world aviation technology |
| Experimental Aviation | Optional | Speculative aerospace concepts |
| Ace Combat | Optional | Selected fictional aircraft inspirations, technologies, and equipment |
| Project Wingman | Optional | Selected fictional aircraft inspirations and Cordium-related lore |
| Custom Content | User-created | Independently defined universes, technologies, components, and manufacturers |

Franchise-specific entries are illustrative examples of the content-pack system. Their inclusion is optional and subject to relevant asset permissions.

The application shall remain fully functional using only its core content library.

### Technology availability modes

- **Realistic:** real-world entries.
- **Canon:** entries belonging to the selected fictional universe.
- **Crossover:** entries from multiple enabled universes.
- **Sandbox:** unrestricted catalog selection.

### Technology maturity

Entries may be classified as theoretical, experimental, prototype, production-ready, commercially available, restricted, obsolete, or speculative.

## 3.6 Template library

| ID | Requirement |
|---|---|
| FR-043 | The application shall provide generic aircraft and component templates. |
| FR-044 | Templates may be visually inspired by real and fictional aircraft. |
| FR-045 | Users shall be able to combine components from different template families. |
| FR-046 | Templates shall support previews, classifications, search, and filtering. |
| FR-047 | Users shall be able to favorite and reuse frequently selected templates. |

The library should cover narrow-body and wide-body airliners, regional aircraft, heavy transports, supersonic passenger aircraft, cargo VTOLs, tiltrotors, rotorcraft, spaceplanes, unconventional airframes, and fictional superplane silhouettes.

Reference-inspired templates shall remain distinct from exact engineering reproductions.

## 3.7 Landing gear and interior design

| ID | Requirement |
|---|---|
| FR-048 | Users shall be able to select and customize conceptual landing gear configurations. |
| FR-049 | Landing gear shall support deployed and retracted visual states. |
| FR-050 | Users should be able to define passenger and cargo compartments. |
| FR-051 | Interior layouts should support configurable seating arrangements and multiple decks. |
| FR-052 | Passenger capacity should be derived from the defined seating layout. |
| FR-053 | Later versions should support specialized interiors, animated doors, cargo ramps, and other deployable components. |

Interior categories may include passenger cabins, cargo holds, medical facilities, research laboratories, observation areas, crew quarters, luxury suites, and modular utility compartments.

## 3.8 Appearance and liveries

| ID | Requirement |
|---|---|
| FR-054 | Users shall be able to customize primary, secondary, and accent colors. |
| FR-055 | Individual components shall support independent appearance settings. |
| FR-056 | The application shall support custom text, registrations, and decorative markings. |
| FR-057 | Users shall be able to configure surface finishes and window appearances. |
| FR-058 | Liveries shall be reusable across multiple aircraft. |
| FR-059 | Later versions should support custom decal imports, surface patterns, weathering, and advanced material appearances. |

## 3.9 Aircraft specifications and worldbuilding

| ID | Requirement |
|---|---|
| FR-060 | Every aircraft shall possess an editable information profile. |
| FR-061 | Aircraft profiles shall distinguish calculated geometric measurements from manually defined specifications. |
| FR-062 | Users shall be able to record fictional performance characteristics without mandatory simulation. |
| FR-063 | Aircraft profiles shall support descriptive lore and development histories. |
| FR-064 | Later versions should support manufacturer registries and aircraft families. |
| FR-065 | Aircraft variants should inherit selected properties from their parent design. |
| FR-066 | Users should be able to compare aircraft, variants, and historical revisions. |

Aircraft information shall include:

- Name and designation.
- Manufacturer and country of origin.
- Fictional universe, if applicable.
- Aircraft classification and intended role.
- Introduction year and production status.
- Dimensions and passenger capacity.
- User-defined performance specifications.
- Installed technologies.
- Development history and description.
- Associated aircraft families and variants.

All worldbuilding information shall be optional and user-defined.

## 3.10 Editing and quality-of-life features

| ID | Requirement |
|---|---|
| FR-067 | Ordinary editing operations shall support undo and redo. |
| FR-068 | Editable parameters shall provide numerical input alongside sliders where applicable. |
| FR-069 | Users shall be able to reset individual parameters. |
| FR-070 | Advanced parameters shall be collapsible. |
| FR-071 | The application shall provide contextual tooltips and terminology explanations. |
| FR-072 | Users shall be able to save, load, duplicate, and rename projects. |
| FR-073 | Projects shall support automatic saving. |
| FR-074 | Users shall be able to import and export aircraft configurations. |
| FR-075 | Later versions should support keyboard shortcuts, command palettes, revision histories, and experimental branches. |
| FR-076 | Users should be able to compare aircraft against human figures, vehicles, hangars, and other reference objects. |

## 3.11 Export and presentation

| ID | Requirement |
|---|---|
| FR-077 | Aircraft illustrations shall support SVG export. |
| FR-078 | Aircraft illustrations shall support PNG export. |
| FR-079 | Aircraft configurations shall support JSON export. |
| FR-080 | Users shall be able to export individual views or combined orthographic sheets. |
| FR-081 | Exports shall support white, transparent, and configurable backgrounds where applicable. |
| FR-082 | Users shall be able to toggle labels, grids, dimensions, and markings in exports. |
| FR-083 | Later versions should support specification sheets, manufacturer brochures, encyclopedia illustrations, and comparison sheets. |

## 3.12 Content-pack independence

| ID | Requirement |
|---|---|
| FR-084 | The application shall remain functional without any franchise-specific or custom content packs. |
| FR-085 | Users shall be able to import, export, update, enable, disable, and remove individual content packs. |

Removing a content pack shall not silently delete or corrupt aircraft projects. Missing assets and catalog references shall be handled through warnings, fallback representations, or preserved project metadata.

Custom content shall remain independent of the application's source code.

---

# 4. External Interface Requirements

## 4.1 User interface

The application shall use a desktop-first, dark, CAD-inspired interface with graphite surfaces, muted blue accents, readable typography, and consistent iconography.

The primary workspace shall contain:

| Interface area | Contents |
|---|---|
| Menu bar | File, Edit, View, Aircraft, Library, Settings, Help |
| Toolbar | Selection, transformations, history, saving, and export |
| Left panel | Component hierarchy and assembly organization |
| Central workspace | Four orthographic viewports |
| Right panel | Contextual properties, sliders, and component settings |
| Status bar | Scale, units, selection information, and project status |
| Library workspace | Templates, materials, manufacturers, and technologies |

Panels shall be collapsible and should be resizable. Interface layouts shall adapt to smaller screens where practical.

## 4.2 Input methods

The application shall support:

- Mouse and keyboard interaction.
- Slider controls and numerical inputs.
- Dropdown menus and checkboxes.
- Direct visual component selection.
- Keyboard shortcuts.
- Graphical manipulation where applicable.

Touch interaction and simplified mobile editing should be introduced progressively.

## 4.3 File interfaces

Primary supported formats shall include:

| Format | Purpose |
|---|---|
| JSON | Aircraft configurations and libraries |
| SVG | Vector geometry and illustrations |
| PNG | Raster images and exports |
| JPEG | Reference images |
| WebP | Reference images |

External assets shall be validated before processing.

## 4.4 Network interfaces

No network connection shall be required for ordinary design, editing, project saving, or exporting after local deployment.

Any future network-dependent functionality shall be optional.

---

# 5. Technical Architecture

## 5.1 Development tools

| Tool | Purpose |
|---|---|
| Visual Studio Code | Primary development environment |
| OpenAI Codex | Assisted implementation, debugging, and refactoring |
| Node.js LTS | Development runtime |
| npm | Dependency management |
| Git | Version control |
| GitHub | Optional private repository and backup |
| Inkscape | Vector asset creation |
| Figma | Optional interface prototyping |
| Browser DevTools | Debugging and performance inspection |

## 5.2 Application stack

| Technology | Responsibility |
|---|---|
| React | Application interface |
| TypeScript | Application logic and data models |
| Vite | Build tooling and development server |
| SVG | Primary conceptual geometry renderer |
| CSS | Layout, styling, and themes |
| Zustand | Shared application state |
| Radix UI | Accessible interface primitives |
| Lucide React | Interface icons |
| React Resizable Panels | Workspace panel resizing |
| dnd-kit | Component hierarchy interaction |
| Zod | Data validation |
| Dexie.js | IndexedDB abstraction |
| IndexedDB | Persistent local storage |
| JSON | Data interchange and content packs |
| Vitest | Unit testing |
| Playwright | Interaction and integration testing |
| ESLint | Static code analysis |
| Prettier | Code formatting |

Three.js and Tauri may be introduced in later versions for 3D visualization and desktop packaging, respectively.

## 5.3 Architectural principles

The application shall separate:

1. Aircraft data models.
2. Geometry generation.
3. Viewport rendering.
4. Application state.
5. User interface components.
6. Content libraries.
7. Persistent storage.
8. Import and export functionality.

The geometry layer shall use a consistent conceptual coordinate system shared by all views. The initial renderer may employ simplified spatial representations and orthographic SVG projections.

The application architecture should permit future renderer replacement without invalidating existing aircraft projects.

## 5.4 Proposed directory structure

    aircraft-workshop/
      src/
        components/
        editor/
          viewports/
          properties/
          hierarchy/
        geometry/
        renderers/
        stores/
        schemas/
        storage/
        exports/
        types/
        App.tsx
      public/
        assets/
        content-packs/
          core-aviation/
      tests/
      docs/
        SRS.md
        ARCHITECTURE.md
        DATA_MODEL.md
        DESIGN_SYSTEM.md
        CONTENT_PACK_SPEC.md
        ROADMAP.md
        DECISIONS.md
      AGENTS.md
      README.md
      CHANGELOG.md
      package.json
      .gitignore

Private content packs and personal worldbuilding documents should be stored outside the source-code repository or in explicitly ignored directories.

---

# 6. Data Requirements

## 6.1 Core data entities

| Entity | Purpose |
|---|---|
| AircraftProject | Complete aircraft configuration |
| AircraftComponent | Individual editable component |
| GeometryTemplate | Reusable conceptual geometry |
| TechnologyEntry | Technology description and attributes |
| ContentPack | Collection of related assets and entries |
| Manufacturer | Corporate or institutional identity |
| AircraftFamily | Parent platform and associated variants |
| Livery | Reusable appearance configuration |
| Material | Visual material properties and descriptive metadata |
| ProjectRevision | Historical project state |
| ReferenceAsset | Imported visual reference |
| WorkspaceSettings | User interface preferences |

## 6.2 Data integrity

Every stored aircraft and component shall have a stable identifier. Project files shall contain schema version information.

The application shall validate imported configurations, maintain valid component references, and prevent invalid values from corrupting project data.

Schema changes shall be accompanied by documented migration procedures where necessary.

## 6.3 Content-pack structure

A content pack should contain the following files where applicable:

    content-pack/
      manifest.json
      templates.json
      technologies.json
      manufacturers.json
      materials.json
      liveries.json
      assets/
      README.md

The manifest should identify:

- Unique content-pack identifier.
- Display name.
- Author or publisher.
- Version.
- Originating universe, if applicable.
- Minimum compatible application version.
- Dependencies.
- Licensing and attribution information.

Catalog content shall remain separate from application logic.

## 6.4 Source document independence

Original reference documents, fictional encyclopedias, character profiles, and worldbuilding master files shall remain external to the application.

Relevant information may be manually converted into structured content-pack entries.

The application shall not require access to original source documents, external knowledge bases, or AI-assisted document retrieval to operate.

---

# 7. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-001 | Usability | Common design operations should be accessible within three interactions. |
| NFR-002 | Usability | Basic customization shall require minimal technical knowledge. |
| NFR-003 | Responsiveness | Ordinary parameter changes shall provide immediate visual feedback. |
| NFR-004 | Consistency | Orthographic views shall remain geometrically consistent. |
| NFR-005 | Reliability | Invalid input shall not cause project corruption or application failure. |
| NFR-006 | Reliability | Existing project data shall survive ordinary application updates where reasonably possible. |
| NFR-007 | Maintainability | Application modules shall remain independently maintainable. |
| NFR-008 | Extensibility | New components and content packs shall require minimal changes to core logic. |
| NFR-009 | Portability | The application should operate on modern desktop browsers. |
| NFR-010 | Privacy | Project information shall remain local unless explicitly exported or uploaded. |
| NFR-011 | Accessibility | Controls shall provide readable labels, adequate contrast, and keyboard accessibility where applicable. |
| NFR-012 | Determinism | Identical configurations shall produce identical conceptual geometry. |
| NFR-013 | Recoverability | Users shall be able to restore projects through saved configuration files. |
| NFR-014 | Independence | Core functionality shall require no subscription, paid API, account, or external AI service. |
| NFR-015 | Security | Imported content shall be treated as untrusted data and shall not execute arbitrary code. |
| NFR-016 | Independence | Original worldbuilding documents shall not be required for application operation. |
| NFR-017 | Modularity | Universe-specific content shall remain independent of core application logic. |

---

# 8. Technical Constraints and Limits

## 8.1 Initial resource budgets

The following values represent provisional performance and implementation targets. They shall be reassessed through benchmarking.

| Parameter | Initial target |
|---|---:|
| Primary viewports | 4 |
| Supplementary viewports | 2 |
| Components per aircraft | 256 |
| Component hierarchy depth | 16 |
| Outline control points per component | 128 |
| Fuselage sections | 32 |
| Undo/redo history | 100 operations |
| Maximum reference image resolution | 8192 × 8192 px |
| Maximum PNG export resolution | 8192 × 8192 px |
| Autosave interval | 30 seconds when modified |
| Typical project size target | Under 10 MB, excluding embedded assets |
| Target viewport frame rate | 60 FPS |
| Minimum typical editing target | 30 FPS |

The number of saved aircraft, manufacturers, aircraft families, and installed content packs should primarily be constrained by available storage.

## 8.2 Hardware targets

| Resource | Requirement |
|---|---|
| RAM | 8 GB minimum; 16 GB recommended |
| Graphics | Integrated graphics sufficient for basic editing |
| Operating system | Windows initially; cross-platform browser support |
| Internet | Optional after local deployment |
| Display | Desktop-first |
| Mobile support | Viewing and simplified editing in later versions |

## 8.3 Validation levels

| Severity | Behavior |
|---|---|
| Error | Reject operations that would corrupt data or break application functionality. |
| Warning | Identify potential visual inconsistencies or missing assets while allowing users to proceed where possible. |
| Information | Describe unusual configurations, experimental concepts, or crossover technologies. |

Unconventional aircraft configurations shall remain permitted when they do not compromise application integrity.

## 8.4 Scope exclusions

The following capabilities are excluded from the initial application:

- Computational fluid dynamics.
- Flight physics and flight simulation.
- Structural stress and fatigue analysis.
- Professional airworthiness certification.
- Functional weapon design and combat simulation.
- Real-world military performance optimization.
- Multiplayer and mandatory cloud synchronization.
- Full professional CAD interoperability.
- Photorealistic rendering.
- Manufacturing and economic simulation.
- Mandatory AI-generated geometry.

Aircraft Workshop shall not present its conceptual designs as validated engineering plans.

---

# 9. Development Ground Rules

## 9.1 Application rules

- Maintain a single source of truth for every aircraft.
- Preserve unrelated properties during component modifications.
- Use deterministic geometry generation.
- Maintain consistent coordinate and measurement conventions.
- Use metric units internally, with optional imperial display.
- Provide undo and recovery mechanisms.
- Keep advanced complexity optional.
- Prefer reusable templates over repetitive manual assembly.
- Separate visual design from engineering validation.
- Preserve user ownership of projects and assets.
- Avoid artificial creative restrictions.
- Maintain offline core functionality.
- Maintain independence from fictional universes and franchises.

## 9.2 Development and coding-agent rules

All developers and coding agents shall observe the following requirements:

1. Inspect the existing architecture before implementing changes.
2. Preserve functional code unless replacement is justified.
3. Avoid unsolicited framework and dependency changes.
4. Verify dependencies before installation.
5. Reuse existing components and utilities.
6. Avoid duplicated implementations.
7. Keep catalog content separate from application logic.
8. Maintain TypeScript type safety.
9. Avoid silent error suppression.
10. Avoid fabricated or nonfunctional interface controls in implemented releases.
11. Document schema changes and breaking changes.
12. Test affected functionality before committing changes.
13. Divide major features into independently testable milestones.
14. Maintain a functional development version.
15. Avoid unrelated modifications and premature optimization.
16. Obtain explicit authorization before major architectural rewrites.
17. Avoid hardcoding franchise-specific content into the core application.
18. Do not import private documents or assets into the repository without explicit authorization.

These rules shall be reflected in the project's `AGENTS.md` documentation.

## 9.3 Development philosophy

Development shall prioritize a working, usable application over extensive but incomplete functionality.

Placeholder assets are acceptable during development when explicitly identified. Features shall be progressively implemented and refined without requiring repeated project restarts.

## 9.4 Privacy and ownership

| Feature | Policy |
|---|---|
| Account requirement | None |
| Telemetry | Disabled by default |
| Advertisements | None |
| Subscription requirements | None |
| Local saving | Default |
| Manual project backups | Supported |
| Cloud synchronization | Optional future feature |
| External APIs | Optional and explicitly authorized |
| Private content libraries | Independently managed |
| Proprietary file lock-in | Avoided |

The application shall not upload aircraft configurations, reference images, private content packs, or personal documents without explicit permission.

---

# 10. Development Roadmap

Application development shall begin at version **0.1.0**. The **0.x** series shall represent in-development releases as the foundation, MVP, and subsequent core capabilities are implemented. Version 0.1.0 does not imply completion of the MVP or Version 1.0 acceptance criteria.

Application release versions are independent of this document's revision number. Version **1.0** remains the intended milestone after completion of Phases 0–3 and the applicable acceptance criteria.

The implemented **0.1.0** release includes the basic create–edit–save–reopen workflow, three generic aircraft templates, a blank project, four orthographic views, component editing, undo/redo, local persistence, and JSON backups. Its detailed release boundary and deferred functionality are recorded in `docs/ROADMAP.md`; the requirements below continue to describe the broader application roadmap.

## Phase 0 — Foundation

- Finalize application architecture.
- Establish coordinate conventions and geometry representation.
- Define aircraft and component schemas.
- Initialize the development environment.
- Establish Git repository and coding-agent instructions.
- Finalize static interface prototype.
- Define content-pack boundaries.

## Phase 1 — Minimum Viable Product

- Four synchronized orthographic viewports.
- Shared aircraft state.
- Basic fuselage, wing, and tail templates.
- Configurable conceptual geometry.
- Component hierarchy.
- Essential sliders and numerical inputs.
- Basic project saving and loading.

## Phase 2 — Core Aircraft Workshop

- Expanded generic component libraries.
- Propulsion and landing gear appearances.
- Undo and redo.
- Appearance customization and liveries.
- Reference-image overlays.
- SVG, PNG, and JSON exports.
- Data validation and performance improvements.

## Phase 3 — Worldbuilding Integration

- Real-world and fictional technology library infrastructure.
- Aircraft information profiles.
- Custom technology entries.
- Content-pack management.
- Content-pack import and export.
- Specification and reference-sheet generation.
- Optional demonstration content packs.

Completion of Phases 0–3 shall constitute the intended Version 1.0 release.

No specific fictional content pack shall be required for Version 1.0 completion.

## Phase 4 — Advanced Design

- Freeform control-point editing.
- Template morphing.
- Interior design.
- Aircraft families and manufacturer profiles.
- Revision comparison.
- Animated visual components.
- Expanded visualization and publication tools.

## Phase 5 — Optional Expansion

- Three-dimensional geometry and rendering.
- Perspective visualization.
- Standalone desktop packaging.
- Advanced content-pack authoring.
- Additional vehicle categories.
- Optional collaboration and sharing.

Phase 5 shall remain dependent on the maturity of the core application and the developer's continued interest.

---

# 11. Testing and Acceptance Criteria

A functional feature shall be considered complete when it:

- Performs its documented function.
- Updates all relevant aircraft views.
- Preserves unrelated aircraft properties.
- Supports undo and redo where applicable.
- Survives saving and reloading.
- Handles invalid inputs gracefully.
- Remains compatible with applicable templates.
- Provides appropriate user feedback.
- Passes relevant automated or manual tests.
- Meets reasonable performance expectations.
- Includes adequate documentation.

## 11.1 Minimum viable product acceptance test

The MVP shall be considered usable when a user can:

1. Create an aircraft project.
2. Select an initial aircraft template.
3. Modify its fuselage and wing appearance.
4. Observe consistent changes across four orthographic views.
5. Select and customize individual components.
6. Save the aircraft locally.
7. Close and reopen the application.
8. Restore the aircraft without losing its configuration.

## 11.2 Version 1.0 acceptance test

Version 1.0 shall additionally allow a user to:

- Customize aircraft appearance and liveries.
- Associate technologies with aircraft.
- Manage project metadata.
- Import reference assets.
- Reverse modifications.
- Install and remove optional content packs.
- Export complete visual reference sheets.
- Export and restore portable aircraft configurations.

All acceptance tests for the core application shall be executable without installing franchise-specific content packs or importing personal documents.

---

# 12. Risks and Mitigation

| Risk | Mitigation |
|---|---|
| Excessive project scope | Phased implementation and strict MVP boundaries |
| Inconsistent orthographic geometry | Shared coordinate system and centralized geometry generation |
| Complicated interface | Progressive disclosure and configurable workspaces |
| Coding-agent architectural drift | Documented architecture and AGENTS.md |
| Project corruption | Schema validation, autosaving, and portable backups |
| Performance degradation | Resource budgets, profiling, and selective rendering |
| Outdated fictional lore | Versioned technology entries and editable content packs |
| Missing content-pack dependencies | Dependency validation and fallback representations |
| Dependency instability | Controlled dependency updates and version locking |
| Copyright and licensing concerns | Review asset permissions before distribution |
| Exposure of private intellectual property | External private content libraries and repository exclusions |
| Development fatigue | Small milestones and maintenance of a usable application |

---

# 13. Pending Decisions

The following matters remain to be established during Phase 0:

- Final application name and branding.
- Exact conceptual geometry representation.
- Coordinate axes, origins, and transformation conventions.
- Template and component schema definitions.
- Initial selection of generic aircraft templates.
- Initial selection of generic technology entries.
- Exact SVG rendering and projection strategy.
- Content-pack manifest specification.
- Missing content-pack fallback strategy.
- Project file extension.
- Final workspace layout.
- Public distribution and licensing policy.

These decisions shall be documented before their corresponding systems are implemented.

---

# 14. Project Success Criteria

Aircraft Workshop shall be considered successful if it enables users to transform aircraft concepts into coherent, customizable visual designs with minimal unnecessary complexity.

The application should allow a user to create a recognizable aircraft within minutes, while providing sufficient depth for extended customization, fictional technology integration, and worldbuilding documentation.

The application shall provide a universal foundation upon which users may independently build and maintain their own aircraft libraries, manufacturers, fictional universes, and technology catalogs.

The project's ultimate objective is to make aircraft creation accessible, enjoyable, extensible, and independent of professional engineering expertise.

**Aircraft Workshop — Design freely. Refine extensively. Create without unnecessary complexity.**

---

# 15. Revision History

| Version | Changes |
|---|---|
| 1.0 | Initial software requirements specification |
| 1.1 | Established universe-agnostic architecture, independent content packs, private document separation, and revised acceptance criteria |
| 1.2 | Established 0.1.0 as the initial application version and clarified in-development 0.x releases separately from SRS revisions and the future 1.0 milestone |
| 1.3 | Recorded the implemented 0.1.0 local-editor scope and linked its release boundary while retaining the broader application roadmap |

*End of Software Requirements Specification — Version 1.3*
