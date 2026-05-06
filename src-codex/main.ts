import "./styles.css";
import { parseCsv, resolveEncodings } from "./csv";
import { buildHierarchy } from "./hierarchy";
import { TreemapScene } from "./scene";
import { computeLayout } from "./treemap";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("App mount point not found.");
}

app.innerHTML = `
  <div class="shell">
    <aside class="panel">
      <p class="eyebrow">Treemap Renderer</p>
      <h1>3D software module map</h1>
      <p class="intro">
        Load a semicolon-delimited CSV with optional <code>#key=value</code> metadata to generate a true 3D treemap.
      </p>
      <label class="picker">
        <span>Choose CSV</span>
        <input id="csv-input" type="file" accept=".csv,text/csv" />
      </label>
      <dl class="details">
        <div>
          <dt>Navigation</dt>
          <dd>Left-drag rotate, right or middle-drag pan, scroll zoom.</dd>
        </div>
        <div>
          <dt>Selection</dt>
          <dd>Shift+click any module box to display its filename.</dd>
        </div>
      </dl>
      <p id="status" class="status">Waiting for a CSV file.</p>
      <div class="selection">
        <span class="selection-label">Selected module</span>
        <strong id="selection-output">Shift+click a module to show its filename.</strong>
      </div>
    </aside>
    <main class="viewport-wrap">
      <div id="viewport" class="viewport"></div>
    </main>
  </div>
`;

const status = document.querySelector<HTMLElement>("#status");
const selectionOutput = document.querySelector<HTMLElement>("#selection-output");
const input = document.querySelector<HTMLInputElement>("#csv-input");
const viewport = document.querySelector<HTMLElement>("#viewport");

if (!status || !selectionOutput || !input || !viewport) {
  throw new Error("One or more UI elements failed to initialize.");
}

const scene = new TreemapScene(viewport, selectionOutput);

input.addEventListener("change", async () => {
  const file = input.files?.[0];
  if (!file) {
    return;
  }

  try {
    status.textContent = `Loading ${file.name}...`;
    const text = await file.text();
    const parsed = parseCsv(text);
    const encodings = resolveEncodings(parsed.metadata);
    const hierarchy = buildHierarchy(parsed.rows, encodings);

    if (hierarchy.root.children.length === 0) {
      throw new Error("The CSV did not produce any treemap nodes. Check the path column binding.");
    }

    const layout = computeLayout(hierarchy.root, { x: 0, y: 0, width: 120, height: 120 });
    scene.renderLayout(layout, encodings, hierarchy.colorStats, hierarchy.heightStats);
    status.textContent = `Loaded ${parsed.rows.length} rows using paths=${encodings.paths}, weights=${encodings.weights}, heights=${encodings.heights}, colors=${encodings.colors}.`;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    status.textContent = `Failed to load CSV: ${message}`;
  }
});
