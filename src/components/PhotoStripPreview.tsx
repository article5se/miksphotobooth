import { useState } from 'react';
import { Move, RotateCcw } from 'lucide-react';
import {
  type CornerStyle,
  type CropMode,
  DEFAULT_PHOTO_POSITION,
  type DesignId,
  type LayoutCount,
  type Orientation,
  type PairStyle,
  type PhotoPosition,
  type StickerId,
} from '../lib/types';
import { formatStripDate, STICKER_MAP, type StripSlot } from '../lib/photoBooth';

interface DesignClassSet {
  card: string;
  innerMat?: string;
  caption: string;
  sub: string;
  slot: string;
  emptySlot: string;
  seam: string;
  accent: string;
  sprockets?: boolean;
  borderLine?: string;
  serifCaption?: boolean;
  boldSerifCaption?: boolean;
  instant?: boolean;
}

const DESIGN_STYLES: Record<DesignId, DesignClassSet> = {
  cream: {
    card: 'bg-[#fffdf9] text-[#6f6459]',
    caption: 'text-[#6f6459]',
    sub: 'text-[#9e9388]',
    slot: 'bg-[#ece4d9]',
    emptySlot: 'border border-dashed border-[#ded4c8] bg-[#f6efe5]/65 text-[#9e9388]',
    seam: 'bg-[#fffdf9]',
    accent: 'text-accent',
  },
  instant: {
    card: 'instant-bg text-[#3a342e] ring-1 ring-[#e7e4de]',
    caption: 'font-serif italic text-[11px] tracking-[0.5px] text-[#3a342e]',
    sub: 'text-[#958b81]',
    slot: 'bg-[#efefef]',
    emptySlot: 'border border-dashed border-[#d9d5ce] bg-[#f7f6f2] text-[#958b81]',
    seam: 'bg-white',
    accent: 'text-[#d96d45]',
    serifCaption: true,
    instant: true,
  },
  vintage: {
    card: 'vintage-paper-bg text-[#56412f]',
    caption: 'font-serif italic text-[10px] tracking-[0.6px] text-[#56412f]',
    sub: 'text-[#846850]',
    slot: 'bg-[#d8c5a8] ring-1 ring-[#684e34]/25',
    emptySlot: 'border border-dashed border-[#bfa684] bg-[#e9dcc4]/70 text-[#846850]',
    seam: 'bg-[#e9dcc4]',
    accent: 'text-[#8c5a37]',
    borderLine: 'border-[#745638]/30',
    serifCaption: true,
  },
  blur: {
    card: 'blur-aura-bg text-[#5a5059]',
    caption: 'text-[#5a5059]',
    sub: 'text-[#8b7e89]',
    slot: 'bg-[#e7dde3]/80 shadow-[0_3px_12px_rgba(130,108,120,0.22)]',
    emptySlot: 'border border-dashed border-white/80 bg-white/45 text-[#8b7e89]',
    seam: 'bg-white/60',
    accent: 'text-[#b97a8e]',
  },
  mist: {
    card: 'darkroom-mist-bg text-[#efe6dc]',
    caption: 'text-[#efe6dc]',
    sub: 'text-[#b0a398]',
    slot: 'bg-[#2b2725] shadow-[0_3px_14px_rgba(255,240,224,0.14)]',
    emptySlot: 'border border-dashed border-white/25 bg-white/5 text-[#b0a398]',
    seam: 'bg-[#1c1a19]',
    accent: 'text-[#d9a68b]',
  },
  film: {
    card: 'bg-[#1f1c19] text-[#f3eadf]',
    caption: 'text-[#f3eadf]',
    sub: 'text-[#a69a8d]',
    slot: 'bg-[#2e2925]',
    emptySlot: 'border border-dashed border-[#4a423b] bg-[#2a2521] text-[#9c9084]',
    seam: 'bg-[#1f1c19]',
    accent: 'text-[#e89772]',
    sprockets: true,
  },
  checkered: {
    card: 'checkered-bg text-[#2b2420]',
    innerMat: 'bg-[#fbf6ee]',
    caption: 'text-[#2b2420]',
    sub: 'text-[#6b6058]',
    slot: 'bg-[#e8dfd3]',
    emptySlot: 'border border-dashed border-[#c7bbb0] bg-[#f4ede2] text-[#6b6058]',
    seam: 'bg-[#fbf6ee]',
    accent: 'text-[#d96d45]',
  },
  midnight: {
    card: 'midnight-gold-bg text-[#e4c485]',
    caption: 'text-[#e4c485]',
    sub: 'text-[#9e9788]',
    slot: 'bg-[#212636]',
    emptySlot: 'border border-dashed border-[#e4c485]/35 bg-[#1b2030] text-[#b4a98f]',
    seam: 'bg-[#141722]',
    accent: 'text-[#e4c485]',
    borderLine: 'border-[#e4c485]/45',
  },
  newsprint: {
    card: 'newsprint-bg text-[#242220]',
    caption: 'font-serif font-bold text-[10px] tracking-[0.8px] text-[#242220]',
    sub: 'text-[#635e57]',
    slot: 'bg-[#d8d3c9] ring-1 ring-[#242220]/35',
    emptySlot: 'border border-dashed border-[#8d877d] bg-[#e2ddd3] text-[#635e57]',
    seam: 'bg-[#ebe7df]',
    accent: 'text-[#242220]',
    borderLine: 'border-[#242220]/65',
    boldSerifCaption: true,
  },
  strawberry: {
    card: 'strawberry-bg text-[#8c445c]',
    caption: 'text-[#8c445c]',
    sub: 'text-[#b06f85]',
    slot: 'bg-[#f4d4df]',
    emptySlot: 'border border-dashed border-[#d99ab0] bg-white/55 text-[#a15a72]',
    seam: 'bg-[#fdeaf0]',
    accent: 'text-[#c25478]',
  },
  matcha: {
    card: 'matcha-bg text-[#3f4f32]',
    caption: 'text-[#3f4f32]',
    sub: 'text-[#6c7c5c]',
    slot: 'bg-[#ccd6b8]',
    emptySlot: 'border border-dashed border-[#9cae84] bg-[#ebf0e0] text-[#607050]',
    seam: 'bg-[#dce4cc]',
    accent: 'text-[#556b43]',
  },
  terracotta: {
    card: 'bg-[#d96d45] text-[#fff9f2]',
    caption: 'text-[#fff9f2]',
    sub: 'text-[#fae0d3]',
    slot: 'bg-[#c95f38]',
    emptySlot: 'border border-dashed border-white/35 bg-[#cb613a] text-white/75',
    seam: 'bg-[#d96d45]',
    accent: 'text-[#fff3e6]',
  },
  sage: {
    card: 'bg-[#7d9276] text-[#fbfaf6]',
    caption: 'text-[#fbfaf6]',
    sub: 'text-[#e2eadf]',
    slot: 'bg-[#6d8267]',
    emptySlot: 'border border-dashed border-white/35 bg-[#708569] text-white/80',
    seam: 'bg-[#7d9276]',
    accent: 'text-[#f6f1e4]',
  },
  blush: {
    card: 'bg-[#efd9d2] text-[#6b4f47]',
    caption: 'text-[#6b4f47]',
    sub: 'text-[#96766d]',
    slot: 'bg-[#e4c9c0]',
    emptySlot: 'border border-dashed border-[#d2aea2] bg-[#f4e2dc] text-[#96766d]',
    seam: 'bg-[#efd9d2]',
    accent: 'text-[#b5634d]',
  },
  sky: {
    card: 'bg-[#d8e4ed] text-[#3f5363]',
    caption: 'text-[#3f5363]',
    sub: 'text-[#6c8294]',
    slot: 'bg-[#c8d7e3]',
    emptySlot: 'border border-dashed border-[#aec2d1] bg-[#e3ecf2] text-[#6c8294]',
    seam: 'bg-[#d8e4ed]',
    accent: 'text-[#4c6f8a]',
  },
};

