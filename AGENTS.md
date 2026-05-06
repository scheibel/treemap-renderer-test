# Treemap Renderer

## Purpose
Build a static web app that visualizes software module metrics as a true 3D treemap derived from CSV data keyed by filepath.

## Related Documents
- Deployment: [DEPLOYMENT.md](/home/scheibel/Desktop/3DRCA/treemap-renderer/DEPLOYMENT.md)

## Functional Requirements
- Load CSV files at runtime through a file picker. Do not bundle data at build time.
- Parse semicolon-delimited CSV with optional leading `#key=value` metadata lines.
- Support metadata keys `paths`, `weights`, `heights`, `colors`, `labels`, and `colorScheme`.
- Use these representative defaults when metadata is absent:
  - `paths=filename`
  - `weights=RLoc`
  - `heights=Attributes`
  - `colors=Mccc`
  - `labels=filename`
  - `colorScheme=BuPu`
- Derive hierarchy from path segments in the `paths` column, with directories as internal nodes and files as leaves.
- Render a true 3D treemap: X/Y for layout, Z for extrusion height.
- Render files as extruded boxes and directories as flat bordered frames.
- Use a custom squarified treemap layout rather than `d3-hierarchy`.
- Support World-In-Hand navigation through Three.js `OrbitControls`:
  - Left drag rotates
  - Right or middle drag pans
  - Scroll zooms
- On `Shift+click`, show the selected module name as filename only, without its path.
- If height data is missing, keep the cell visible with a flat box.
- If color data is missing, keep the cell visible with a neutral grey color.

## Non-Functional Requirements
- Keep the app fully static with no server-side runtime.
- Implement with TypeScript, Three.js, and Vite.
- Keep Vite `base` set to `'./'` for GitHub Pages compatibility.
- Start the camera from an angled top-down view.
- Keep labels selection-driven so the scene stays uncluttered.
- Preserve visible directory grouping without occluding child modules.
- Keep parsing, hierarchy, layout, rendering, and styling as separate concerns.

## Coding Style
- Use strict TypeScript, ES modules, and named exports for reusable logic.
- Keep modules small and focused by concern.
- Prefer descriptive treemap/domain naming over generic names.
- Use double quotes, semicolons, and `UPPER_SNAKE_CASE` for module constants.
- Prefer early returns and shallow control flow.
- Keep CSS separate from TypeScript and avoid introducing a UI framework unless it becomes necessary.

## Open Questions
- Later interactivity may include hover tooltips, drill-down, metric switching, and search or filtering.
