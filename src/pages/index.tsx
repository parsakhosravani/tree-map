import { useState } from "react";
import Treemap, { type TreemapNode } from "../components/Treemap";
import { samples } from "../data/samples";

type SampleName = keyof typeof samples;
const names = Object.keys(samples) as SampleName[];

function isNode(v: unknown): v is TreemapNode {
  if (!v || typeof v !== "object") return false;
  const n = v as TreemapNode;
  if (typeof n.name !== "string") return false;
  if (n.children !== undefined) return Array.isArray(n.children) && n.children.every(isNode);
  return typeof n.value === "number";
}

export default function Home() {
  const [selected, setSelected] = useState<SampleName | "Custom">(names[0]);
  const [custom, setCustom] = useState<TreemapNode | null>(null);
  const [json, setJson] = useState(() => JSON.stringify(samples[names[0]], null, 2));
  const [error, setError] = useState<string | null>(null);

  const data = selected === "Custom" && custom ? custom : samples[selected as SampleName];

  const applyJson = () => {
    try {
      const parsed = JSON.parse(json);
      if (!isNode(parsed)) {
        setError('Each node needs a "name" and either "children" or a numeric "value".');
        return;
      }
      setCustom(parsed);
      setSelected("Custom");
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Treemap</h1>
        <p className="mt-2 max-w-2xl text-[15px]" style={{ color: "var(--muted)" }}>
          A zoomable treemap for React with a squarified layout, keyboard support and no chart
          library. Hover a tile for details and click a group to drill in.
        </p>
      </header>

      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Dataset">
        {[...names, ...(custom ? (["Custom"] as const) : [])].map((n) => (
          <button
            key={n}
            role="tab"
            aria-selected={selected === n}
            onClick={() => setSelected(n)}
            className="rounded-full border px-3 py-1 text-sm"
            style={{
              borderColor: selected === n ? "var(--accent)" : "var(--line)",
              color: selected === n ? "var(--accent)" : "inherit",
            }}
          >
            {n}
          </button>
        ))}
      </div>

      <Treemap data={data} height={520} />

      <details className="mt-8">
        <summary className="cursor-pointer text-sm font-medium">Try your own data (JSON)</summary>
        <textarea
          value={json}
          onChange={(e) => setJson(e.target.value)}
          spellCheck={false}
          className="mt-3 h-64 w-full rounded-lg border p-3 font-mono text-xs"
          style={{ background: "var(--surface)", borderColor: "var(--line)" }}
          aria-label="Treemap JSON"
        />
        <div className="mt-2 flex items-center gap-3">
          <button
            onClick={applyJson}
            className="rounded-md px-3 py-1.5 text-sm font-medium text-white"
            style={{ background: "var(--accent)" }}
          >
            Render
          </button>
          {error && (
            <span role="alert" className="text-sm text-red-500">
              {error}
            </span>
          )}
        </div>
      </details>
    </main>
  );
}
