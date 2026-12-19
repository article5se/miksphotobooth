import type { DesignId, LayoutCount, PairStyle } from './pairService';

export type FilterKey =
  | 'normal'
  | 'warm'
  | 'mono'
  | 'vintage'
  | 'soft'
  | 'golden'
  | 'fade'
  | 'mint'
  | 'rosy'
  | 'noir';

export interface FilterOption {
  value: FilterKey;
  label: string;
  css: string;
  className: string;
  swatch: string;
}

export const FILTERS: FilterOption[] = [
  {
    value: 'normal',
    label: 'Original',
    css: 'none',
    className: 'preview-filter-normal',
    swatch: '#d6cdc2',
  },
  {
    value: 'warm',
    label: 'Warm',
    css: 'sepia(0.22) saturate(1.22) contrast(1.03)',
    className: 'preview-filter-warm',
    swatch: '#d8a679',
  },
  {
    value: 'golden',
    label: 'Golden hour',
    css: 'sepia(0.32) saturate(1.32) brightness(1.05) contrast(1.02)',
    className: 'preview-filter-golden',
    swatch: '#dfa055',
  },
  {
    value: 'rosy',
    label: 'Rosy',
    css: 'sepia(0.18) hue-rotate(-24deg) saturate(1.18) brightness(1.05)',
    className: 'preview-filter-rosy',
    swatch: '#dfb1b4',
  },
  {
    value: 'soft',
    label: 'Soft',
    css: 'brightness(1.08) saturate(0.78)',
    className: 'preview-filter-soft',
    swatch: '#e8e0d8',
  },
  {
    value: 'fade',
    label: 'Film fade',
    css: 'contrast(0.86) brightness(1.07) saturate(0.72) sepia(0.12)',
    className: 'preview-filter-fade',
    swatch: '#c8bfb5',
  },
  {
    value: 'mint',
    label: 'Cool mint',
    css: 'hue-rotate(-14deg) saturate(0.9) brightness(1.05) contrast(1.02)',
    className: 'preview-filter-mint',
    swatch: '#a9c7bf',
  },
  {
    value: 'vintage',
    label: 'Vintage',
    css: 'sepia(0.48) contrast(0.92) saturate(0.8)',
    className: 'preview-filter-vintage',
    swatch: '#b59978',
  },
  {
    value: 'mono',
    label: 'Black & white',
    css: 'grayscale(1) contrast(1.08)',
    className: 'preview-filter-mono',
    swatch: '#8f8b87',
  },
  {
    value: 'noir',
    label: 'Noir',
    css: 'grayscale(1) contrast(1.36) brightness(0.96)',
    className: 'preview-filter-noir',
    swatch: '#383431',
  },
];

export const FILTER_MAP: Record<FilterKey, FilterOption> = FILTERS.reduce(
  (acc, item) => {
    acc[item.value] = item;
    return acc;
  },
  {} as Record<FilterKey, FilterOption>,
);

export interface DesignOption {
  id: DesignId;
  label: string;
  bg: string;
  captionColor: string;
  subColor: string;
  slotBg: string;
  slotBorder: string;
  hasSprockets?: boolean;
  swatchRing: string;
}

export const DESIGNS: DesignOption[] = [
  {
    id: 'cream',
    label: 'Cream paper',
    bg: '#fffdf9',
    captionColor: '#6f6459',
    subColor: '#9e9388',
    slotBg: '#ece4d9',
    slotBorder: '#ded4c8',
    swatchRing: '#d6cbc0',
  },
  {
    id: 'film',
    label: 'Espresso film',
    bg: '#1f1c19',
    captionColor: '#f3eadf',
    subColor: '#a69a8d',
    slotBg: '#2e2925',
    slotBorder: '#433c36',
    hasSprockets: true,
    swatchRing: '#1f1c19',
  },
  {
    id: 'terracotta',
    label: 'Terracotta',
    bg: '#d96d45',
    captionColor: '#fff9f2',
    subColor: '#fae0d3',
    slotBg: '#c95f38',
    slotBorder: 'rgba(255,249,242,0.35)',
    swatchRing: '#b85430',
  },
  {
    id: 'sage',
    label: 'Sage garden',
    bg: '#7d9276',
    captionColor: '#fbfaf6',
    subColor: '#e2eadf',
    slotBg: '#6d8267',
    slotBorder: 'rgba(251,250,246,0.35)',
    swatchRing: '#64795d',
  },
  {
    id: 'blush',
    label: 'Blush rose',
    bg: '#efd9d2',
    captionColor: '#6b4f47',
    subColor: '#96766d',
    slotBg: '#e4c9c0',
    slotBorder: '#d9b9ae',
    swatchRing: '#dbb9ae',
  },
  {
    id: 'sky',
    label: 'Sky postcard',
    bg: '#d8e4ed',
    captionColor: '#3f5363',
    subColor: '#6c8294',
    slotBg: '#c8d7e3',
    slotBorder: '#b7c8d6',
    swatchRing: '#b4c7d6',
  },
];

