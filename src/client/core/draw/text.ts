/** The small pieces the floor's drawing is made of: rounded boxes, pills of text, text cut to fit. */

export const INK = '#2b2d42';
export const PAPER = '#fffaf3';
export const FONT = "'Nunito', ui-rounded, 'SF Pro Rounded', system-ui, -apple-system, sans-serif";

export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

/** A box with the office's ink outline, filled `fill`. */
export function box(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, line = 2, stroke = INK) {
  roundRect(g, x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
  if (line > 0) {
    g.lineWidth = line;
    g.strokeStyle = stroke;
    g.stroke();
  }
}

/** `text` cut to fit `max` pixels wide in the font set, with an ellipsis when it was longer. */
export function fit(g: CanvasRenderingContext2D, text: string, max: number): string {
  if (g.measureText(text).width <= max) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (g.measureText(`${text.slice(0, mid)}…`).width <= max) lo = mid;
    else hi = mid - 1;
  }
  return lo ? `${text.slice(0, lo)}…` : '';
}

export interface PillStyle {
  bg?: string;
  fg?: string;
  size?: number;
  weight?: number;
  /** Where (x, y) is on the pill: its middle, or its top middle. */
  anchor?: 'center' | 'top';
  max?: number;
  line?: number;
}

/** A pill of text at (x, y). Returns its width. */
export function pill(g: CanvasRenderingContext2D, x: number, y: number, text: string, s: PillStyle = {}): number {
  const size = s.size ?? 12;
  g.font = `${s.weight ?? 800} ${size}px ${FONT}`;
  const shown = s.max ? fit(g, text, s.max) : text;
  const w = g.measureText(shown).width + size * 0.9;
  const h = size * 1.55;
  const top = s.anchor === 'top' ? y : y - h / 2;
  box(g, x - w / 2, top, w, h, h / 2, s.bg ?? PAPER, s.line ?? 1.5);
  g.fillStyle = s.fg ?? INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(shown, x, top + h / 2 + size * 0.05);
  return w;
}

/** Plain text at (x, y), centered. */
export function label(g: CanvasRenderingContext2D, x: number, y: number, text: string, size: number, color = INK, weight = 800, align: CanvasTextAlign = 'center', max?: number) {
  g.font = `${weight} ${size}px ${FONT}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(max ? fit(g, text, max) : text, x, y);
}

/** An emoji at (x, y), `size` px tall. */
export function emoji(g: CanvasRenderingContext2D, x: number, y: number, text: string, size: number) {
  g.font = `${size}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = INK;
  g.fillText(text, x, y + size * 0.06);
}

/** A disc with the ink outline. */
export function disc(g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, line = 2, stroke = INK) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
  if (line > 0) {
    g.lineWidth = line;
    g.strokeStyle = stroke;
    g.stroke();
  }
}

/** A color with `alpha` over it, from a #rrggbb. */
export function fade(hex: string, alpha: number): string {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return hex;
  return `rgba(${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}, ${alpha})`;
}
