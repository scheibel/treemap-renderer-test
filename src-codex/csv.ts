import type { CsvMetadataKey, CsvParseResult, EncodingConfig } from "./types";

const METADATA_KEYS: CsvMetadataKey[] = ["paths", "weights", "heights", "colors", "labels", "colorScheme"];

const DEFAULT_ENCODINGS: EncodingConfig = {
  paths: "filename",
  weights: "RLoc",
  heights: "Attributes",
  colors: "Mccc",
  labels: "filename",
  colorScheme: "BuPu"
};

function splitSemicolonRow(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];

    if (char === "\"") {
      const next = line[index + 1];
      if (quoted && next === "\"") {
        current += "\"";
        index += 1;
      } else {
        quoted = !quoted;
      }
      continue;
    }

    if (char === ";" && !quoted) {
      cells.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  cells.push(current.trim());
  return cells;
}

export function parseCsv(text: string): CsvParseResult {
  const lines = text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.length > 0);

  const metadata: Partial<Record<CsvMetadataKey, string>> = {};
  const dataLines: string[] = [];

  for (const line of lines) {
    if (!line.startsWith("#")) {
      dataLines.push(line);
      continue;
    }

    const match = line.match(/^#([^=]+)=(.*)$/);
    if (!match) {
      continue;
    }

    const key = match[1].trim() as CsvMetadataKey;
    const value = match[2].trim();
    if (METADATA_KEYS.includes(key)) {
      metadata[key] = value;
    }
  }

  if (dataLines.length === 0) {
    throw new Error("The selected file does not contain a CSV header row.");
  }

  const headers = splitSemicolonRow(dataLines[0]);
  const rows = dataLines.slice(1).map((line) => {
    const cells = splitSemicolonRow(line);
    return Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? ""]));
  });

  return { metadata, headers, rows };
}

export function resolveEncodings(metadata: Partial<Record<CsvMetadataKey, string>>): EncodingConfig {
  return {
    paths: metadata.paths ?? DEFAULT_ENCODINGS.paths,
    weights: metadata.weights ?? DEFAULT_ENCODINGS.weights,
    heights: metadata.heights ?? DEFAULT_ENCODINGS.heights,
    colors: metadata.colors ?? DEFAULT_ENCODINGS.colors,
    labels: metadata.labels ?? DEFAULT_ENCODINGS.labels,
    colorScheme: metadata.colorScheme ?? DEFAULT_ENCODINGS.colorScheme
  };
}

export function parseNumeric(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") {
    return null;
  }

  const normalized = value.replace(",", ".");
  const numeric = Number.parseFloat(normalized);
  return Number.isFinite(numeric) ? numeric : null;
}