export const DESIGN_MAP: Record<DesignId, DesignOption> = DESIGNS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<DesignId, DesignOption>,
);

export interface LayoutOption {
  count: LayoutCount;
  label: string;
  cols: number;
  rows: number;
  aspect: 'portrait' | 'strip' | 'grid';
}

export const LAYOUTS: LayoutOption[] = [
  { count: 1, label: '1 · Single', cols: 1, rows: 1, aspect: 'portrait' },
  { count: 2, label: '2 · Duo', cols: 1, rows: 2, aspect: 'strip' },
  { count: 3, label: '3 · Classic', cols: 1, rows: 3, aspect: 'strip' },
  { count: 4, label: '4 · 2×2', cols: 2, rows: 2, aspect: 'grid' },
  { count: 6, label: '6 · 2×3', cols: 2, rows: 3, aspect: 'grid' },
  { count: 8, label: '8 · 2×4', cols: 2, rows: 4, aspect: 'grid' },
];

export const LAYOUT_MAP: Record<LayoutCount, LayoutOption> = LAYOUTS.reduce(
  (acc, item) => {
    acc[item.count] = item;
    return acc;
  },
  {} as Record<LayoutCount, LayoutOption>,
);

export interface StripSlot {
  left?: string | null;
  right?: string | null;
}

let cachedFilterSupport: boolean | null = null;

