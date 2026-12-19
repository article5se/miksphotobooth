import {
  type CornerStyle,
  type CropMode,
  DEFAULT_PHOTO_POSITION,
  type DesignId,
  type LayoutCount,
  type PairStyle,
  type PhotoPosition,
  type StickerId,
} from './types';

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
  hasSprockets?: boolean;
  isVintage?: boolean;
  isBlurAura?: boolean;
  isDarkMist?: boolean;
  isCheckered?: boolean;
  isMidnight?: boolean;
  isStrawberry?: boolean;
  isNewsprint?: boolean;
  isInstant?: boolean;
}

export const DESIGNS: DesignOption[] = [
  {
    id: 'cream',
    label: 'Cream paper',
    bg: '#fffdf9',
    captionColor: '#6f6459',
    subColor: '#9e9388',
    slotBg: '#ece4d9',
  },
  {
    id: 'instant',
    label: 'Instant print',
    bg: '#ffffff',
    captionColor: '#3a342e',
    subColor: '#958b81',
    slotBg: '#efefef',
    isInstant: true,
  },
  {
    id: 'vintage',
    label: 'Vintage parchment',
    bg: '#ede0c8',
    captionColor: '#56412f',
    subColor: '#846850',
    slotBg: '#d8c5a8',
    isVintage: true,
  },
  {
    id: 'blur',
    label: 'Blur aura',
    bg: '#f4edf1',
    captionColor: '#5a5059',
    subColor: '#8b7e89',
    slotBg: '#e7dde3',
    isBlurAura: true,
  },
  {
    id: 'mist',
    label: 'Darkroom mist',
    bg: '#1c1a19',
    captionColor: '#efe6dc',
    subColor: '#b0a398',
    slotBg: '#2b2725',
    isDarkMist: true,
  },
  {
    id: 'film',
    label: 'Espresso film',
    bg: '#1f1c19',
    captionColor: '#f3eadf',
    subColor: '#a69a8d',
    slotBg: '#2e2925',
    hasSprockets: true,
  },
  {
    id: 'checkered',
    label: 'Retro diner',
    bg: '#f8f2e8',
    captionColor: '#2b2420',
    subColor: '#6b6058',
    slotBg: '#e8dfd3',
    isCheckered: true,
  },
  {
    id: 'midnight',
    label: 'Midnight gold',
    bg: '#141722',
    captionColor: '#e4c485',
    subColor: '#9e9788',
    slotBg: '#212636',
    isMidnight: true,
  },
  {
    id: 'newsprint',
    label: 'Newsprint',
    bg: '#ebe7df',
    captionColor: '#242220',
    subColor: '#635e57',
    slotBg: '#d8d3c9',
    isNewsprint: true,
  },
  {
    id: 'strawberry',
    label: 'Strawberry milk',
    bg: '#fdeaf0',
    captionColor: '#8c445c',
    subColor: '#b06f85',
    slotBg: '#f4d4df',
    isStrawberry: true,
  },
  {
    id: 'matcha',
    label: 'Matcha latte',
    bg: '#dce4cc',
    captionColor: '#3f4f32',
    subColor: '#6c7c5c',
    slotBg: '#ccd6b8',
  },
  {
    id: 'terracotta',
    label: 'Terracotta',
    bg: '#d96d45',
    captionColor: '#fff9f2',
    subColor: '#fae0d3',
    slotBg: '#c95f38',
  },
  {
    id: 'sage',
    label: 'Sage garden',
    bg: '#7d9276',
    captionColor: '#fbfaf6',
    subColor: '#e2eadf',
    slotBg: '#6d8267',
  },
  {
    id: 'blush',
    label: 'Blush rose',
    bg: '#efd9d2',
    captionColor: '#6b4f47',
    subColor: '#96766d',
    slotBg: '#e4c9c0',
  },
  {
    id: 'sky',
    label: 'Sky postcard',
    bg: '#d8e4ed',
    captionColor: '#3f5363',
    subColor: '#6c8294',
    slotBg: '#c8d7e3',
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
  brightnessFactor = 1,
): void {
  if (filter === 'normal' && Math.abs(brightnessFactor - 1) < 0.01) return;

  if (filter === 'dreamy-blur' || filter === 'film-blur') {
    applySoftBlurFallback(canvas, ctx, width, height, filter === 'film-blur' ? 0.24 : 0.3);
  }

  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] * brightnessFactor;
    let g = d[i + 1] * brightnessFactor;
    let b = d[i + 2] * brightnessFactor;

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
 * Finds the best portrait focal point (0..1) so smart-cropping never slices off faces.
 * Uses the native FaceDetector API when available, falling back to upper-center
 * skin-tone/portrait weighting.
 */
interface DetectedFace {
  boundingBox: DOMRectReadOnly;
}

interface FaceDetectorLike {
  detect(image: HTMLImageElement): Promise<DetectedFace[]>;
}

interface WindowWithFaceDetector extends Window {
  FaceDetector?: new (opts?: { fastMode?: boolean; maxDetectedFaces?: number }) => FaceDetectorLike;
}

export async function detectFaceFocus(
  img: HTMLImageElement,
): Promise<{ focusX: number; focusY: number; minTop: number }> {
  const fallback = { focusX: 0.5, focusY: 0.28, minTop: 0.08 };
  if (!img.naturalWidth || !img.naturalHeight) return fallback;

  // 1. Try browser-native FaceDetector API (Chrome, Edge, Android WebView)
  try {
    const DetectorCtor = (window as WindowWithFaceDetector).FaceDetector;
    if (DetectorCtor) {
      const detector = new DetectorCtor({ fastMode: true, maxDetectedFaces: 6 });
      const faces = await detector.detect(img);
      if (faces.length > 0) {
        let minX = img.naturalWidth;
        let maxX = 0;
        let minY = img.naturalHeight;
        let maxY = 0;
        for (const face of faces) {
          const b = face.boundingBox;
          minX = Math.min(minX, b.x);
          maxX = Math.max(maxX, b.x + b.width);
          minY = Math.min(minY, b.y);
          maxY = Math.max(maxY, b.y + b.height);
        }
        // Leave generous headroom above highest face box
        const headroom = (maxY - minY) * 0.38;
        const safeTop = Math.max(0, minY - headroom);
        const centerX = (minX + maxX) / 2 / img.naturalWidth;
        const centerY = (safeTop + maxY) / 2 / img.naturalHeight;
        return {
          focusX: Math.max(0.15, Math.min(0.85, centerX)),
          focusY: Math.max(0.12, Math.min(0.75, centerY)),
          minTop: safeTop / img.naturalHeight,
        };
      }
    }
  } catch {
    // Fall through to lightweight portrait heuristic
  }

  // 2. Fallback: upper-center weighted skin-tone center-of-mass scan (works in Safari & Firefox)
  try {
    const probe = document.createElement('canvas');
    const pw = 64;
    const ph = Math.max(32, Math.round((img.naturalHeight / img.naturalWidth) * pw));
    probe.width = pw;
    probe.height = ph;
    const pctx = probe.getContext('2d');
    if (pctx) {
      pctx.drawImage(img, 0, 0, pw, ph);
      const data = pctx.getImageData(0, 0, pw, ph).data;
      let weightSum = 0;
      let sumX = 0;
      let sumY = 0;
      let topMost = ph;

      for (let y = 0; y < ph * 0.78; y += 1) {
        for (let x = 0; x < pw; x += 1) {
          const i = (y * pw + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          // Broad, inclusive skin-tone & warm portrait luminance check
          const isWarmTone =
            r > 60 &&
            g > 35 &&
            b > 20 &&
            r > g &&
            r > b &&
            r - b > 14 &&
            Math.abs(r - g) < 120;
          if (isWarmTone) {
            const centerBias = 1 - Math.abs(x / pw - 0.5) * 0.9;
            const upperBias = y < ph * 0.55 ? 1.3 : 0.7;
            const w = Math.max(0.1, centerBias * upperBias);
            weightSum += w;
            sumX += (x / pw) * w;
            sumY += (y / ph) * w;
            if (y < topMost) topMost = y;
          }
        }
      }

      if (weightSum > 22) {
        return {
          focusX: Math.max(0.22, Math.min(0.78, sumX / weightSum)),
          focusY: Math.max(0.16, Math.min(0.55, sumY / weightSum)),
          minTop: Math.max(0, topMost / ph - 0.08),
        };
      }
    }
  } catch {
    // ignore scan errors
  }

  return fallback;
}

/**
 * Draws the COMPLETE image inside the destination rectangle (object-fit: contain).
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
 * Draws a face-safe smart crop centered around the detected focus point
 * while ensuring headroom at the top is never clipped.
 */
export function drawSmartCropImage(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  focus: { focusX: number; focusY: number; minTop: number },
): void {
  const sw = source.naturalWidth;
  const sh = source.naturalHeight;
  if (!sw || !sh) return;

  const sourceRatio = sw / sh;
  const destRatio = dw / dh;

  let sx = 0;
  let sy = 0;
  let cropW = sw;
  let cropH = sh;

  if (sourceRatio > destRatio) {
    cropW = sh * destRatio;
    sx = focus.focusX * sw - cropW / 2;
    sx = Math.max(0, Math.min(sw - cropW, sx));
  } else if (sourceRatio < destRatio) {
    cropH = sw / destRatio;
    sy = focus.focusY * sh - cropH / 2;
    // Never cut above the safe headroom top line
    const maxAllowedTop = Math.max(0, focus.minTop * sh);
    sy = Math.min(sy, maxAllowedTop);
    sy = Math.max(0, Math.min(sh - cropH, sy));
  }

  ctx.drawImage(source, sx, sy, cropW, cropH, dx, dy, dw, dh);
}

function buildCombinedFilterCss(filter: FilterKey, brightnessBoost: number): string {
  const base = FILTER_MAP[filter].css;
  const factor = Number((1 + brightnessBoost / 100).toFixed(2));
  if (Math.abs(factor - 1) < 0.01) return base;
  const bPart = `brightness(${factor})`;
  return base === 'none' ? bPart : `${base} ${bPart}`;
}

export function captureVideoFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  filter: FilterKey,
  mirrored: boolean,
  maxWidth = 960,
  quality = 0.92,
  brightnessBoost = 0,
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
  ctx.filter = useNativeFilter ? buildCombinedFilterCss(filter, brightnessBoost) : 'none';
  ctx.drawImage(video, 0, 0, vw, vh, 0, 0, width, height);
  ctx.restore();

  if (!useNativeFilter && (filter !== 'normal' || brightnessBoost !== 0)) {
    applyPixelFilterFallback(canvas, ctx, width, height, filter, 1 + brightnessBoost / 100);
  }

  return canvas.toDataURL('image/jpeg', quality);
}

export function capturePairSyncFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  filter: FilterKey,
  mirrored: boolean,
  brightnessBoost = 0,
): string {
  const attempts: Array<[number, number]> = [
    [480, 0.76],
    [400, 0.65],
    [320, 0.56],
  ];
  for (const [maxW, q] of attempts) {
    const dataUrl = captureVideoFrame(video, canvas, filter, mirrored, maxW, q, brightnessBoost);
    if (dataUrl.length <= 155000) {
      return dataUrl;
    }
  }
  return captureVideoFrame(video, canvas, filter, mirrored, 280, 0.5, brightnessBoost);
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
  brightnessBoost = 0,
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
    ctx.filter = useNativeFilter ? buildCombinedFilterCss(filter, brightnessBoost) : 'none';
    ctx.drawImage(img, 0, 0, width, height);
    ctx.restore();

    if (!useNativeFilter && (filter !== 'normal' || brightnessBoost !== 0)) {
      applyPixelFilterFallback(canvas, ctx, width, height, filter, 1 + brightnessBoost / 100);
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
  slotPositions?: Record<string, PhotoPosition>;
  layoutCount: LayoutCount;
  designId: DesignId;
  stickerId?: StickerId;
  cropMode?: CropMode;
  cornerStyle?: CornerStyle;
  caption: string;
  showDate: boolean;
  isPaired: boolean;
  pairStyle: PairStyle;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCardBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  design: DesignOption,
): void {
  ctx.fillStyle = design.bg;
  ctx.fillRect(0, 0, width, height);

  if (design.isCheckered) {
    const size = 28;
    for (let y = 0; y < height; y += size) {
      for (let x = 0; x < width; x += size) {
        const dark = (Math.floor(x / size) + Math.floor(y / size)) % 2 === 0;
        ctx.fillStyle = dark ? '#2b2420' : '#f8f2e8';
        ctx.fillRect(x, y, size, size);
      }
    }
    // Clean solid cream inner mat for legible photos & caption
    ctx.fillStyle = '#fbf6ee';
    ctx.fillRect(26, 26, width - 52, height - 52);
  }

  if (design.isStrawberry) {
    ctx.fillStyle = '#fdeaf0';
    ctx.fillRect(0, 0, width, height);
    const size = 34;
    ctx.fillStyle = 'rgba(235, 169, 189, 0.34)';
    for (let x = 0; x < width; x += size * 2) {
      ctx.fillRect(x, 0, size, height);
    }
    for (let y = 0; y < height; y += size * 2) {
      ctx.fillRect(0, y, width, size);
    }
  }

  if (design.isMidnight) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#171a26');
    grad.addColorStop(1, '#10121b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(228, 196, 133, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, width - 40, height - 40);
  }

  if (design.isNewsprint) {
    ctx.fillStyle = '#ebe7df';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#242220';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, width - 40, height - 40);
    ctx.lineWidth = 1;
    ctx.strokeRect(26, 26, width - 52, height - 52);
  }

  if (design.isInstant) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#e7e4de';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, width - 2, height - 2);
  }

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
    slotPositions = {},
    layoutCount,
    designId,
    stickerId = 'none',
    cropMode = 'contain',
    cornerStyle = 'sharp',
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

  const sidePad = design.hasSprockets
    ? 74
    : design.isVintage || design.isCheckered || design.isMidnight || design.isNewsprint
      ? 60
      : isSingle
        ? 58
        : 50;
  const topPad =
    design.isVintage || design.isCheckered || design.isMidnight || design.isNewsprint
      ? 60
      : isSingle
        ? 58
        : 50;
  const gap = cols === 2 ? 20 : 24;

  // Determine cell aspect ratio: 4:3 in crop mode, or natural sample ratio in no-crop mode
  let singleRatio = 4 / 3;
  if (cropMode === 'contain') {
    const firstSrc = slots.find((s) => s.left || s.right);
    if (firstSrc?.left || firstSrc?.right) {
      const sample = await loadImage((firstSrc.left || firstSrc.right) as string);
      if (sample.naturalWidth && sample.naturalHeight) {
        singleRatio = Math.max(0.65, Math.min(2.0, sample.naturalWidth / sample.naturalHeight));
      }
    }
  }

  const cellWidth = cols === 2 ? 520 : useDuoSplit ? 1040 : 780;
  const cellHeight = useDuoSplit
    ? Math.round((cellWidth - 8) / 2 / singleRatio)
    : Math.round(cellWidth / singleRatio);

  const footerHeight = isSingle || design.isInstant ? 168 : showDate ? 132 : 108;
  const width = sidePad * 2 + cellWidth * cols + gap * (cols - 1);
  const height = topPad + cellHeight * rows + gap * (rows - 1) + footerHeight;

  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;

  const ctx = out.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create photo strip canvas.');
  }

  drawCardBackground(ctx, width, height, design);

  const frameRadius = cornerStyle === 'rounded' ? 22 : 0;

  // Helper to paint an image inside a slot using either face-safe Smart Crop or No Crop + custom pan/zoom position
  const renderSlotPhoto = async (
    src: string,
    x: number,
    y: number,
    w: number,
    h: number,
    posKey: string,
  ): Promise<void> => {
    const im = await loadImage(src);
    const pos = slotPositions[posKey] ?? DEFAULT_PHOTO_POSITION;
    const hasTransform = pos.zoom !== 1 || pos.offsetX !== 0 || pos.offsetY !== 0;

    ctx.save();
    if (frameRadius > 0) {
      drawRoundedRectPath(ctx, x, y, w, h, frameRadius);
      ctx.clip();
    } else {
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
    }

    ctx.fillStyle = design.slotBg;
    ctx.fillRect(x, y, w, h);

    if (hasTransform) {
      const tx = (pos.offsetX / 100) * w;
      const ty = (pos.offsetY / 100) * h;
      ctx.translate(x + w / 2 + tx, y + h / 2 + ty);
      ctx.scale(pos.zoom, pos.zoom);
      ctx.translate(-(x + w / 2), -(y + h / 2));
    }

    if (cropMode === 'crop') {
      const focus = await detectFaceFocus(im);
      drawSmartCropImage(ctx, im, x, y, w, h, focus);
    } else {
      drawContainImage(ctx, im, x, y, w, h, design.slotBg);
    }
    ctx.restore();
  };

  for (let idx = 0; idx < layoutCount; idx += 1) {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = sidePad + col * (cellWidth + gap);
    const y = topPad + row * (cellHeight + gap);

    // Slot card base + optional soft aura glow
    ctx.save();
    if (design.isBlurAura || design.isDarkMist) {
      ctx.shadowColor = design.isDarkMist
        ? 'rgba(255, 240, 224, 0.16)'
        : 'rgba(130, 108, 120, 0.22)';
      ctx.shadowBlur = 18;
    }
    ctx.fillStyle = design.slotBg;
    if (frameRadius > 0) {
      drawRoundedRectPath(ctx, x, y, cellWidth, cellHeight, frameRadius);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, cellWidth, cellHeight);
    }
    ctx.restore();

    const slot = slots[idx] ?? {};

    if (useDuoSplit) {
      const halfGap = 8;
      const halfW = (cellWidth - halfGap) / 2;
      if (slot.left) {
        await renderSlotPhoto(slot.left, x, y, halfW, cellHeight, `${idx}-L`);
      }
      if (slot.right) {
        await renderSlotPhoto(slot.right, x + halfW + halfGap, y, halfW, cellHeight, `${idx}-R`);
      }
    } else {
      const src = slot.left || slot.right;
      if (src) {
        await renderSlotPhoto(src, x, y, cellWidth, cellHeight, `${idx}`);
      }
    }

    if (design.isVintage || design.isNewsprint) {
      ctx.strokeStyle = design.isNewsprint
        ? 'rgba(36, 34, 32, 0.45)'
        : 'rgba(104, 78, 52, 0.28)';
      ctx.lineWidth = 2;
      if (frameRadius > 0) {
        drawRoundedRectPath(ctx, x, y, cellWidth, cellHeight, frameRadius);
        ctx.stroke();
      } else {
        ctx.strokeRect(x, y, cellWidth, cellHeight);
      }
    }
  }

  // Optional corner sticker accents
  if (stickerId !== 'none') {
    const glyph = STICKER_MAP[stickerId].glyph;
    ctx.save();
    ctx.fillStyle = design.isMidnight
      ? '#e4c485'
      : design.isVintage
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
    ctx.fillText(glyph, sidePad + 18, height - footerHeight / 2);
    ctx.fillText(glyph, width - sidePad - 18, height - footerHeight / 2);
    ctx.restore();
  }

  // Footer caption + optional date
  const cleanCaption = (caption.trim() || 'MIKSPHOTOBOOTH ✳').toUpperCase();
  const spacedCaption = cleanCaption.split('').join(' ');
  const footerCenterY = height - footerHeight / 2;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = design.captionColor;

  const useSerif = design.isVintage || design.isInstant || design.isNewsprint;
  ctx.font = useSerif
    ? `${design.isNewsprint ? '700' : 'italic 600'} ${isSingle || design.isInstant ? 30 : 24}px "Playfair Display", Georgia, serif`
    : `500 ${isSingle ? 24 : 21}px "DM Mono", monospace`;
  ctx.fillText(
    useSerif ? cleanCaption : spacedCaption,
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

export async function copyBlobAsPng(blob: Blob): Promise<boolean> {
  if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
    return false;
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImage(url);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.drawImage(img, 0, 0);
    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png'),
    );
    if (!pngBlob) return false;
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
    return true;
  } catch {
    return false;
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
