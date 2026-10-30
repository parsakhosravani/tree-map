import type { TreemapNode } from "./squarify";

/** Check a parsed JSON value is a valid tree; throws with the path of the first bad node. */
export function validate(v: unknown, at = "root"): TreemapNode {
  if (!v || typeof v !== "object" || Array.isArray(v)) {
    throw new Error(`${at} must be an object like { "name": ..., "value": ... }`);
  }
  const n = v as Record<string, unknown>;
  if (typeof n.name !== "string") throw new Error(`${at} needs a string "name"`);
  if (n.children !== undefined) {
    if (!Array.isArray(n.children)) throw new Error(`${at}.children must be an array`);
    n.children.forEach((c, i) => validate(c, `${at}.children[${i}]`));
    return v as TreemapNode;
  }
  if (typeof n.value !== "number" || !Number.isFinite(n.value)) {
    throw new Error(`"${n.name}" (${at}) needs a numeric "value" or a "children" array`);
  }
  return v as TreemapNode;
}

/** Split one CSV line, honouring double-quoted fields. */
function splitCsvLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === sep) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function toNumber(s: string): number {
  return Number(s.replace(/[\s,_$€£%]/g, ""));
}

/**
 * Build a tree from CSV. Every row is a path followed by a number, e.g.
 * `Engineering,Web,30`, or `Engineering/Web,30`. A header row is skipped
 * when its last cell is not a number. Repeated paths are summed.
 */
export function parseCsv(text: string, rootName = "Data"): TreemapNode {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length === 0) throw new Error("The CSV is empty");
  const sep = lines[0].includes("\t") ? "\t" : lines[0].includes(";") && !lines[0].includes(",") ? ";" : ",";

  const root: TreemapNode = { name: rootName, children: [] };
  lines.forEach((line, i) => {
    const cells = splitCsvLine(line, sep);
    const value = toNumber(cells[cells.length - 1]);
    if (!Number.isFinite(value) || cells[cells.length - 1] === "") {
      if (i === 0) return; // header
      throw new Error(`Line ${i + 1}: the last column must be a number`);
    }
    let names = cells.slice(0, -1).filter((c) => c !== "");
    if (names.length === 1 && names[0].includes("/")) {
      names = names[0].split("/").map((s) => s.trim()).filter(Boolean);
    }
    if (names.length === 0) throw new Error(`Line ${i + 1}: needs at least one name before the number`);

    let node = root;
    names.forEach((name, depth) => {
      const isLeaf = depth === names.length - 1;
      node.children ??= [];
      let next = node.children.find((c) => c.name === name);
      if (!next) {
        next = isLeaf ? { name, value: 0 } : { name, children: [] };
        node.children.push(next);
      } else if (!isLeaf && !next.children) {
        // A value was given for this path earlier; keep it as its own tile.
        next.children = [{ name: `${name} (other)`, value: next.value ?? 0 }];
        delete next.value;
      }
      if (isLeaf) {
        if (next.children) next.children.push({ name: `${name} (other)`, value });
        else next.value = (next.value ?? 0) + value;
      }
      node = next;
    });
  });

  if (!root.children?.length) throw new Error("No data rows found in the CSV");
  return root;
}

/** Parse pasted or uploaded text as JSON (a node or an array of nodes) or CSV. */
export function parseData(text: string, rootName = "Data"): TreemapNode {
  const t = text.trim();
  if (t.startsWith("{") || t.startsWith("[")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(t);
    } catch (e) {
      throw new Error(`Invalid JSON: ${(e as Error).message}`);
    }
    if (Array.isArray(parsed)) parsed = { name: rootName, children: parsed };
    return validate(parsed);
  }
  return parseCsv(t, rootName);
}
