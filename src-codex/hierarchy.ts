import { parseNumeric } from "./csv";
import type { ColorStats, EncodingConfig, HeightStats, TreeNode } from "./types";

function createNode(id: string, name: string, fullPath: string, kind: "directory" | "file"): TreeNode {
  return {
    id,
    name,
    fullPath,
    kind,
    children: [],
    metrics: {
      weight: 0,
      height: 0,
      color: 0,
      hasHeight: false,
      hasColor: false
    }
  };
}

function sanitizePath(pathValue: string): string[] {
  return pathValue
    .split("/")
    .flatMap((part) => part.split("\\"))
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

function accumulate(node: TreeNode): void {
  if (node.kind === "file") {
    return;
  }

  let weight = 0;
  let height = 0;
  let color = 0;
  let hasHeight = false;
  let hasColor = false;

  for (const child of node.children) {
    accumulate(child);
    weight += child.metrics.weight;
    height += child.metrics.height;
    color += child.metrics.color;
    hasHeight ||= child.metrics.hasHeight;
    hasColor ||= child.metrics.hasColor;
  }

  node.metrics.weight = weight;
  node.metrics.height = height;
  node.metrics.color = color;
  node.metrics.hasHeight = hasHeight;
  node.metrics.hasColor = hasColor;
}

function collectFiles(node: TreeNode, files: TreeNode[] = []): TreeNode[] {
  if (node.kind === "file") {
    files.push(node);
    return files;
  }

  for (const child of node.children) {
    collectFiles(child, files);
  }

  return files;
}

export function buildHierarchy(
  rows: Record<string, string>[],
  encodings: EncodingConfig
): { root: TreeNode; colorStats: ColorStats; heightStats: HeightStats } {
  const root = createNode("root", "root", "", "directory");
  const nodeMap = new Map<string, TreeNode>([["", root]]);

  for (const row of rows) {
    const rawPath = row[encodings.paths];
    if (!rawPath) {
      continue;
    }

    const segments = sanitizePath(rawPath);
    if (segments.length === 0) {
      continue;
    }

    let currentPath = "";
    let parent = root;

    for (let index = 0; index < segments.length; index += 1) {
      const segment = segments[index];
      currentPath = currentPath ? `${currentPath}/${segment}` : segment;
      const isLeaf = index === segments.length - 1;
      let node = nodeMap.get(currentPath);

      if (!node) {
        node = createNode(currentPath, segment, currentPath, isLeaf ? "file" : "directory");
        nodeMap.set(currentPath, node);
        parent.children.push(node);
      }

      parent = node;
    }

    const weight = Math.max(parseNumeric(row[encodings.weights]) ?? 0, 0.0001);
    const height = parseNumeric(row[encodings.heights]) ?? 0;
    const color = parseNumeric(row[encodings.colors]) ?? 0;

    parent.row = row;
    parent.metrics.weight = weight;
    parent.metrics.height = Math.max(height, 0);
    parent.metrics.color = color;
    parent.metrics.hasHeight = parseNumeric(row[encodings.heights]) !== null;
    parent.metrics.hasColor = parseNumeric(row[encodings.colors]) !== null;
  }

  accumulate(root);

  const files = collectFiles(root);
  const colors = files.filter((node) => node.metrics.hasColor).map((node) => node.metrics.color);
  const heights = files.filter((node) => node.metrics.hasHeight).map((node) => node.metrics.height);

  return {
    root,
    colorStats: {
      min: colors.length > 0 ? Math.min(...colors) : 0,
      max: colors.length > 0 ? Math.max(...colors) : 1
    },
    heightStats: {
      min: heights.length > 0 ? Math.min(...heights) : 0,
      max: heights.length > 0 ? Math.max(...heights) : 1
    }
  };
}
