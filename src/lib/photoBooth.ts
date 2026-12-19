import type { DesignId, LayoutCount, PairStyle, StickerId } from './types';

export interface StickerOption {
  id: StickerId;
  label: string;
  glyph: string;
}

export const STICKERS: StickerOption[] = [
  { id: 'none', label: 'Clean', glyph: '—' },
  { id: 'sparkles', label: 'Sparkles', glyph: '✳' },
  { id: 'hearts', label: 'Hearts', glyph: '♡' },
  { id: 'stars', label: 'Stars', glyph: '★' },
  { id: 'film', label: 'Film', glyph: '◉' },
  { id: 'ribbon', label: 'Bow', glyph: '∞' },
];

export const STICKER_MAP: Record<StickerId, StickerOption> = STICKERS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<StickerId, StickerOption>,
);

export type FilterKey =
  | 'normal'
  | 'warm'
  | 'mono'
  | 'vintage'
  | 'vintage-sepia'
  | 'soft'
  | 'dreamy-blur'
  | 'film-blur'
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
    value: 'vintage',
    label: 'Vintage',
    css: 'sepia(0.48) contrast(0.92) saturate(0.8)',
    className: 'preview-filter-vintage',
    swatch: '#b59978',
  },
  {
    value: 'vintage-sepia',
    label: 'Antique sepia',
    css: 'sepia(0.7) contrast(0.94) brightness(0.98) saturate(0.76)',
    className: 'preview-filter-vintage-sepia',
    swatch: '#8f7052',
  },
  {
    value: 'dreamy-blur',
    label: 'Dreamy blur',
    css: 'blur(1.8px) brightness(1.06) saturate(0.94) contrast(0.96)',
    className: 'preview-filter-dreamy-blur',
    swatch: '#e8dde5',
  },
  {
    value: 'film-blur',
    label: 'Film blur',
    css: 'blur(2.2px) sepia(0.32) contrast(0.9) brightness(1.05)',
    className: 'preview-filter-film-blur',
    swatch: '#d4c1ae',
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
  isVintage?: boolean;
  isBlurAura?: boolean;
  isDarkMist?: boolean;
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
  },
  {
    id: 'vintage',
    label: 'Vintage parchment',
    bg: '#ede0c8',
    captionColor: '#56412f',
    subColor: '#846850',
    slotBg: '#d8c5a8',
    slotBorder: '#bfa684',
    isVintage: true,
  },
  {
    id: 'blur',
    label: 'Blur aura',
    bg: '#f4edf1',
    captionColor: '#5a5059',
    subColor: '#8b7e89',
    slotBg: '#e7dde3',
    slotBorder: 'rgba(255,255,255,0.75)',
    isBlurAura: true,
  },
  {
    id: 'mist',
    label: 'Darkroom mist',
    bg: '#1c1a19',
    captionColor: '#efe6dc',
    subColor: '#b0a398',
    slotBg: '#2b2725',
    slotBorder: 'rgba(255,244,232,0.22)',
    isDarkMist: true,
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
  },
  {
    id: 'terracotta',
    label: 'Terracotta',
    bg: '#d96d45',
    captionColor: '#fff9f2',
    subColor: '#fae0d3',
    slotBg: '#c95f38',
    slotBorder: 'rgba(255,249,242,0.35)',
  },
  {
    id: 'sage',
    label: 'Sage garden',
    bg: '#7d9276',
    captionColor: '#fbfaf6',
    subColor: '#e2eadf',
    slotBg: '#6d8267',
    slotBorder: 'rgba(251,250,246,0.35)',
  },
  {
    id: 'blush',
    label: 'Blush rose',
    bg: '#efd9d2',
    captionColor: '#6b4f47',
    subColor: '#96766d',
    slotBg: '#e4c9c0',
    slotBorder: '#d9b9ae',
  },
  {
    id: 'sky',
    label: 'Sky postcard',
    bg: '#d8e4ed',
    captionColor: '#3f5363',
    subColor: '#6c8294',
    slotBg: '#c8d7e3',
    slotBorder: '#b7c8d6',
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

function applySoftBlurFallback(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scale = 0.28,
): void {
  const small = document.createElement('canvas');
  small.width = Math.max(16, Math.round(width * scale));
  small.height = Math.max(12, Math.round(height * scale));
  const sctx = small.getContext('2d');
  if (!sctx) return;
  sctx.imageSmoothingEnabled = true;
  sctx.drawImage(canvas, 0, 0, small.width, small.height);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(small, 0, 0, width, height);
  ctx.restore();
}

function applyPixelFilterFallback(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  filter: FilterKey,
): void {
  if (filter === 'normal') return;

  if (filter === 'dreamy-blur' || filter === 'film-blur') {
    applySoftBlurFallback(canvas, ctx, width, height, filter === 'film-blur' ? 0.24 : 0.3);
  }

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
    } else if (filter === 'vintage-sepia') {
      [r, g, b] = applySepia(r, g, b, 0.7);
      [r, g, b] = applyContrast(r, g, b, 0.94);
      r *= 0.98;
      g *= 0.98;
      b *= 0.98;
      [r, g, b] = applySaturate(r, g, b, 0.76);
    } else if (filter === 'dreamy-blur') {
      r *= 1.06;
      g *= 1.06;
      b *= 1.06;
      [r, g, b] = applySaturate(r, g, b, 0.94);
      [r, g, b] = applyContrast(r, g, b, 0.96);
    } else if (filter === 'film-blur') {
      [r, g, b] = applySepia(r, g, b, 0.32);
      [r, g, b] = applyContrast(r, g, b, 0.9);
      r *= 1.05;
      g *= 1.05;
      b *= 1.05;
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
 * Draws the COMPLETE image or video frame inside the destination rectangle
 * (object-fit: contain semantics) so nothing shot by the camera is ever cut off.
 */
export function drawContainImage(
  ctx: CanvasRenderingContext2D,
  source: HTMLVideoElement | HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  bgColor?: string,
): void {
  const sw =
    source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const sh =
    source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;

  if (!sw || !sh) return;

  if (bgColor) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(dx, dy, dw, dh);
  }

  const scale = Math.min(dw / sw, dh / sh);
  const drawW = sw * scale;
  const drawH = sh * scale;
  const offsetX = dx + (dw - drawW) / 2;
  const offsetY = dy + (dh - drawH) / 2;

  ctx.drawImage(source, 0, 0, sw, sh, offsetX, offsetY, drawW, drawH);
}

/**
 * Captures the FULL uncropped video frame preserving the camera's exact natural aspect ratio.
 */
export function captureVideoFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  filter: FilterKey,
  mirrored: boolean,
  maxWidth = 960,
  quality = 0.92,
): string {
  const vw = video.videoWidth || 960;
  const vh = video.videoHeight || 720;
  const scale = Math.min(1, maxWidth / vw);
  const width = Math.max(1, Math.round(vw * scale));
  const height = Math.max(1, Math.round(vh * scale));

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
  // Draw the entire natural camera frame without any cropping
  ctx.drawImage(video, 0, 0, vw, vh, 0, 0, width, height);
  ctx.restore();

  if (!useNativeFilter && filter !== 'normal') {
    applyPixelFilterFallback(canvas, ctx, width, height, filter);
  }

  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Produces a compact uncropped JPEG strictly under Firestore's 160 KB string cap
 * for real-time two-person photo sharing.
 */
export function capturePairSyncFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  filter: FilterKey,
  mirrored: boolean,
): string {
  const attempts: Array<[number, number]> = [
    [480, 0.76],
    [400, 0.65],
    [320, 0.56],
  ];
  for (const [maxW, q] of attempts) {
    const dataUrl = captureVideoFrame(video, canvas, filter, mirrored, maxW, q);
    if (dataUrl.length <= 155000) {
      return dataUrl;
    }
  }
  return captureVideoFrame(video, canvas, filter, mirrored, 280, 0.5);
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image.'));
    img.src = src;
  });
}

