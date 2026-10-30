import { useCallback, useMemo, useRef, useState, useSyncExternalStore, type DragEvent } from "react";
import Treemap, { type TreemapNode } from "../components/Treemap";
import { samples } from "../data/samples";
import { parseData } from "../lib/parse";

const REPO = "https://github.com/parsakhosravani/tree-map";

const CSV_EXAMPLE = `Team,Area,Cost
Engineering,Web,30
Engineering,Mobile,20
Engineering,Infra,25
Design,Product,14
Design,Brand,6
Marketing,Ads,22
Marketing,Events,9`;

// The URL hash holds the dataset and the zoom path, e.g. #bundle/next.
// It's the single source of truth, so links are shareable and Back zooms out.
function subscribe(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}
const readHash = () => window.location.hash;
const serverHash = () => "";

function parseHash(hash: string) {
  const [id = "", ...rest] = hash.replace(/^#/, "").split("/").map(safeDecode);
  return { id, path: rest.filter(Boolean) };
}

function safeDecode(s: string) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function writeHash(id: string, path: string[]) {
  const next = "#" + [id, ...path].map(encodeURIComponent).join("/");
  if (next !== window.location.hash) window.location.hash = next;
}

function countMatches(node: TreemapNode, q: string): number {
  if (!q) return 0;
  const self = node.name.toLowerCase().includes(q) ? 1 : 0;
  return self + (node.children ?? []).reduce((s, c) => s + countMatches(c, q), 0);
}

export default function Home() {
  const hash = useSyncExternalStore(subscribe, readHash, serverHash);
  const [custom, setCustom] = useState<TreemapNode | null>(null);
  const [text, setText] = useState(CSV_EXAMPLE);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { id, path } = useMemo(() => parseHash(hash), [hash]);
  const sample = samples.find((s) => s.id === id);
  const isCustom = id === "custom" && custom !== null;
  const current = isCustom ? null : (sample ?? samples[0]);
  const data = isCustom ? custom : current!.data;
  const datasetId = isCustom ? "custom" : current!.id;

  const onPathChange = useCallback((p: string[]) => writeHash(datasetId, p), [datasetId]);

  const q = query.trim().toLowerCase();
  const matches = useMemo(() => countMatches(data, q), [data, q]);

  const render = (source: string, name = "Your data") => {
    try {
      setCustom(parseData(source, name));
      setError(null);
      writeHash("custom", []);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const loadFile = async (file: File) => {
    const content = await file.text();
    setText(content);
    render(content, file.name.replace(/\.(json|csv|tsv|txt)$/i, ""));
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) loadFile(file);
  };

  const tabs = [
    ...samples.map((s) => ({ id: s.id, label: s.label })),
    ...(custom ? [{ id: "custom", label: "Your data" }] : []),
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Treemap</h1>
          <p className="mt-2 max-w-2xl text-[15px] text-muted">
            A zoomable, squarified treemap for React with no chart library. Hover a tile for
            details, click a group to drill in, and drop in your own JSON or CSV.
          </p>
        </div>
        <a
          href={REPO}
          className="rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:border-muted"
        >
          View on GitHub
        </a>
      </header>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Dataset">
          {tabs.map((t) => (
            <button
              key={t.id}
              aria-pressed={datasetId === t.id}
              onClick={() => writeHash(t.id, [])}
              className={`rounded-full border px-3 py-1 text-sm ${
                datasetId === t.id ? "border-accent text-accent" : "border-line"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <label className="relative flex items-center">
          <span className="sr-only">Highlight tiles by name</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Highlight…"
            className="w-48 rounded-md border border-line bg-surface px-3 py-1.5 text-sm"
          />
          {q && (
            <span className="ml-2 text-xs text-muted" aria-live="polite">
              {matches} {matches === 1 ? "match" : "matches"}
            </span>
          )}
        </label>
      </div>

      <Treemap
        data={data}
        formatValue={current?.format}
        highlight={query}
        path={path}
        onPathChange={onPathChange}
      />

      <section className="mt-10" aria-labelledby="own-data">
        <h2 id="own-data" className="text-lg font-semibold">
          Use your own data
        </h2>
        <p className="mt-1 text-sm text-muted">
          Paste or drop a file. CSV rows are a path then a number (<code>Group,Item,42</code> or{" "}
          <code>Group/Item,42</code>); JSON is a tree of <code>{"{ name, value }"}</code> or{" "}
          <code>{"{ name, children }"}</code>.
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          spellCheck={false}
          className={`mt-3 h-56 w-full rounded-lg border bg-surface p-3 font-mono text-xs ${
            dragging ? "border-accent" : "border-line"
          }`}
          aria-label="Treemap data as CSV or JSON"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            onClick={() => render(text)}
            className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white dark:text-black"
          >
            Render
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="rounded-md border border-line bg-surface px-3 py-1.5 text-sm"
          >
            Open file…
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,.csv,.tsv,.txt,application/json,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) loadFile(file);
              e.target.value = "";
            }}
          />
          <button
            onClick={() => setText(JSON.stringify(data, null, 2))}
            className="rounded-md border border-line bg-surface px-3 py-1.5 text-sm"
          >
            Edit current as JSON
          </button>
          {error && (
            <span role="alert" className="text-sm text-red-500">
              {error}
            </span>
          )}
        </div>
      </section>

      <footer className="mt-14 border-t border-line pt-6 text-sm text-muted">
        Built with Next.js and React. Layout:{" "}
        <a className="underline" href="https://www.win.tue.nl/~vanwijk/stm.pdf">
          squarified treemaps
        </a>{" "}
        (Bruls, Huizing &amp; van Wijk). <a className="underline" href={REPO}>Source on GitHub</a>.
      </footer>
    </main>
  );
}
