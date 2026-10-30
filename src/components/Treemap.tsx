import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { squarify, totalOf, type LaidOutNode, type Rect, type TreemapNode } from "../lib/squarify";
import { PALETTE, textOn, tileColor } from "../lib/color";
import { exportPng, exportSvg } from "../lib/export";

export type { TreemapNode };

interface TreemapProps {
  data: TreemapNode;
  /** Height in px. When omitted the chart keeps a 16:10 ratio between 340 and 620px. */
  height?: number;
  formatValue?: (v: number) => string;
  /** Highlight tiles whose name (or a descendant's name) contains this text. */
  highlight?: string;
  /** Names from the root down to the zoomed-in node. Pass with `onPathChange` to control it. */
  path?: string[];
  onPathChange?: (path: string[]) => void;
}

const HEADER = 22; // px reserved for a group's title inside its tile
const GAP = 2;
const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

interface Hover {
  path: string[];
  value: number;
  ofParent: number;
  ofRoot: number;
  children: number;
  x: number;
  y: number;
}

type Zoom = { kind: "in"; from: Rect; keyboard: boolean } | { kind: "out"; child: TreemapNode; keyboard: boolean };

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) =>
      setSize({ w: Math.floor(entry.contentRect.width), h: Math.floor(entry.contentRect.height) })
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Follow `names` down from the root, stopping at the first name that doesn't exist. */
function resolve(root: TreemapNode, names: string[]): TreemapNode[] {
  const out = [root];
  for (const name of names) {
    const next = out[out.length - 1].children?.find((c) => c.name === name && c.children?.length);
    if (!next) break;
    out.push(next);
  }
  return out;
}

