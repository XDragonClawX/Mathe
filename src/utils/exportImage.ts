import { PatternDef } from '../patterns/types';

type Painter = (ctx: CanvasRenderingContext2D) => void | Promise<void>;

const isVisibleColor = (color: string) =>
  color !== 'transparent' && !/,\s*0\)$|\/\s*0\)$/.test(color);

/** Records how an HTML overlay looks right now so it can be painted later. */
function recordElement(el: HTMLElement, parentAlpha: number, out: Painter[]): void {
  if (el.tagName === 'BUTTON' || el.getClientRects().length === 0) return;
  const style = getComputedStyle(el);
  const alpha = parentAlpha * Number(style.opacity);
  if (alpha < 0.01 || style.visibility === 'hidden') return;

  const rect = el.getBoundingClientRect();
  // Callouts shrink with distance, but computed styles ignore transforms
  const zoom = el.offsetWidth > 0 ? rect.width / el.offsetWidth : 1;
  const { backgroundColor, color } = style;
  const font = `${style.fontStyle} ${style.fontWeight} ${
    parseFloat(style.fontSize) * zoom
  }px ${style.fontFamily}`;
  const letterSpacing = `${(parseFloat(style.letterSpacing) || 0) * zoom}px`;
  const radius = (parseFloat(style.borderTopLeftRadius) || 0) * zoom;
  const sides = (['Top', 'Right', 'Bottom', 'Left'] as const).map((side) => ({
    width: parseFloat(style[`border${side}Width`]) || 0,
    color: style[`border${side}Color`],
  }));
  const clips = style.overflow !== 'visible';

  out.push((ctx) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    if (isVisibleColor(backgroundColor)) {
      ctx.fillStyle = backgroundColor;
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.width, rect.height, radius);
      ctx.fill();
    }
    if (sides.every((s) => s.width > 0)) {
      const w = sides[0].width;
      ctx.strokeStyle = sides[0].color;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.roundRect(rect.x + w / 2, rect.y + w / 2, rect.width - w, rect.height - w, radius);
      ctx.stroke();
    } else {
      const [top, right, bottom, left] = sides;
      const bar = (s: { color: string }, x: number, y: number, w: number, h: number) => {
        if (w <= 0 || h <= 0) return;
        ctx.fillStyle = s.color;
        ctx.fillRect(x, y, w, h);
      };
      bar(top, rect.left, rect.top, rect.width, top.width);
      bar(bottom, rect.left, rect.bottom - bottom.width, rect.width, bottom.width);
      bar(left, rect.left, rect.top, left.width, rect.height);
      bar(right, rect.right - right.width, rect.top, right.width, rect.height);
    }
    ctx.restore();
  });

  for (const node of el.childNodes) {
    if (node instanceof HTMLElement) {
      recordElement(node, alpha, out);
    } else if (node instanceof Text) {
      // Word by word, so wrapped lines land where the browser put them
      for (const match of node.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const box = range.getBoundingClientRect();
        out.push((ctx) => {
          ctx.save();
          if (clips) {
            ctx.beginPath();
            ctx.rect(rect.x, rect.y, rect.width, rect.height);
            ctx.clip();
          }
          ctx.globalAlpha = alpha;
          ctx.fillStyle = color;
          ctx.font = font;
          if ('letterSpacing' in ctx) {
            ctx.letterSpacing = letterSpacing;
          }
          const m = ctx.measureText(match[0]);
          const ascentShare =
            m.fontBoundingBoxAscent /
            (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent);
          ctx.fillText(match[0], box.left, box.top + box.height * ascentShare);
          ctx.restore();
        });
      }
    }
  }
}

function recordSvg(svg: SVGSVGElement, out: Painter[]): void {
  const rect = svg.getBoundingClientRect();
  if (rect.width === 0) return;
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', String(rect.width));
  copy.setAttribute('height', String(rect.height));
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    new XMLSerializer().serializeToString(copy)
  )}`;
  out.push(async (ctx) => {
    const img = new Image();
    img.src = url;
    await img.decode();
    ctx.drawImage(img, rect.x, rect.y, rect.width, rect.height);
  });
}

/**
 * Freezes everything marked with `data-capture` (callouts, golden spiral).
 * Must run in the same task as the 3D capture so labels match the model.
 */
export function snapshotOverlays(): Painter[] {
  const painters: Painter[] = [];
  document.querySelectorAll('[data-capture]').forEach((root) => {
    if (root.getClientRects().length === 0) return;
    for (const child of root.children) {
      if (child instanceof SVGSVGElement) recordSvg(child, painters);
      else if (child instanceof HTMLElement) recordElement(child, 1, painters);
    }
  });
  return painters;
}

export function captionPainter(
  title: string,
  formula: string,
  accent: string
): Painter {
  const bottom = window.innerHeight;
  return (ctx) => {
    ctx.textBaseline = 'alphabetic';
    ctx.font = '500 18px "Outfit Variable", Outfit, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(title, 24, bottom - 44);
    ctx.font = '400 13px "IBM Plex Mono", monospace';
    ctx.fillStyle = accent;
    ctx.fillText(formula, 24, bottom - 22);
  };
}

/** Paints overlays given in page pixels onto the larger export canvas. */
export async function paintOverlays(
  canvas: HTMLCanvasElement,
  painters: Painter[],
  offsetX = 0
): Promise<void> {
  const ctx = canvas.getContext('2d')!;
  // Die Schriften sind lokal eingebunden und laden erst bei Bedarf: vor dem
  // Malen sicherstellen, dass sie bereit sind, sonst greift die Ersatzschrift.
  await Promise.all([
    document.fonts.load('500 18px "Outfit Variable"'),
    document.fonts.load('400 13px "IBM Plex Mono"'),
  ]).catch(() => undefined);
  const scale = canvas.width / window.innerWidth;
  ctx.setTransform(scale, 0, 0, scale, offsetX * scale, 0);
  for (const paint of painters) await paint(ctx);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

export function imageFileName(
  pattern: PatternDef,
  values: Record<string, number>
): string {
  const parts = pattern.params.map(
    (p) => `${p.key}${Number((values[p.key] ?? p.defaultValue).toFixed(3))}`
  );
  return `phiraum-${pattern.id}-${parts.join('-').replaceAll('.', ',')}.png`;
}

export async function downloadCanvas(
  canvas: HTMLCanvasElement,
  fileName: string
): Promise<void> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png')
  );
  if (!blob) throw new Error('PNG konnte nicht erzeugt werden');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
