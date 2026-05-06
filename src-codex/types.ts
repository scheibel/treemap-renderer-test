export type CsvMetadataKey =
  | "paths"
  | "weights"
  | "heights"
  | "colors"
  | "labels"
  | "colorScheme";

export interface CsvParseResult {
  metadata: Partial<Record<CsvMetadataKey, string>>;
  headers: string[];
  rows: Record<string, string>[];
}

export interface EncodingConfig {
  paths: string;
  weights: string;
  heights: string;
  colors: string;
  labels: string;
  colorScheme: string;
}

export interface MetricSummary {
  weight: number;
  height: number;
  color: number;
  hasHeight: boolean;
  hasColor: boolean;
}

export interface TreeNode {
  id: string;
  name: string;
  fullPath: string;
  kind: "directory" | "file";
  children: TreeNode[];
  row?: Record<string, string>;
  metrics: MetricSummary;
}

export interface Bounds2D {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LayoutNode extends Bounds2D {
  node: TreeNode;
  children: LayoutNode[];
}

export interface ColorStats {
  min: number;
  max: number;
}

export interface HeightStats {
  min: number;
  max: number;
}
