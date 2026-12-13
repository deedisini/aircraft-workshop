# Content boundary for 0.1

0.1 contains built-in generic template data only. It has no content-pack import controls or external asset loader.

Future content packs will be data-only catalogs with a manifest identifying their ID, version, compatible application version, universe, dependencies, author, and license. Templates, technologies, materials, and assets will remain independent of geometry and editor logic. Their final schema must be documented before pack import is implemented.

Projects must remain usable after catalog removal. Schema 4 embeds geometry parameters, cockpit styles, outlines and appearance values. Future catalog references must preserve snapshots or a documented fallback. Missing assets must never silently delete project content.

Private and franchise-specific content is external to the core repository. No such assets are needed for this release or its acceptance tests.
