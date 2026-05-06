import type { Bounds2D, LayoutNode, TreeNode } from "./types";

function worstAspectRatio(row: TreeNode[], sideLength: number): number {
  const values = row.map((item) => item.metrics.weight);
  const sum = values.reduce((total, value) => total + value, 0);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const sideSquared = sideLength * sideLength;
  return Math.max((sideSquared * max) / (sum * sum), (sum * sum) / (sideSquared * min));
}

function layoutRow(row: TreeNode[], bounds: Bounds2D): { rowLayouts: LayoutNode[]; remaining: Bounds2D } {
  const totalWeight = row.reduce((sum, item) => sum + item.metrics.weight, 0);
  const horizontal = bounds.width >= bounds.height;
  const rowLayouts: LayoutNode[] = [];

  if (horizontal) {
    const rowHeight = totalWeight / bounds.width;
    let cursorX = bounds.x;
    for (const item of row) {
      const width = item.metrics.weight / rowHeight;
      rowLayouts.push({ node: item, x: cursorX, y: bounds.y, width, height: rowHeight, children: [] });
      cursorX += width;
    }
    return {
      rowLayouts,
      remaining: {
        x: bounds.x,
        y: bounds.y + rowHeight,
        width: bounds.width,
        height: Math.max(0, bounds.height - rowHeight)
      }
    };
  }

  const rowWidth = totalWeight / bounds.height;
  let cursorY = bounds.y;
  for (const item of row) {
    const height = item.metrics.weight / rowWidth;
    rowLayouts.push({ node: item, x: bounds.x, y: cursorY, width: rowWidth, height, children: [] });
    cursorY += height;
  }

  return {
    rowLayouts,
    remaining: {
      x: bounds.x + rowWidth,
      y: bounds.y,
      width: Math.max(0, bounds.width - rowWidth),
      height: bounds.height
    }
  };
}

function squarify(items: TreeNode[], bounds: Bounds2D): LayoutNode[] {
  const nodes = [...items].sort((a, b) => b.metrics.weight - a.metrics.weight);
  const result: LayoutNode[] = [];
  let remaining = bounds;
  let row: TreeNode[] = [];

  while (nodes.length > 0) {
    const candidate = nodes[0];
    const sideLength = Math.min(remaining.width, remaining.height);
    if (row.length === 0 || worstAspectRatio([...row, candidate], sideLength) <= worstAspectRatio(row, sideLength)) {
      row.push(candidate);
      nodes.shift();
      continue;
    }

    const { rowLayouts, remaining: next } = layoutRow(row, remaining);
    result.push(...rowLayouts);
    remaining = next;
    row = [];
  }

  if (row.length > 0) {
    const { rowLayouts } = layoutRow(row, remaining);
    result.push(...rowLayouts);
  }

  return result;
}

export function computeLayout(root: TreeNode, bounds: Bounds2D, inset = 1.5): LayoutNode {
  const layout: LayoutNode = {
    node: root,
    ...bounds,
    children: []
  };

  if (root.children.length === 0) {
    return layout;
  }

  const innerBounds: Bounds2D = {
    x: bounds.x + inset,
    y: bounds.y + inset,
    width: Math.max(0, bounds.width - inset * 2),
    height: Math.max(0, bounds.height - inset * 2)
  };

  const children = squarify(root.children.filter((child) => child.metrics.weight > 0), innerBounds);
  layout.children = children.map((childLayout) => computeLayout(childLayout.node, childLayout, childLayout.node.kind === "directory" ? 1.5 : 0));
  return layout;
}
