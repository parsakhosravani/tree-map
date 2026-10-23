import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { squarify, totalOf, type LaidOutNode, type TreemapNode } from "../lib/squarify";

export type { TreemapNode };

interface TreemapProps {
  data: TreemapNode;
  /** Height in px; width always fills the container. */
  height?: number;
  formatValue?: (v: number) => string;
}

const PALETTE = [
  "#4f6bed", "#e8743b", "#19a979", "#d64f8e", "#945ecf",
  "#13a4b4", "#c9a227", "#6c8893", "#ee6868", "#2f6497",
];

const HEADER = 22; // px reserved for a group's title inside its tile
const GAP = 2;

interface Hover {
  path: string[];
  value: number;
  share: number;
  x: number;
  y: number;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

export default function Treemap({
  data,
  height = 560,
  formatValue = (v) => v.toLocaleString(),
}: TreemapProps) {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const [path, setPath] = useState<TreemapNode[]>([data]);
  const [hover, setHover] = useState<Hover | null>(null);

  // Reset the drill-down if new data comes in
  useEffect(() => setPath([data]), [data]);

  const focus = path[path.length - 1];
  const focusTotal = totalOf(focus);
  const rootTotal = totalOf(data);

  // Colour comes from the top-level branch a tile belongs to
  const colorOf = useMemo(() => {
    const map = new Map<TreemapNode, string>();
    (data.children ?? []).forEach((branch, i) => {
      const color = PALETTE[i % PALETTE.length];
      const walk = (n: TreemapNode) => {
        map.set(n, color);
        n.children?.forEach(walk);
      };
      walk(branch);
    });
    return (n: TreemapNode) => map.get(n) ?? PALETTE[0];
  }, [data]);

  const tiles = useMemo(
    () => (width > 0 ? squarify(focus, { x: 0, y: 0, w: width, h: height }) : []),
    [focus, width, height]
  );

  const drill = useCallback((node: TreemapNode) => {
    if (node.children?.length) {
      setPath((p) => [...p, node]);
      setHover(null);
    }
  }, []);

  const up = useCallback((depth?: number) => {
    setPath((p) => (p.length > 1 ? p.slice(0, depth ?? p.length - 1) : p));
    setHover(null);
  }, []);

  const showTip = (e: MouseEvent, node: TreemapNode, total: number, parents: string[]) => {
    const box = wrapRef.current?.getBoundingClientRect();
    if (!box) return;
    setHover({
      path: [...parents, node.name],
      value: total,
      share: rootTotal ? total / rootTotal : 0,
      x: e.clientX - box.left,
      y: e.clientY - box.top,
    });
  };

  const renderLeaves = (group: LaidOutNode, parents: string[]) => {
    const inner = {
      x: group.x + GAP,
      y: group.y + HEADER,
      w: group.w - GAP * 2,
      h: group.h - HEADER - GAP,
    };
    if (inner.w < 20 || inner.h < 16) return null;
    return squarify(group.node, inner).map((leaf) => (
      <g key={leaf.node.name}>
        <rect
          x={leaf.x + 1}
          y={leaf.y + 1}
          width={Math.max(0, leaf.w - 2)}
          height={Math.max(0, leaf.h - 2)}
          rx={3}
          fill="rgba(255,255,255,0.14)"
          onMouseMove={(e) => {
            e.stopPropagation();
            showTip(e, leaf.node, leaf.total, [...parents, group.node.name]);
          }}
        />
        {leaf.w > 56 && leaf.h > 30 && (
          <text x={leaf.x + 7} y={leaf.y + 18} className="tm-leaf-label">
            {fit(leaf.node.name, leaf.w - 12, 11)}
          </text>
        )}
      </g>
    ));
  };

  const parentNames = path.slice(1).map((n) => n.name);

  return (
    <div className="tm">
      <nav className="tm-crumbs" aria-label="Treemap location">
        {path.map((n, i) => (
          <span key={i}>
            {i > 0 && <span className="tm-sep">/</span>}
            {i < path.length - 1 ? (
              <button onClick={() => up(i + 1)}>{n.name}</button>
            ) : (
              <strong>{n.name}</strong>
            )}
          </span>
        ))}
        <span className="tm-total">{formatValue(focusTotal)}</span>
      </nav>

      <div
        ref={wrapRef}
        className="tm-canvas"
        style={{ height }}
        onMouseLeave={() => setHover(null)}
        onKeyDown={(e) => e.key === "Escape" && up()}
      >
        {width > 0 && (
          <svg width={width} height={height} role="group" aria-label={`Treemap of ${focus.name}`}>
            {tiles.map((t) => {
              const hasKids = !!t.node.children?.length;
              const color = colorOf(t.node);
              return (
                <g
                  key={`${focus.name}/${t.node.name}`}
                  className={`tm-tile${hasKids ? " tm-drillable" : ""}`}
                  tabIndex={0}
                  role="button"
                  aria-label={`${t.node.name}: ${formatValue(t.total)}${hasKids ? ", press Enter to open" : ""}`}
                  onClick={() => drill(t.node)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      drill(t.node);
                    }
                  }}
                  onMouseMove={(e) => showTip(e, t.node, t.total, parentNames)}
                >
                  <rect
                    x={t.x + 1}
                    y={t.y + 1}
                    width={Math.max(0, t.w - 2)}
                    height={Math.max(0, t.h - 2)}
                    rx={6}
                    fill={color}
                  />
                  {t.w > 48 && t.h > 20 && (
                    <text x={t.x + 9} y={t.y + 16} className="tm-label">
                      {fit(t.node.name, t.w - 70, 13)}
                      <tspan className="tm-value" dx={6}>
                        {formatValue(t.total)}
                      </tspan>
                    </text>
                  )}
                  {hasKids && renderLeaves(t, parentNames)}
                </g>
              );
            })}
          </svg>
        )}

        {hover && (
          <div
            className="tm-tip"
            style={{
              left: Math.min(hover.x + 14, Math.max(0, width - 220)),
              top: hover.y + 14,
            }}
          >
            <div className="tm-tip-path">{hover.path.join(" › ")}</div>
            <div className="tm-tip-value">
              {formatValue(hover.value)}
              <span> · {(hover.share * 100).toFixed(1)}% of total</span>
            </div>
          </div>
        )}
      </div>

      <p className="tm-hint">
        Click a group to zoom in · use the path above or press Esc to go back
      </p>
    </div>
  );
}

/** Truncate a label so it fits roughly within `maxWidth` px. */
function fit(label: string, maxWidth: number, fontSize: number): string {
  const maxChars = Math.floor(maxWidth / (fontSize * 0.58));
  if (maxChars <= 1) return "";
  return label.length > maxChars ? label.slice(0, maxChars - 1) + "…" : label;
}