/**
 * Preserves the full uploaded photo with zero cropping.
 */
export async function processUploadedPhoto(
  file: File,
  filter: FilterKey,
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize upload canvas.');
    }

    const useNativeFilter = browserSupportsCanvasFilter();
    ctx.save();
    ctx.filter = useNativeFilter ? FILTER_MAP[filter].css : 'none';
    ctx.drawImage(img, 0, 0, width, height);
    ctx.restore();

    if (!useNativeFilter && filter !== 'normal') {
      applyPixelFilterFallback(canvas, ctx, width, height, filter);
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
  stickerId?: StickerId;
  caption: string;
  showDate: boolean;
  isPaired: boolean;
  pairStyle: PairStyle;
}

function drawRoundedCardBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  design: DesignOption,
): void {
  ctx.fillStyle = design.bg;
  ctx.fillRect(0, 0, width, height);

  if (design.isVintage) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#f3e8d2');
    grad.addColorStop(1, '#e6d5b8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const vignette = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      width * 0.15,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72,
    );
    vignette.addColorStop(0, 'rgba(255, 249, 234, 0.25)');
    vignette.addColorStop(1, 'rgba(130, 92, 54, 0.26)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);

    // Classic double archival inner border
    ctx.strokeStyle = 'rgba(116, 86, 56, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, width - 40, height - 40);
    ctx.strokeStyle = 'rgba(116, 86, 56, 0.18)';
    ctx.lineWidth = 1;
    ctx.strokeRect(27, 27, width - 54, height - 54);
  }

  if (design.isBlurAura) {
    ctx.fillStyle = '#f5eff2';
    ctx.fillRect(0, 0, width, height);

    const orbs: Array<[number, number, number, string]> = [
      [width * 0.18, height * 0.12, width * 0.7, 'rgba(244, 198, 179, 0.72)'],
      [width * 0.86, height * 0.28, width * 0.65, 'rgba(203, 214, 236, 0.7)'],
      [width * 0.48, height * 0.9, width * 0.75, 'rgba(235, 206, 221, 0.68)'],
    ];
    orbs.forEach(([ox, oy, r, color]) => {
      const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(245, 239, 242, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    });
  }

  if (design.isDarkMist) {
    ctx.fillStyle = '#1c1a19';
    ctx.fillRect(0, 0, width, height);

    const g1 = ctx.createRadialGradient(width * 0.25, height * 0.18, 0, width * 0.25, height * 0.18, width * 0.75);
    g1.addColorStop(0, 'rgba(128, 114, 102, 0.48)');
    g1.addColorStop(1, 'rgba(28, 26, 25, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, width, height);

    const g2 = ctx.createRadialGradient(width * 0.82, height * 0.86, 0, width * 0.82, height * 0.86, width * 0.7);
    g2.addColorStop(0, 'rgba(182, 134, 108, 0.32)');
    g2.addColorStop(1, 'rgba(28, 26, 25, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, width, height);
  }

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
}

export async function generateStripBlob(options: GenerateStripOptions): Promise<Blob> {
  const {
    slots,
    layoutCount,
    designId,
    stickerId = 'none',
    caption,
    showDate,
    isPaired,
    pairStyle,
  } = options;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const design = DESIGN_MAP[designId];
  const layout = LAYOUT_MAP[layoutCount];

  const isSingle = layoutCount === 1;
  const cols = layout.cols;
  const rows = layout.rows;
  const useDuoSplit = isPaired && pairStyle === 'duo';

  const sidePad = design.hasSprockets ? 74 : design.isVintage ? 60 : isSingle ? 58 : 50;
  const topPad = design.isVintage ? 60 : isSingle ? 58 : 50;
  const gap = cols === 2 ? 20 : 24;

  // Match the natural aspect ratio of captured photos so nothing gets cropped or letterboxed
  const firstSrc = slots.find((s) => s.left || s.right);
  let singleRatio = 4 / 3;
  if (firstSrc?.left || firstSrc?.right) {
    const sample = await loadImage((firstSrc.left || firstSrc.right) as string);
    if (sample.naturalWidth && sample.naturalHeight) {
      singleRatio = Math.max(0.65, Math.min(2.0, sample.naturalWidth / sample.naturalHeight));
    }
  }

  const cellWidth = cols === 2 ? 520 : useDuoSplit ? 1040 : 780;
  const cellHeight = useDuoSplit
    ? Math.round((cellWidth - 8) / 2 / singleRatio)
    : Math.round(cellWidth / singleRatio);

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

  drawRoundedCardBackground(ctx, width, height, design);

  // Draw each cell using contain-fit so 100% of every shot is preserved
  for (let idx = 0; idx < layoutCount; idx += 1) {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = sidePad + col * (cellWidth + gap);
    const y = topPad + row * (cellHeight + gap);

    if (design.isBlurAura || design.isDarkMist) {
      ctx.save();
      ctx.shadowColor = design.isDarkMist
        ? 'rgba(255, 240, 224, 0.16)'
        : 'rgba(130, 108, 120, 0.22)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = design.slotBg;
      ctx.fillRect(x, y, cellWidth, cellHeight);
      ctx.restore();
    } else {
      ctx.fillStyle = design.slotBg;
      ctx.fillRect(x, y, cellWidth, cellHeight);
    }

    const slot = slots[idx] ?? {};

    if (useDuoSplit) {
      const halfGap = 8;
      const halfW = (cellWidth - halfGap) / 2;

      if (slot.left) {
        const leftImg = await loadImage(slot.left);
        drawContainImage(ctx, leftImg, x, y, halfW, cellHeight, design.slotBg);
      }
      if (slot.right) {
        const rightImg = await loadImage(slot.right);
        drawContainImage(ctx, rightImg, x + halfW + halfGap, y, halfW, cellHeight, design.slotBg);
      }
    } else {
      const src = slot.left || slot.right;
      if (src) {
        const im = await loadImage(src);
        drawContainImage(ctx, im, x, y, cellWidth, cellHeight, design.slotBg);
      }
    }

    if (design.isVintage) {
      ctx.strokeStyle = 'rgba(104, 78, 52, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, cellWidth, cellHeight);
    }
  }

  // Optional corner sticker accents on the strip
  if (stickerId !== 'none') {
    const glyph = STICKER_MAP[stickerId].glyph;
    ctx.save();
    ctx.fillStyle = design.isVintage
      ? 'rgba(130, 86, 48, 0.72)'
      : design.isDarkMist || design.hasSprockets
        ? 'rgba(244, 218, 198, 0.85)'
        : designId === 'terracotta' || designId === 'sage'
          ? 'rgba(255, 249, 242, 0.88)'
          : 'rgba(217, 109, 69, 0.85)';
    ctx.font = '600 28px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, sidePad - 12, topPad - 10);
    ctx.fillText(glyph, width - sidePad + 12, topPad - 10);
    ctx.font = '600 24px "DM Sans", sans-serif';
    ctx.fillText(glyph, sidePad + 16, height - footerHeight / 2);
    ctx.fillText(glyph, width - sidePad - 16, height - footerHeight / 2);
    ctx.restore();
  }

  // Footer caption + optional date
  const cleanCaption = (caption.trim() || 'MIKSPHOTOBOOTH ✳').toUpperCase();
  const spacedCaption = cleanCaption.split('').join(' ');
  const footerCenterY = height - footerHeight / 2;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = design.captionColor;
  ctx.font = design.isVintage
    ? `italic 600 ${isSingle ? 28 : 24}px "Playfair Display", Georgia, serif`
    : `500 ${isSingle ? 24 : 21}px "DM Mono", monospace`;
  ctx.fillText(
    design.isVintage ? cleanCaption : spacedCaption,
    width / 2,
    showDate ? footerCenterY - 14 : footerCenterY,
  );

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

export async function generateStripThumbnail(blob: Blob, maxWidth = 360): Promise<string> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImage(url);
    const scale = Math.min(1, maxWidth / img.naturalWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not create thumbnail canvas.');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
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