const WIDTH_BY_LAYOUT: Record<LayoutCount, string> = {
  1: 'w-[225px]',
  2: 'w-[180px]',
  3: 'w-[164px]',
  4: 'w-[252px]',
  6: 'w-[244px]',
  8: 'w-[222px]',
};

const DUO_WIDTH_BY_LAYOUT: Record<LayoutCount, string> = {
  1: 'w-[272px]',
  2: 'w-[248px]',
  3: 'w-[238px]',
  4: 'w-[292px]',
  6: 'w-[285px]',
  8: 'w-[266px]',
};

interface PhotoStripPreviewProps {
  slots: StripSlot[];
  filledCount: number;
  layoutCount: LayoutCount;
  designId: DesignId;
  stickerId?: StickerId;
  cropMode?: CropMode;
  orientation?: Orientation;
  cornerStyle?: CornerStyle;
  caption: string;
  showDate: boolean;
  isPaired: boolean;
  pairStyle: PairStyle;
  myLabel?: string;
  partnerLabel?: string;
  canRetakeSingle?: boolean;
  retakingSlot?: number | null;
  onRetakeSlot?: (index: number) => void;
  choosingSlot?: boolean;
  onSelectSlot?: (index: number) => void;
  slotPositions?: Record<string, PhotoPosition>;
  editingGrid?: boolean;
  selectedSlot?: number | null;
  onEditSlotClick?: (index: number) => void;
  onSwapSlots?: (fromIndex: number, toIndex: number) => void;
}