function browserSupportsCanvasFilter(): boolean {
  if (cachedFilterSupport !== null) return cachedFilterSupport;
  if (typeof document === 'undefined') return false;
  const probe = document.createElement('canvas');
  probe.width = 1;
  probe.height = 1;
  const pctx = probe.getContext('2d');
  if (!pctx || typeof pctx.filter !== 'string') {
    cachedFilterSupport = false;
    return false;
  }
  try {
    pctx.filter = 'sepia(1)';
    pctx.fillStyle = '#ff0000';
    pctx.fillRect(0, 0, 1, 1);
    const data = pctx.getImageData(0, 0, 1, 1).data;
    cachedFilterSupport = data[1] > 40;
  } catch {
    cachedFilterSupport = false;
  }
  return cachedFilterSupport;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function applySepia(r: number, g: number, b: number, amount: number): [number, number, number] {
  const sr = 0.393 * r + 0.769 * g + 0.189 * b;
  const sg = 0.349 * r + 0.686 * g + 0.168 * b;
  const sb = 0.272 * r + 0.534 * g + 0.131 * b;
  return [r + (sr - r) * amount, g + (sg - g) * amount, b + (sb - b) * amount];
}

function applySaturate(r: number, g: number, b: number, amount: number): [number, number, number] {
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return [
    luma + (r - luma) * amount,
    luma + (g - luma) * amount,
    luma + (b - luma) * amount,
  ];
}

function applyContrast(r: number, g: number, b: number, amount: number): [number, number, number] {
  return [
    (r - 128) * amount + 128,
    (g - 128) * amount + 128,
    (b - 128) * amount + 128,
  ];
}

function applyPixelFilterFallback(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  filter: FilterKey,
): void {
  if (filter === 'normal') return;
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];

    if (filter === 'warm') {
      [r, g, b] = applySepia(r, g, b, 0.22);
      [r, g, b] = applySaturate(r, g, b, 1.22);
      [r, g, b] = applyContrast(r, g, b, 1.03);
    } else if (filter === 'mono') {
      const gray = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      [r, g, b] = applyContrast(gray, gray, gray, 1.08);
    } else if (filter === 'noir') {
      const gray = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      [r, g, b] = applyContrast(gray * 0.96, gray * 0.96, gray * 0.96, 1.36);
    } else if (filter === 'vintage') {
      [r, g, b] = applySepia(r, g, b, 0.48);
      [r, g, b] = applyContrast(r, g, b, 0.92);
      [r, g, b] = applySaturate(r, g, b, 0.8);
    } else if (filter === 'soft') {
      r *= 1.08;
      g *= 1.08;
      b *= 1.08;
      [r, g, b] = applySaturate(r, g, b, 0.78);
    } else if (filter === 'golden') {
      [r, g, b] = applySepia(r, g, b, 0.32);
      [r, g, b] = applySaturate(r, g, b, 1.32);
      r *= 1.05;
      g *= 1.04;
      b *= 1.0;
    } else if (filter === 'fade') {
      [r, g, b] = applyContrast(r, g, b, 0.86);
      r *= 1.07;
      g *= 1.07;
      b *= 1.07;
      [r, g, b] = applySaturate(r, g, b, 0.72);
      [r, g, b] = applySepia(r, g, b, 0.12);
    } else if (filter === 'mint') {
      r *= 0.98;
      g *= 1.06;
      b *= 1.08;
      [r, g, b] = applySaturate(r, g, b, 0.9);
    } else if (filter === 'rosy') {
      r *= 1.09;
      g *= 1.01;
      b *= 1.05;
      [r, g, b] = applySaturate(r, g, b, 1.12);
    }

    d[i] = clampByte(r);
    d[i + 1] = clampByte(g);
    d[i + 2] = clampByte(b);
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Draws a video or image into the destination rectangle using object-fit: cover
 * framing so non-4:3 sources are never squished or stretched.
 */
export function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  source: HTMLVideoElement | HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  const sw =
    source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const sh =
    source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;

  if (!sw || !sh) return;

  const sourceRatio = sw / sh;
  const destRatio = dw / dh;

  let sx = 0;
  let sy = 0;
  let cropW = sw;
  let cropH = sh;

  if (sourceRatio > destRatio) {
    cropW = sh * destRatio;
    sx = (sw - cropW) / 2;
  } else if (sourceRatio < destRatio) {
    cropH = sw / destRatio;
    sy = (sh - cropH) / 2;
  }

  ctx.drawImage(source, sx, sy, cropW, cropH, dx, dy, dw, dh);
}

export function captureVideoFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  filter: FilterKey,
  mirrored: boolean,
  width = 960,
  height = 720,
  quality = 0.92,
): string {
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize capture canvas.');
  }

  const useNativeFilter = browserSupportsCanvasFilter();
  ctx.save();
  if (mirrored) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.filter = useNativeFilter ? FILTER_MAP[filter].css : 'none';
  drawCoverImage(ctx, video, 0, 0, width, height);
  ctx.restore();

  if (!useNativeFilter && filter !== 'normal') {
    applyPixelFilterFallback(ctx, width, height, filter);
  }

  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Produces a compact JPEG strictly under Firestore's 160 KB string cap
 * for real-time two-person photo sharing.
 */
export function capturePairSyncFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  filter: FilterKey,
  mirrored: boolean,
): string {
  const attempts: Array<[number, number, number]> = [
    [480, 360, 0.76],
    [400, 300, 0.65],
    [320, 240, 0.56],
  ];
  for (const [w, h, q] of attempts) {
    const dataUrl = captureVideoFrame(video, canvas, filter, mirrored, w, h, q);
    if (dataUrl.length <= 155000) {
      return dataUrl;
    }
  }
  return captureVideoFrame(video, canvas, filter, mirrored, 280, 210, 0.5);
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image.'));
    img.src = src;
  });
}

export async function processUploadedPhoto(
  file: File,
  filter: FilterKey,
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const canvas = document.createElement('canvas');
    const width = 960;
    const height = 720;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize upload canvas.');
    }

    const useNativeFilter = browserSupportsCanvasFilter();
    ctx.save();
    ctx.filter = useNativeFilter ? FILTER_MAP[filter].css : 'none';
    drawCoverImage(ctx, img, 0, 0, width, height);
    ctx.restore();

    if (!useNativeFilter && filter !== 'normal') {
      applyPixelFilterFallback(ctx, width, height, filter);
    }

    return canvas.toDataURL('image/jpeg', 0.92);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function formatStripDate(date = new Date()): string {
  return date
    .toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    })
    .toUpperCase();
}

