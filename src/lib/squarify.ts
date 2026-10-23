export interface TreemapNode {
  name: string;
  value?: number;
  children?: TreemapNode[];
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LaidOutNode extends Rect {
  node: TreemapNode;
  total: number;
}

/** Sum of a node's own value or all of its leaf values. */
export function totalOf(node: TreemapNode): number {
  if (node.children && node.children.length > 0) {
    return node.children.reduce((sum, c) => sum + totalOf(c), 0);
  }
  return Math.max(0, node.value ?? 0);
}

/** Worst aspect ratio in a row laid along a side of length `side`. */
function worst(areas: number[], side: number): number {
  const sum = areas.reduce((a, b) => a + b, 0);
  if (sum === 0 || side === 0) return Infinity;
  const max = Math.max(...areas);
  const min = Math.min(...areas);
  const s2 = side * side;
  const sum2 = sum * sum;
  return Math.max((s2 * max) / sum2, sum2 / (s2 * min));
}

/**
 * Squarified treemap layout (Bruls, Huizing & van Wijk).
 * Lays out the direct children of `node` inside `rect` so each tile is as
 * close to square as possible, which keeps labels readable.
 */
export function squarify(node: TreemapNode, rect: Rect): LaidOutNode[] {
  const children = (node.children ?? [])
    .map((child) => ({ node: child, total: totalOf(child) }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  const parentTotal = children.reduce((s, c) => s + c.total, 0);
  if (parentTotal === 0 || rect.w <= 0 || rect.h <= 0) return [];

  const scale = (rect.w * rect.h) / parentTotal;
  const items = children.map((c) => ({ ...c, area: c.total * scale }));

  const out: LaidOutNode[] = [];
  let { x, y, w, h } = rect;
  let i = 0;

  while (i < items.length) {
    const side = Math.min(w, h);
    const row = [items[i]];
    i++;
    while (i < items.length) {
      const current = row.map((r) => r.area);
      const next = [...current, items[i].area];
      if (worst(next, side) <= worst(current, side)) {
        row.push(items[i]);
        i++;
      } else {
        break;
      }
    }

    const rowArea = row.reduce((s, r) => s + r.area, 0);
    if (w >= h) {
      // Lay the row as a column on the left
      const colW = rowArea / h;
      let cy = y;
      for (const r of row) {
        const rh = r.area / colW;
        out.push({ node: r.node, total: r.total, x, y: cy, w: colW, h: rh });
        cy += rh;
      }
      x += colW;
      w -= colW;
    } else {
      // Lay the row along the top
      const rowH = rowArea / w;
      let cx = x;
      for (const r of row) {
        const rw = r.area / rowH;
        out.push({ node: r.node, total: r.total, x: cx, y, w: rw, h: rowH });
        cx += rw;
      }
      y += rowH;
      h -= rowH;
    }
  }

  return out;
}