/** Nodes that match `query` themselves, and nodes with a matching descendant. */
function findMatches(root: TreemapNode, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const direct = new Set<TreemapNode>();
  const within = new Set<TreemapNode>();
  const walk = (n: TreemapNode): boolean => {
    let hit = n.name.toLowerCase().includes(q);
    if (hit) direct.add(n);
    for (const c of n.children ?? []) if (walk(c)) hit = true;
    if (hit) within.add(n);
    return hit;
  };
  walk(root);
  return { direct, within };
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Treemap({
  data,
  height,
  formatValue = (v) => v.toLocaleString(),
  highlight = "",
  path: controlledPath,
  onPathChange,
}: TreemapProps) {
  const [wrapRef, size] = useSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const layerRef = useRef<SVGGElement>(null);
  const zoomRef = useRef<Zoom | null>(null);
  const [hover, setHover] = useState<Hover | null>(null);

  // Uncontrolled drill-down state, reset whenever new data comes in
  const [innerPath, setInnerPath] = useState<string[]>([]);
  const [prevData, setPrevData] = useState(data);
  if (prevData !== data) {
    setPrevData(data);
    setInnerPath([]);
  }

  const names = controlledPath ?? innerPath;
  const path = useMemo(() => resolve(data, names), [data, names]);
  const focus = path[path.length - 1];
  const focusTotal = totalOf(focus);
  const rootTotal = totalOf(data);

  const setPath = useCallback(
    (next: TreemapNode[]) => {
      const n = next.slice(1).map((p) => p.name);
      if (controlledPath === undefined) setInnerPath(n);
      onPathChange?.(n);
      setHover(null);
    },
    [controlledPath, onPathChange]
  );

  const { w: width, h: measuredHeight } = size;
  const chartHeight = height ?? measuredHeight;

  const tiles = useMemo(
    () => (width > 0 && chartHeight > 0 ? squarify(focus, { x: 0, y: 0, w: width, h: chartHeight }) : []),
    [focus, width, chartHeight]
  );

  // Base hue of the current view: none at the root, else the top-level branch's colour
  const base = useMemo(() => {
    if (path.length < 2) return null;
    const branches = squarify(data, { x: 0, y: 0, w: 1, h: 1 });
    const i = branches.findIndex((b) => b.node === path[1]);
    return PALETTE[Math.max(0, i) % PALETTE.length];
  }, [data, path]);

  const matches = useMemo(() => findMatches(data, highlight), [data, highlight]);

  // Animate the zoom and move keyboard focus once the new view has rendered
  useLayoutEffect(() => {
    const zoom = zoomRef.current;
    zoomRef.current = null;
    const layer = layerRef.current;
    if (!zoom || !layer || !width || !chartHeight) return;

    const tileEls = layer.querySelectorAll<SVGGElement>(":scope > .tm-tile");
    let from: string | null = null;
    if (zoom.kind === "in") {
      const r = zoom.from;
      from = `translate(${r.x}px, ${r.y}px) scale(${r.w / width}, ${r.h / chartHeight})`;
      if (zoom.keyboard) tileEls[0]?.focus();
    } else {
      const i = tiles.findIndex((t) => t.node === zoom.child);
      const r = tiles[i];
      if (r) from = `scale(${width / r.w}, ${chartHeight / r.h}) translate(${-r.x}px, ${-r.y}px)`;
      if (zoom.keyboard) tileEls[Math.max(0, i)]?.focus();
    }
    if (from && !prefersReducedMotion() && layer.animate) {
      layer.animate(
        [
          { transform: from, opacity: 0.4 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 380, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" }
      );
    }
  }, [focus, tiles, width, chartHeight]);

  const drill = (t: LaidOutNode, keyboard = false) => {
    if (!t.node.children?.length) return;
    zoomRef.current = { kind: "in", from: t, keyboard };
    setPath([...path, t.node]);
  };

  const up = (depth = path.length - 1, keyboard = false) => {
    if (path.length < 2 || depth >= path.length) return;
    zoomRef.current = { kind: "out", child: path[depth], keyboard };
    setPath(path.slice(0, depth));
  };

  const showTip = (
    e: PointerEvent,
    node: TreemapNode,
    total: number,
    parentTotal: number,
    parents: string[]
  ) => {
    const box = wrapRef.current?.getBoundingClientRect();
    if (!box) return;
    setHover({
      path: [...parents, node.name],
      value: total,
      ofParent: parentTotal ? total / parentTotal : 0,
      ofRoot: rootTotal ? total / rootTotal : 0,
      children: node.children?.length ?? 0,
      x: e.clientX - box.left,
      y: e.clientY - box.top,
    });
  };

  const dimmed = (n: TreemapNode) => (matches ? !matches.within.has(n) : false);

  const renderLeaves = (group: LaidOutNode, parents: string[], ink: string) => {
    const inner = {
      x: group.x + GAP,
      y: group.y + HEADER,
      w: group.w - GAP * 2,
      h: group.h - HEADER - GAP,
    };
    if (inner.w < 20 || inner.h < 16) return null;
    return squarify(group.node, inner).map((leaf, i) => (
      <g
        key={i}
        opacity={dimmed(leaf.node) ? 0.35 : 1}
        onPointerMove={(e) => {
          e.stopPropagation();
          showTip(e, leaf.node, leaf.total, group.total, [...parents, group.node.name]);
        }}
      >
        <rect
          x={leaf.x + 1}
          y={leaf.y + 1}
          width={Math.max(0, leaf.w - 2)}
          height={Math.max(0, leaf.h - 2)}
          rx={3}
          fill={ink === "#ffffff" ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.09)"}
          stroke={matches?.direct.has(leaf.node) ? ink : "none"}
          strokeWidth={2}
        />
        {leaf.w > 56 && leaf.h > 30 && (
          <text
            x={leaf.x + 7}
            y={leaf.y + 18}
            fill={ink}
            fillOpacity={0.92}
            fontSize={11}
            fontFamily={FONT}
            pointerEvents="none"
          >
            {fit(leaf.node.name, leaf.w - 12, 11)}
          </text>
        )}
      </g>
    ));
  };

  const parentNames = path.slice(1).map((n) => n.name);

  const onCanvasKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" || e.key === "Backspace") {
      e.preventDefault();
      up(undefined, true);
    }
  };

  const background = () =>
    (wrapRef.current && getComputedStyle(wrapRef.current).backgroundColor) || "#ffffff";

  const tipLeft = hover && hover.x > width - 240;
  const tipUp = hover && hover.y > chartHeight - 90;

  return (
    <div className="tm">
      <div className="tm-bar">
        <nav className="tm-crumbs" aria-label="Treemap location">
          {path.length > 1 && (
            <button className="tm-up" onClick={() => up()} aria-label="Zoom out one level" title="Zoom out (Esc)">
              ←
            </button>
          )}
          {path.map((n, i) => (
            <span key={i} className="tm-crumb">
              {i > 0 && <span className="tm-sep">/</span>}
              {i < path.length - 1 ? (
                <button onClick={() => up(i + 1)}>{n.name}</button>
              ) : (
                <strong aria-current="location">{n.name}</strong>
              )}
            </span>
          ))}
        </nav>
        <span className="tm-total">{formatValue(focusTotal)}</span>
        <div className="tm-actions">
          <button
            onClick={() => svgRef.current && exportSvg(svgRef.current, focus.name, background())}
            title="Download as SVG"
          >
            SVG
          </button>
          <button
            onClick={() => svgRef.current && exportPng(svgRef.current, focus.name, background())}
            title="Download as PNG"
          >
            PNG
          </button>
        </div>
      </div>

      <div
        ref={wrapRef}
        className={`tm-canvas${height === undefined ? " tm-auto" : ""}`}
        style={height === undefined ? undefined : { height }}
        onPointerLeave={() => setHover(null)}
        onKeyDown={onCanvasKey}
        onContextMenu={(e) => {
          if (path.length > 1) {
            e.preventDefault();
            up();
          }
        }}
      >
        {width > 0 && chartHeight > 0 && (
          <svg
            ref={svgRef}
            width={width}
            height={chartHeight}
            viewBox={`0 0 ${width} ${chartHeight}`}
            role="group"
            aria-label={`Treemap of ${focus.name}`}
            fontFamily={FONT}
          >
            <g ref={layerRef} className="tm-layer">
              {tiles.map((t, i) => {
                const hasKids = !!t.node.children?.length;
                const color = tileColor(base, i);
                const ink = textOn(color);
                const showValue = t.w > 120;
                return (
                  <g
                    key={`${path.length}/${i}/${t.node.name}`}
                    className={`tm-tile${hasKids ? " tm-drillable" : ""}`}
                    tabIndex={0}
                    role={hasKids ? "button" : "img"}
                    opacity={dimmed(t.node) ? 0.3 : 1}
                    aria-label={`${t.node.name}: ${formatValue(t.total)}, ${pct(t.total / focusTotal)}${
                      hasKids ? ". Press Enter to zoom in" : ""
                    }`}
                    onClick={() => drill(t)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        drill(t, true);
                      }
                    }}
                    onPointerMove={(e) => showTip(e, t.node, t.total, focusTotal, parentNames)}
                    onPointerDown={(e) => showTip(e, t.node, t.total, focusTotal, parentNames)}
                  >
                    <rect
                      x={t.x + 1}
                      y={t.y + 1}
                      width={Math.max(0, t.w - 2)}
                      height={Math.max(0, t.h - 2)}
                      rx={6}
                      fill={color}
                      stroke={matches?.direct.has(t.node) ? ink : "none"}
                      strokeWidth={matches?.direct.has(t.node) ? 3 : 0}
                    />
                    {t.w > 40 && t.h > 20 && (
                      <text
                        x={t.x + 9}
                        y={t.y + 16}
                        fill={ink}
                        fontSize={13}
                        fontWeight={600}
                        pointerEvents="none"
                      >
                        {fit(t.node.name, t.w - (showValue ? 80 : 16), 13)}
                        {showValue && (
                          <tspan dx={6} fontWeight={400} fillOpacity={0.78}>
                            {formatValue(t.total)}
                          </tspan>
                        )}
                      </text>
                    )}
                    {hasKids && renderLeaves(t, parentNames, ink)}
                  </g>
                );
              })}
            </g>
          </svg>
        )}

        {hover && (
          <div
            className="tm-tip"
            role="status"
            style={{
              left: tipLeft ? hover.x - 14 : hover.x + 14,
              top: tipUp ? hover.y - 14 : hover.y + 14,
              transform: `translate(${tipLeft ? "-100%" : "0"}, ${tipUp ? "-100%" : "0"})`,
            }}
          >
            <div className="tm-tip-path">{hover.path.join(" › ")}</div>
            <div className="tm-tip-value">{formatValue(hover.value)}</div>
            <div className="tm-tip-meta">
              {pct(hover.ofParent)} of {hover.path.length > 1 ? hover.path[hover.path.length - 2] : focus.name}
              {path.length > 1 && <> · {pct(hover.ofRoot)} of total</>}
              {hover.children > 0 && <> · {hover.children} items</>}
            </div>
          </div>
        )}
      </div>

      <p className="tm-hint">
        Click a group to zoom in · Esc, right-click or the path above to zoom out · Tab and Enter work too
      </p>
    </div>
  );
}

function pct(share: number) {
  if (!Number.isFinite(share)) return "0%";
  const p = share * 100;
  return `${p < 1 && p > 0 ? p.toFixed(2) : p.toFixed(1)}%`;
}

/** Truncate a label so it fits roughly within `maxWidth` px. */
function fit(label: string, maxWidth: number, fontSize: number): string {
  const maxChars = Math.floor(maxWidth / (fontSize * 0.58));
  if (maxChars <= 1) return "";
  return label.length > maxChars ? label.slice(0, maxChars - 1) + "…" : label;
}
