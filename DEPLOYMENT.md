# Deployment

## Target
- The application is delivered as static HTML, CSS, and JavaScript.
- There is no backend and no server-side runtime.

## Build
- Build locally with Vite.
- The expected production command is `npm run build`.
- Build artifacts are emitted into `dist/`.

## Hosting
- Host the built static output on GitHub Pages.
- The repository includes a GitHub Actions workflow at [.github/workflows/deploy-pages.yml](/home/scheibel/Desktop/3DRCA/treemap-renderer/.github/workflows/deploy-pages.yml).
- The workflow builds on pushes to `main` and deploys the `dist/` directory to GitHub Pages.
- In repository settings, GitHub Pages should be configured to use GitHub Actions as the source.

## Configuration
- Vite must use `base: "./"` so asset URLs remain valid regardless of the GitHub Pages repository name or subpath.

## Data Delivery
- CSV files are provided by the user at runtime through the browser file picker.
- No dataset is committed as a required build input.
