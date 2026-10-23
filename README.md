# Treemap

A zoomable treemap for React, with no chart library.

- **Squarified layout:** tiles stay close to square so labels are readable, instead of thin slivers.
- **Two levels at once:** each group shows its children inside it.
- **Drill down:** click a group to zoom in. Use the breadcrumb or press <kbd>Esc</kbd> to go back.
- **Hover details:** the tooltip shows the full path, the value and its share of the total.
- **Responsive:** fills its container's width and redraws on resize.
- **Accessible:** tiles are focusable buttons with labels, and <kbd>Enter</kbd> opens a group.
- **Light and dark** themes follow the system setting.
- **Bring your own data:** paste any JSON tree on the demo page.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
```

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

<Treemap data={data} height={520} formatValue={(v) => `$${v}k`} />;
```

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `data` | `TreemapNode` | — | `{ name, value? , children? }`. Leaves need a `value`. |
| `height` | `number` | `560` | Height in px. The width always fills the container. |
| `formatValue` | `(v: number) => string` | `toLocaleString` | How values are shown in labels and tooltips. |

## How it's built

| File | What it does |
| --- | --- |
| `src/lib/squarify.ts` | The layout: the squarified algorithm (Bruls, Huizing & van Wijk) as a pure function |
| `src/components/Treemap.tsx` | The SVG component: drill-down, tooltip, keyboard handling and resize |
| `src/data/samples.ts` | Demo datasets |
| `src/pages/index.tsx` | Demo page with a dataset switcher and a JSON editor |

Built with Next.js, React 19, TypeScript and Tailwind CSS.
