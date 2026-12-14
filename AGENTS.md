# Aircraft Workshop development rules

The requirements source is `aw-srs.md`. Application development starts at 0.1.0; SRS revisions are independent of application releases.

- Inspect existing architecture before changes. Preserve working code unless replacement is justified.
- Obtain explicit authorization before major architectural rewrites. Avoid unsolicited framework or dependency changes, unrelated edits, and premature optimization.
- Verify package identity, versions, engine requirements, and peer compatibility before installation. Maintain exact dependency versions and the npm lockfile.
- Reuse existing components and utilities; avoid duplicate implementations.
- Keep aircraft data, deterministic geometry, view projections, application state, UI, storage, exports, and catalogs separate.
- Use a single shared aircraft model, consistent coordinates, and metric units internally. Preserve unrelated properties during edits.
- Document geometry, coordinate, schema, and content-pack decisions before implementing their systems. Document schema migrations and breaking changes.
- Maintain TypeScript type safety. Handle errors explicitly; do not silently suppress failures.
- Provide undo and recovery as applicable. Keep advanced complexity optional.
- Do not present nonfunctional controls as implemented features. Clearly identify development placeholders.
- Divide major features into independently testable milestones and maintain a working development version.
- Test affected functionality before committing. Use build, lint, formatting, and applicable automated or manual checks; do not claim tests exist or pass when they do not.
- Keep catalog and universe-specific content separate from core logic. Never hardcode franchise-specific content into the core.
- Treat imported content as untrusted data; never execute it as code.
- Maintain offline core functionality and local ownership. Do not upload projects, images, content packs, or personal documents without explicit permission.
- Do not import private documents or assets into the repository without explicit authorization.
- Keep aircraft output conceptual; engineering validation, functional weapon design, combat simulation, and real-world military optimization are outside the SRS scope.

## Aircraft anatomy and visual accuracy

Before implementing or modifying an aircraft component, consult `references/Aircraft_Workshop_Aircraft_Anatomy_Codex.md`, including its instructions for coding agents.

- Study appropriate real-world civilian aircraft references before simplifying their appearance.
- Identify the characteristic silhouette, individual visible features, surface boundaries and relationships between components.
- Preserve procedural editability and compatibility with existing modelling tools.
- Verify appearance across all relevant viewports.
- Successful compilation and automated tests alone do not establish visual accuracy.
- Report unavailable references, unverified visual behavior and implementation limitations explicitly.
- Obtain authorization before major architectural changes.

Prioritize the existing cockpit and geometry corrections before beginning the civilian engine-installation features planned for v0.2.