function getImgTransformStyle(pos?: PhotoPosition) {
  const p = pos ?? DEFAULT_PHOTO_POSITION;
  if (p.zoom === 1 && p.offsetX === 0 && p.offsetY === 0) return undefined;
  return {
    transform: `translate(${p.offsetX}%, ${p.offsetY}%) scale(${p.zoom})`,
    transformOrigin: 'center center',
  };
}

export function PhotoStripPreview({
  slots,
  filledCount,
  layoutCount,
  designId,
  stickerId = 'none',
  cropMode = 'contain',
  orientation = 'landscape',
  cornerStyle = 'sharp',
  caption,
  showDate,
  isPaired,
  pairStyle,
  myLabel = 'You',
  partnerLabel = 'Partner',
  canRetakeSingle = false,
  retakingSlot = null,
  onRetakeSlot,
  choosingSlot = false,
  onSelectSlot,
  slotPositions = {},
  editingGrid = false,
  selectedSlot = null,
  onEditSlotClick,
  onSwapSlots,
}: PhotoStripPreviewProps) {
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const theme = DESIGN_STYLES[designId];
  const isGrid = layoutCount === 4 || layoutCount === 6 || layoutCount === 8;
  const isSingle = layoutCount === 1;
  const useDuoSplit = isPaired && pairStyle === 'duo';
  const displayCaption = (caption.trim() || 'MIKSPHOTOBOOTH ✳').toUpperCase();
  const hasAnyPhoto = filledCount > 0;
  const dateLabel = formatStripDate();
  const stickerGlyph = stickerId !== 'none' ? STICKER_MAP[stickerId].glyph : '';
  const isPortrait = orientation === 'portrait';
  const singleAspectClass = isPortrait ? 'aspect-[3/4]' : 'aspect-[4/3]';
  const duoAspectClass = isPortrait ? 'aspect-[3/2]' : 'aspect-[8/3]';
  const widthClass = useDuoSplit
    ? DUO_WIDTH_BY_LAYOUT[layoutCount]
    : isPortrait && layoutCount === 1
      ? 'w-[196px]'
      : isPortrait && (layoutCount === 2 || layoutCount === 3)
        ? 'w-[152px]'
        : WIDTH_BY_LAYOUT[layoutCount];
  const radiusClass = cornerStyle === 'rounded' ? 'rounded-[8px]' : '';
  const imgFitClass =
    cropMode === 'crop'
      ? 'h-full w-full object-cover object-[50%_26%]'
      : 'h-full w-full object-contain';

  const content = (
    <>
      {!hasAnyPhoto && !choosingSlot ? (
        <div
          className={`flex flex-col items-center justify-center gap-[8px] px-2 text-center ${
            isSingle ? singleAspectClass : 'min-h-[215px]'
          }`}
        >
          <span className={`text-[32px] leading-none ${theme.accent}`}>✳</span>
          <b className="font-serif text-[14px] font-semibold">
            {isPaired ? 'Your duo moments' : 'Your moments'}
            <br />
            will appear here
          </b>
          <small className={`font-mono text-[9px] tracking-[0.5px] ${theme.sub}`}>
            {layoutCount} {layoutCount === 1 ? 'snapshot' : 'snapshots'} ·{' '}
            {isPortrait ? 'portrait' : 'landscape'} ·{' '}
            {cropMode === 'crop' ? 'smart crop' : 'full'}
          </small>
        </div>
      ) : (
        <div className={isGrid ? 'grid grid-cols-2 gap-[5px]' : 'flex flex-col gap-[6px]'}>
          {Array.from({ length: layoutCount }).map((_, idx) => {
            const slot = slots[idx] ?? {};
            const isSelected = editingGrid && selectedSlot === idx;
            const isDropTarget = editingGrid && dragOver === idx && dragFrom !== idx;

            const dragHandlers = editingGrid
              ? {
                  onDragOver: (e: React.DragEvent) => {
                    e.preventDefault();
                    if (dragOver !== idx) setDragOver(idx);
                  },
                  onDragLeave: () => {
                    if (dragOver === idx) setDragOver(null);
                  },
                  onDrop: (e: React.DragEvent) => {
                    e.preventDefault();
                    const from = dragFrom;
                    setDragFrom(null);
                    setDragOver(null);
                    if (from !== null && from !== idx) {
                      onSwapSlots?.(from, idx);
                    }
                  },
                  onDragEnd: () => {
                    setDragFrom(null);
                    setDragOver(null);
                  },
                }
              : {};

            if (useDuoSplit) {
              const hasEither = Boolean(slot.left || slot.right);
              const duoInteractive = Boolean(choosingSlot && onSelectSlot);

              if (!hasEither) {
                return duoInteractive ? (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onSelectSlot?.(idx)}
                    aria-label={`Place duo photo in slot ${idx + 1}`}
                    className={`flex ${duoAspectClass} w-full cursor-pointer flex-col items-center justify-center gap-0.5 border-2 border-dashed border-accent bg-accent/15 font-mono text-[8px] font-semibold tracking-[0.6px] text-accent transition-all hover:scale-[1.02] hover:bg-accent/25 ${radiusClass}`}
                  >
                    <span>0{idx + 1}</span>
                    <span className="text-[7px] uppercase">Tap to place</span>
                  </button>
                ) : editingGrid ? (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onEditSlotClick?.(idx)}
                    {...dragHandlers}
                    aria-label={`Move photo to slot ${idx + 1}`}
                    className={`flex ${duoAspectClass} w-full cursor-pointer flex-col items-center justify-center gap-0.5 border border-dashed font-mono text-[8px] transition-all ${radiusClass} ${
                      isDropTarget
                        ? 'border-2 border-accent bg-accent/20 text-accent'
                        : selectedSlot !== null
                          ? 'border-accent/70 bg-accent/10 text-accent'
                          : theme.emptySlot
                    }`}
                  >
                    <span>0{idx + 1}</span>
                    {selectedSlot !== null && (
                      <span className="text-[7px] uppercase">Move here</span>
                    )}
                  </button>
                ) : (
                  <div
                    key={idx}
                    className={`flex ${duoAspectClass} w-full items-center justify-center font-mono text-[8px] ${radiusClass} ${theme.emptySlot}`}
                  >
                    0{idx + 1}
                  </div>
                );
              }
              return (
                <div
                  key={idx}
                  draggable={editingGrid}
                  onDragStart={() => editingGrid && setDragFrom(idx)}
                  onClick={() => editingGrid && onEditSlotClick?.(idx)}
                  {...dragHandlers}
                  className={`group relative grid ${duoAspectClass} w-full grid-cols-2 gap-[2px] overflow-hidden ${radiusClass} ${theme.seam} ${
                    editingGrid ? 'cursor-grab active:cursor-grabbing' : ''
                  } ${
                    duoInteractive || isSelected || isDropTarget
                      ? 'ring-2 ring-accent'
                      : editingGrid
                        ? 'ring-1 ring-ink/30'
                        : ''
                  }`}
                >
                  {slot.left ? (
                    <div
                      className={`flex h-full w-full items-center justify-center overflow-hidden ${radiusClass} ${theme.slot}`}
                    >
                      <img
                        src={slot.left}
                        alt={`${myLabel} snapshot ${idx + 1}`}
                        draggable={false}
                        style={getImgTransformStyle(slotPositions[`${idx}-L`])}
                        className={`animate-photo-develop ${imgFitClass}`}
                      />
                    </div>
                  ) : (
                    <div
                      className={`flex h-full w-full items-center justify-center font-mono text-[7px] ${radiusClass} ${theme.slot} ${theme.sub}`}
                    >
                      …
                    </div>
                  )}
                  {slot.right ? (
                    <div
                      className={`flex h-full w-full items-center justify-center overflow-hidden ${radiusClass} ${theme.slot}`}
                    >
                      <img
                        src={slot.right}
                        alt={`${partnerLabel} snapshot ${idx + 1}`}
                        draggable={false}
                        style={getImgTransformStyle(slotPositions[`${idx}-R`])}
                        className={`animate-photo-develop ${imgFitClass}`}
                      />
                    </div>
                  ) : (
                    <div
                      className={`flex h-full w-full items-center justify-center font-mono text-[7px] ${radiusClass} ${theme.slot} ${theme.sub}`}
                    >
                      …
                    </div>
                  )}
                  {editingGrid && (
                    <span
                      className={`pointer-events-none absolute top-[3px] left-[3px] flex items-center gap-0.5 rounded px-1 py-0.5 font-mono text-[7px] font-semibold ${
                        isSelected ? 'bg-accent text-white' : 'bg-ink/75 text-white'
                      }`}
                    >
                      <Move size={7} />
                      0{idx + 1}
                    </span>
                  )}
                  {duoInteractive && (
                    <button
                      type="button"
                      onClick={() => onSelectSlot?.(idx)}
                      aria-label={`Replace duo photo in slot ${idx + 1}`}
                      className="absolute inset-0 flex cursor-pointer items-center justify-center border-0 bg-ink/45 font-mono text-[8px] font-semibold tracking-[0.8px] text-white transition-colors hover:bg-ink/60"
                    >
                      <span className="rounded bg-accent px-1.5 py-0.5">REPLACE 0{idx + 1}</span>
                    </button>
                  )}
                  {isDropTarget && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-accent/35 font-mono text-[8px] font-semibold text-white">
                      SWAP
                    </div>
                  )}
                </div>
              );
            }

            const src = slot.left || slot.right;
            const slotInteractive = Boolean(choosingSlot && onSelectSlot);

            if (!src) {
              return slotInteractive ? (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectSlot?.(idx)}
                  aria-label={`Place photo in slot ${idx + 1}`}
                  className={`flex ${singleAspectClass} w-full cursor-pointer flex-col items-center justify-center gap-0.5 border-2 border-dashed border-accent bg-accent/15 font-mono text-[8px] font-semibold tracking-[0.6px] text-accent transition-all hover:scale-[1.02] hover:bg-accent/25 ${radiusClass}`}
                >
                  <span>0{idx + 1}</span>
                  <span className="text-[7px] uppercase">Tap to place</span>
                </button>
              ) : editingGrid ? (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onEditSlotClick?.(idx)}
                  {...dragHandlers}
                  aria-label={`Move photo to slot ${idx + 1}`}
                  className={`flex ${singleAspectClass} w-full cursor-pointer flex-col items-center justify-center gap-0.5 border border-dashed font-mono text-[8px] transition-all ${radiusClass} ${
                    isDropTarget
                      ? 'border-2 border-accent bg-accent/20 text-accent'
                      : selectedSlot !== null
                        ? 'border-accent/70 bg-accent/10 text-accent'
                        : theme.emptySlot
                  }`}
                >
                  <span>0{idx + 1}</span>
                  {selectedSlot !== null && (
                    <span className="text-[7px] uppercase">Move here</span>
                  )}
                </button>
              ) : (
                <div
                  key={idx}
                  className={`flex ${singleAspectClass} w-full items-center justify-center font-mono text-[8px] ${radiusClass} ${theme.emptySlot}`}
                >
                  0{idx + 1}
                </div>
              );
            }

            const isRetaking = retakingSlot === idx;

            return (
              <div
                key={`${idx}-${src.slice(-18)}`}
                draggable={editingGrid}
                onDragStart={() => editingGrid && setDragFrom(idx)}
                onClick={() => editingGrid && onEditSlotClick?.(idx)}
                {...dragHandlers}
                className={`group relative flex ${singleAspectClass} w-full items-center justify-center overflow-hidden ${radiusClass} ${theme.slot} ${
                  editingGrid ? 'cursor-grab active:cursor-grabbing' : ''
                } ${
                  isRetaking || slotInteractive || isSelected || isDropTarget
                    ? 'ring-2 ring-accent'
                    : editingGrid
                      ? 'ring-1 ring-ink/30'
                      : ''
                }`}
              >
                <img
                  src={src}
                  alt={`Photo booth snapshot ${idx + 1}`}
                  draggable={false}
                  style={getImgTransformStyle(slotPositions[`${idx}`])}
                  className={`animate-photo-develop block ${imgFitClass}`}
                />
                {editingGrid && (
                  <span
                    className={`pointer-events-none absolute top-[3px] left-[3px] flex items-center gap-0.5 rounded px-1 py-0.5 font-mono text-[7px] font-semibold ${
                      isSelected ? 'bg-accent text-white' : 'bg-ink/75 text-white'
                    }`}
                  >
                    <Move size={7} />
                    0{idx + 1}
                  </span>
                )}
                {isDropTarget && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-accent/35 font-mono text-[8px] font-semibold text-white">
                    SWAP
                  </div>
                )}
                {slotInteractive ? (
                  <button
                    type="button"
                    onClick={() => onSelectSlot?.(idx)}
                    aria-label={`Replace photo in slot ${idx + 1}`}
                    className="absolute inset-0 flex cursor-pointer items-center justify-center border-0 bg-ink/45 font-mono text-[8px] font-semibold tracking-[0.8px] text-white transition-colors hover:bg-ink/60"
                  >
                    <span className="rounded bg-accent px-1.5 py-0.5">REPLACE 0{idx + 1}</span>
                  </button>
                ) : (
                  !editingGrid &&
                  canRetakeSingle &&
                  onRetakeSlot && (
                    <button
                      type="button"
                      onClick={() => onRetakeSlot(idx)}
                      title={`Retake shot ${idx + 1}`}
                      aria-label={`Retake shot ${idx + 1}`}
                      className="absolute inset-0 flex cursor-pointer items-center justify-center border-0 bg-ink/45 font-mono text-[9px] font-medium tracking-[0.8px] text-white opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
                    >
                      <span className="flex items-center gap-1 rounded bg-ink/80 px-2 py-1">
                        <RotateCcw size={10} />
                        RETAKE
                      </span>
                    </button>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}

      {(hasAnyPhoto || choosingSlot || isSingle || theme.instant) && (
        <div className="pt-[4px] text-center">
          <div
            className={`truncate ${
              theme.serifCaption || theme.boldSerifCaption
                ? theme.caption
                : `font-mono text-[8px] font-medium tracking-[1.3px] ${theme.caption}`
            }`}
          >
            {displayCaption}
          </div>
          {showDate && (
            <div className={`mt-[2px] font-mono text-[7px] tracking-[0.9px] ${theme.sub}`}>
              {dateLabel}
            </div>
          )}
        </div>
      )}
    </>
  );

  return (
    <div
      className={`relative flex ${widthClass} -rotate-1 flex-col gap-[6px] shadow-[0_6px_18px_rgba(39,35,31,0.14)] transition-all duration-300 ${
        theme.card
      } ${
        theme.sprockets
          ? 'px-[18px] pt-[11px] pb-[14px]'
          : theme.innerMat
            ? 'p-[9px]'
            : theme.borderLine
              ? 'px-[14px] pt-[14px] pb-[17px]'
              : isSingle || theme.instant
                ? 'px-[11px] pt-[11px] pb-[22px]'
                : 'px-[9px] pt-[9px] pb-[13px]'
      }`}
    >
      {theme.sprockets && (
        <>
          <div className="film-sprockets pointer-events-none absolute top-[6px] bottom-[6px] left-[4px] w-[7px]" />
          <div className="film-sprockets pointer-events-none absolute top-[6px] right-[4px] bottom-[6px] w-[7px]" />
        </>
      )}

      {theme.borderLine && (
        <div className={`pointer-events-none absolute inset-[5px] border ${theme.borderLine}`} />
      )}

      {stickerGlyph && (
        <>
          <span
            className={`pointer-events-none absolute top-[2px] left-[5px] z-10 text-[10px] ${theme.accent}`}
          >
            {stickerGlyph}
          </span>
          <span
            className={`pointer-events-none absolute top-[2px] right-[5px] z-10 text-[10px] ${theme.accent}`}
          >
            {stickerGlyph}
          </span>
          <span
            className={`pointer-events-none absolute bottom-[5px] left-[7px] z-10 text-[9px] ${theme.accent}`}
          >
            {stickerGlyph}
          </span>
          <span
            className={`pointer-events-none absolute right-[7px] bottom-[5px] z-10 text-[9px] ${theme.accent}`}
          >
            {stickerGlyph}
          </span>
        </>
      )}

      {theme.innerMat ? (
        <div className={`flex flex-col gap-[6px] p-[7px] ${theme.innerMat}`}>{content}</div>
      ) : (
        content
      )}
    </div>
  );
}
