import { describe, expect, test } from "bun:test";
import { squarify, totalOf, type TreemapNode } from "./squarify";
import { parseCsv, parseData } from "./parse";
import { textOn } from "./color";

const tree: TreemapNode = {
  name: "root",
  children: [
    { name: "a", value: 6 },
    { name: "b", value: 6 },
    { name: "c", children: [{ name: "c1", value: 3 }, { name: "c2", value: 1 }] },
    { name: "d", value: 2 },
    { name: "e", value: 1 },
    { name: "empty", value: 0 },
  ],
};

describe("squarify", () => {
  const rect = { x: 10, y: 20, w: 600, h: 400 };
  const tiles = squarify(tree, rect);

  test("drops zero-sized children and sorts by size", () => {
    expect(tiles.map((t) => t.node.name)).toEqual(["a", "b", "c", "d", "e"]);
  });

  test("tile areas are proportional and fill the rect", () => {
    const total = totalOf(tree);
    const area = rect.w * rect.h;
    let sum = 0;
    for (const t of tiles) {
      expect(t.w * t.h).toBeCloseTo((t.total / total) * area, 6);
      sum += t.w * t.h;
    }
    expect(sum).toBeCloseTo(area, 6);
  });

  test("tiles stay inside the rect", () => {
    for (const t of tiles) {
      expect(t.x).toBeGreaterThanOrEqual(rect.x - 1e-9);
      expect(t.y).toBeGreaterThanOrEqual(rect.y - 1e-9);
      expect(t.x + t.w).toBeLessThanOrEqual(rect.x + rect.w + 1e-9);
      expect(t.y + t.h).toBeLessThanOrEqual(rect.y + rect.h + 1e-9);
    }
  });

  test("returns nothing for empty input", () => {
    expect(squarify({ name: "x" }, rect)).toEqual([]);
    expect(squarify(tree, { x: 0, y: 0, w: 0, h: 100 })).toEqual([]);
  });

  test("negative values count as zero", () => {
    expect(totalOf({ name: "x", children: [{ name: "a", value: -5 }, { name: "b", value: 2 }] })).toBe(2);
  });
});

describe("parseCsv", () => {
  test("builds nested groups, skips the header and sums repeats", () => {
    const root = parseCsv("Team,Area,Cost\nEng,Web,30\nEng,Web,5\nEng,Mobile,20\nDesign,10", "Org");
    expect(root).toEqual({
      name: "Org",
      children: [
        { name: "Eng", children: [{ name: "Web", value: 35 }, { name: "Mobile", value: 20 }] },
        { name: "Design", value: 10 },
      ],
    });
  });

  test("accepts slash paths, quotes, tabs and formatted numbers", () => {
    expect(parseCsv('"A, Inc"/x,"1,200"\n"A, Inc/y",$3')).toEqual({
      name: "Data",
      children: [{ name: "A, Inc", children: [{ name: "x", value: 1200 }, { name: "y", value: 3 }] }],
    });
    expect(parseCsv("a\tb\t2")).toEqual({ name: "Data", children: [{ name: "a", children: [{ name: "b", value: 2 }] }] });
  });

  test("keeps a value given for a path that later gets children", () => {
    const root = parseCsv("a,5\na,b,2");
    expect(totalOf(root)).toBe(7);
  });

  test("reports the bad line", () => {
    expect(() => parseCsv("a,1\nb,oops")).toThrow("Line 2");
  });
});

describe("parseData", () => {
  test("wraps a JSON array in a root node", () => {
    expect(parseData('[{"name":"a","value":1}]', "R")).toEqual({ name: "R", children: [{ name: "a", value: 1 }] });
  });

  test("points at the invalid node", () => {
    expect(() => parseData('{"name":"r","children":[{"name":"a"}]}')).toThrow("root.children[0]");
  });
});

describe("textOn", () => {
  test("picks readable text colours", () => {
    expect(textOn("#ffffff")).not.toBe("#ffffff");
    expect(textOn("#000000")).toBe("#ffffff");
    expect(textOn("#2f6497")).toBe("#ffffff");
  });
});
