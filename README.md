# Treemap

A zoomable treemap for React, with no chart library.

- **Squarified layout:** tiles stay close to square so labels are readable, instead of thin slivers.
- **Two levels at once:** each group shows its children inside it.
- **Animated drill-down:** click a group to zoom into it. Use the breadcrumb, the ← button, right-click or <kbd>Esc</kbd> to zoom out.
- **Shareable views:** the demo keeps the dataset and zoom path in the URL (`#bundle/next`), so links open where you left off and the browser's Back button zooms out.
- **Search:** highlight every tile whose name matches, and dim the rest.
- **Hover details:** the tooltip shows the full path, the value and its share of the parent and of the total. Tap works on touch screens.
- **Readable colours:** each branch gets its own hue, siblings inside it get distinct shades, and label colour is picked for contrast.
- **Export:** download the current view as SVG or PNG.
- **Bring your own data:** paste, open or drag in JSON or CSV.
- **Accessible:** tiles are focusable with labels, <kbd>Enter</kbd> zooms in, focus follows the zoom, and motion respects `prefers-reduced-motion`.
- **Responsive, light and dark.**

## Run it

```bash
bun install
bun run dev     # http://localhost:3000
bun run check   # typecheck, lint and tests
bun run build   # production build
```

npm works too (`npm install && npm run dev`); the tests need [Bun](https://bun.sh).

## Use the component

```tsx
import Treemap, { type TreemapNode } from "./components/Treemap";

const data: TreemapNode = {
  name: "Budget",
  children: [
    { name: "Engineering", children: [{ name: "Web", value: 30 }, { name: "Mobile", value: 20 }] },
    { name: "Marketing", value: 25 },
  ],
};

<Treemap data={data} formatValue={(v) => `$${v}k`} />;
```

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `data` | `TreemapNode` | — | `{ name, value?, children? }`. Leaves need a `value`. |
| `height` | `number` | responsive | Height in px. When omitted the chart keeps a 16:10 ratio (340–620px). The width always fills the container. |
| `formatValue` | `(v: number) => string` | `toLocaleString` | How values are shown in labels and tooltips. |
| `highlight` | `string` | `""` | Highlights tiles whose name, or a descendant's name, contains this text. |
| `path` / `onPathChange` | `string[]` / `(path: string[]) => void` | — | The zoom path as names below the root. Pass `path` to control it, e.g. to sync it with the URL. |

## Data formats

**JSON:** a node, or an array of nodes that becomes the root's children.

**CSV / TSV:** each row is a path followed by a number. A header row is detected and skipped, repeated paths are summed.

```csv
Team,Area,Cost
Engineering,Web,30
Engineering,Mobile,20
Design/Brand,6
```

## How it's built

| File | What it does |
| --- | --- |
| `src/lib/squarify.ts` | The layout: the squarified algorithm (Bruls, Huizing & van Wijk) as a pure function |
| `src/lib/parse.ts` | JSON validation with helpful errors, and the CSV-to-tree parser |
| `src/lib/color.ts` | Palette, sibling shades and contrast-aware label colour |
| `src/lib/export.ts` | SVG and PNG download |
| `src/components/Treemap.tsx` | The SVG component: drill-down and zoom animation, tooltip, search, keyboard and resize |
| `src/data/samples.ts` | Demo datasets |
| `src/pages/index.tsx` | Demo page: dataset switcher, URL sync, search and data import |

Built with Next.js 16, React 19, TypeScript and Tailwind CSS.
