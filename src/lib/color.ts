export const PALETTE = [
  "#4f6bed", "#e8743b", "#19a979", "#d64f8e", "#945ecf",
  "#13a4b4", "#c9a227", "#6c8893", "#ee6868", "#2f6497",
];

function toRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: number[]): string {
  return "#" + [r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("");
}

/** Mix towards white (amount > 0) or black (amount < 0). `amount` is in [-1, 1]. */
export function adjust(hex: string, amount: number): string {
  const target = amount > 0 ? 255 : 0;
  const t = Math.min(1, Math.abs(amount));
  return toHex(toRgb(hex).map((c) => c + (target - c) * t));
}

/** WCAG relative luminance. */
function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const DARK_TEXT = "#14161a";

/** Pick white or near-black text, whichever has more contrast on `bg`. */
export function textOn(bg: string): string {
  const l = luminance(bg);
  const onWhite = 1.05 / (l + 0.05);
  const onDark = (l + 0.05) / (luminance(DARK_TEXT) + 0.05);
  return onWhite >= onDark ? "#ffffff" : DARK_TEXT;
}

/**
 * Colour for the i-th tile of a view. At the root each branch gets its own hue;
 * inside a branch the siblings get alternating shades of that branch's hue so
 * neighbours stay distinguishable.
 */
export function tileColor(base: string | null, i: number): string {
  if (base === null) return PALETTE[i % PALETTE.length];
  const steps = [0, -0.28, 0.24, -0.45, 0.42];
  return adjust(base, steps[i % steps.length]);
}