export interface GenerateStripOptions {
  slots: StripSlot[];
  layoutCount: LayoutCount;
  designId: DesignId;
  caption: string;
  showDate: boolean;
  isPaired: boolean;
  pairStyle: PairStyle;
}

export async function generateStripBlob(options: GenerateStripOptions): Promise<Blob> {
  const { slots, layoutCount, designId, caption, showDate, isPaired, pairStyle } = options;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const design = DESIGN_MAP[designId];
  const layout = LAYOUT_MAP[layoutCount];

  const isSingle = layoutCount === 1;
  const cols = layout.cols;
  const rows = layout.rows;

  const sidePad = design.hasSprockets ? 74 : isSingle ? 58 : 50;
  const topPad = isSingle ? 58 : 50;
  const gap = cols === 2 ? 20 : 24;
  const cellWidth = cols === 2 ? 480 : 780;
  const cellHeight =
    isPaired && pairStyle === 'duo'
      ? Math.round((cellWidth * 3) / 4)
      : Math.round((cellWidth * 3) / 4);
  const footerHeight = isSingle ? 156 : showDate ? 126 : 102;

  const width = sidePad * 2 + cellWidth * cols + gap * (cols - 1);
  const height = topPad + cellHeight * rows + gap * (rows - 1) + footerHeight;

  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;

  const ctx = out.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create photo strip canvas.');
  }

  // Card background
  ctx.fillStyle = design.bg;
  ctx.fillRect(0, 0, width, height);

  // Film sprocket perforations along left and right margins
  if (design.hasSprockets) {
    ctx.fillStyle = 'rgba(246, 239, 229, 0.24)';
    const holeW = 24;
    const holeH = 18;
    const step = 44;
    for (let y = 30; y < height - 30; y += step) {
      ctx.fillRect(22, y, holeW, holeH);
      ctx.fillRect(width - 22 - holeW, y, holeW, holeH);
    }
  }

  // Draw each cell
  for (let idx = 0; idx < layoutCount; idx += 1) {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = sidePad + col * (cellWidth + gap);
    const y = topPad + row * (cellHeight + gap);

    ctx.fillStyle = design.slotBg;
    ctx.fillRect(x, y, cellWidth, cellHeight);

    const slot = slots[idx] ?? {};
    const useDuoSplit = isPaired && pairStyle === 'duo';

    if (useDuoSplit) {
      const halfGap = 4;
      const halfW = (cellWidth - halfGap) / 2;

      if (slot.left) {
        const leftImg = await loadImage(slot.left);
        drawCoverImage(ctx, leftImg, x, y, halfW, cellHeight);
      }
      if (slot.right) {
        const rightImg = await loadImage(slot.right);
        drawCoverImage(ctx, rightImg, x + halfW + halfGap, y, halfW, cellHeight);
      }
      // Clean thin center seam matching card paper
      ctx.fillStyle = design.bg;
      ctx.fillRect(x + halfW, y, halfGap, cellHeight);
    } else {
      const src = slot.left || slot.right;
      if (src) {
        const im = await loadImage(src);
        drawCoverImage(ctx, im, x, y, cellWidth, cellHeight);
      }
    }
  }

  // Footer caption + optional date
  const cleanCaption = (caption.trim() || 'LITTLE MOMENTS ✳').toUpperCase();
  const spacedCaption = cleanCaption.split('').join(' ');
  const footerCenterY = height - footerHeight / 2;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = design.captionColor;
  ctx.font = isSingle
    ? '500 24px "DM Mono", monospace'
    : '500 21px "DM Mono", monospace';
  ctx.fillText(spacedCaption, width / 2, showDate ? footerCenterY - 14 : footerCenterY);

  if (showDate) {
    ctx.fillStyle = design.subColor;
    ctx.font = '400 15px "DM Mono", monospace';
    ctx.fillText(formatStripDate(), width / 2, footerCenterY + 18);
  }

  return new Promise<Blob>((resolve, reject) => {
    out.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Could not export photo strip image.'));
        }
      },
      'image/jpeg',
      0.95,
    );
  });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
