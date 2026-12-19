import type { DesignId, LayoutCount, PairStyle, StickerId } from '../lib/types';
import { formatStripDate, STICKER_MAP, type StripSlot } from '../lib/photoBooth';

interface DesignClassSet {
  card: string;
  caption: string;
  sub: string;
  slot: string;
  emptySlot: string;
  seam: string;
  accent: string;
  sprockets?: boolean;
  vintage?: boolean;
  glowSlot?: boolean;
  darkGlowSlot?: boolean;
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
  vintage: {
    card: 'vintage-paper-bg text-[#56412f]',
    caption: 'font-serif italic text-[10px] tracking-[0.6px] text-[#56412f]',
    sub: 'text-[#846850]',
    slot: 'bg-[#d8c5a8] ring-1 ring-[#684e34]/25',
    emptySlot: 'border border-dashed border-[#bfa684] bg-[#e9dcc4]/70 text-[#846850]',
    seam: 'bg-[#e9dcc4]',
    accent: 'text-[#8c5a37]',
    vintage: true,
  },
  blur: {
    card: 'blur-aura-bg text-[#5a5059]',
    caption: 'text-[#5a5059]',
    sub: 'text-[#8b7e89]',
    slot: 'bg-[#e7dde3]/80 shadow-[0_3px_12px_rgba(130,108,120,0.22)]',
    emptySlot: 'border border-dashed border-white/80 bg-white/45 text-[#8b7e89]',
    seam: 'bg-white/60',
    accent: 'text-[#b97a8e]',
    glowSlot: true,
  },
  mist: {
    card: 'darkroom-mist-bg text-[#efe6dc]',
    caption: 'text-[#efe6dc]',
    sub: 'text-[#b0a398]',
    slot: 'bg-[#2b2725] shadow-[0_3px_14px_rgba(255,240,224,0.14)]',
    emptySlot: 'border border-dashed border-white/25 bg-white/5 text-[#b0a398]',
    seam: 'bg-[#1c1a19]',
    accent: 'text-[#d9a68b]',
    darkGlowSlot: true,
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
  3: 'w-[162px]',
  4: 'w-[250px]',
  6: 'w-[244px]',
  8: 'w-[220px]',
};

const DUO_WIDTH_BY_LAYOUT: Record<LayoutCount, string> = {
  1: 'w-[270px]',
  2: 'w-[245px]',
  3: 'w-[235px]',
  4: 'w-[290px]',
  6: 'w-[285px]',
  8: 'w-[265px]',
};

interface PhotoStripPreviewProps {
  slots: StripSlot[];
  filledCount: number;
  layoutCount: LayoutCount;
  designId: DesignId;
  stickerId?: StickerId;
  caption: string;
  showDate: boolean;
  isPaired: boolean;
  pairStyle: PairStyle;
  myLabel?: string;
  partnerLabel?: string;
}

export function PhotoStripPreview({
  slots,
  filledCount,
  layoutCount,
  designId,
  stickerId = 'none',
  caption,
  showDate,
  isPaired,
  pairStyle,
  myLabel = 'You',
  partnerLabel = 'Partner',
}: PhotoStripPreviewProps) {
  const theme = DESIGN_STYLES[designId];
  const isGrid = layoutCount === 4 || layoutCount === 6 || layoutCount === 8;
  const isSingle = layoutCount === 1;
  const useDuoSplit = isPaired && pairStyle === 'duo';
  const displayCaption = (caption.trim() || 'MIKSPHOTOBOOTH ✳').toUpperCase();
  const hasAnyPhoto = filledCount > 0;
  const dateLabel = formatStripDate();
  const stickerGlyph = stickerId !== 'none' ? STICKER_MAP[stickerId].glyph : '';
  const widthClass = useDuoSplit
    ? DUO_WIDTH_BY_LAYOUT[layoutCount]
    : WIDTH_BY_LAYOUT[layoutCount];

  return (
    <div
      className={`relative flex ${widthClass} -rotate-1 flex-col gap-[6px] shadow-[0_6px_18px_rgba(39,35,31,0.12)] transition-all duration-300 ${
        theme.card
      } ${
        theme.sprockets
          ? 'px-[18px] pt-[11px] pb-[14px]'
          : theme.vintage
            ? 'px-[14px] pt-[14px] pb-[17px]'
            : isSingle
              ? 'px-[11px] pt-[11px] pb-[20px]'
              : 'px-[9px] pt-[9px] pb-[13px]'
      }`}
    >
      {theme.sprockets && (
        <>
          <div className="film-sprockets pointer-events-none absolute top-[6px] bottom-[6px] left-[4px] w-[7px]" />
          <div className="film-sprockets pointer-events-none absolute top-[6px] right-[4px] bottom-[6px] w-[7px]" />
        </>
      )}

      {theme.vintage && (
        <div className="pointer-events-none absolute inset-[5px] border border-[#745638]/30" />
      )}

      {stickerGlyph && (
        <>
          <span className={`pointer-events-none absolute top-[2px] left-[5px] text-[10px] ${theme.accent}`}>
            {stickerGlyph}
          </span>
          <span className={`pointer-events-none absolute top-[2px] right-[5px] text-[10px] ${theme.accent}`}>
            {stickerGlyph}
          </span>
          <span className={`pointer-events-none absolute bottom-[5px] left-[7px] text-[9px] ${theme.accent}`}>
            {stickerGlyph}
          </span>
          <span className={`pointer-events-none absolute right-[7px] bottom-[5px] text-[9px] ${theme.accent}`}>
            {stickerGlyph}
          </span>
        </>
      )}

      {!hasAnyPhoto ? (
        <div
          className={`flex flex-col items-center justify-center gap-[8px] px-2 text-center ${
            isSingle ? 'aspect-[4/3]' : 'min-h-[215px]'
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
            {isPaired ? (useDuoSplit ? 'side-by-side' : 'take turns') : 'full uncropped'}
          </small>
        </div>
      ) : (
        <div className={isGrid ? 'grid grid-cols-2 gap-[5px]' : 'flex flex-col gap-[6px]'}>
          {Array.from({ length: layoutCount }).map((_, idx) => {
            const slot = slots[idx] ?? {};

            if (useDuoSplit) {
              const hasEither = Boolean(slot.left || slot.right);
              if (!hasEither) {
                return (
                  <div
                    key={idx}
                    className={`flex aspect-[8/3] w-full items-center justify-center font-mono text-[8px] ${theme.emptySlot}`}
                  >
                    0{idx + 1}
                  </div>
                );
              }
              return (
                <div
                  key={idx}
                  className={`relative grid aspect-[8/3] w-full grid-cols-2 gap-[2px] overflow-hidden ${theme.seam}`}
                >
                  {slot.left ? (
                    <div className={`flex h-full w-full items-center justify-center overflow-hidden ${theme.slot}`}>
                      <img
                        src={slot.left}
                        alt={`${myLabel} snapshot ${idx + 1}`}
                        className="animate-photo-develop h-full w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div
                      className={`flex h-full w-full items-center justify-center font-mono text-[7px] ${theme.slot} ${theme.sub}`}
                    >
                      …
                    </div>
                  )}
                  {slot.right ? (
                    <div className={`flex h-full w-full items-center justify-center overflow-hidden ${theme.slot}`}>
                      <img
                        src={slot.right}
                        alt={`${partnerLabel} snapshot ${idx + 1}`}
                        className="animate-photo-develop h-full w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div
                      className={`flex h-full w-full items-center justify-center font-mono text-[7px] ${theme.slot} ${theme.sub}`}
                    >
                      …
                    </div>
                  )}
                </div>
              );
            }

            const src = slot.left || slot.right;
            if (!src) {
              return (
                <div
                  key={idx}
                  className={`flex aspect-[4/3] w-full items-center justify-center font-mono text-[8px] ${theme.emptySlot}`}
                >
                  0{idx + 1}
                </div>
              );
            }

            return (
              <div
                key={`${idx}-${src.slice(-18)}`}
                className={`flex w-full items-center justify-center overflow-hidden ${theme.slot}`}
              >
                <img
                  src={src}
                  alt={`Photo booth snapshot ${idx + 1}`}
                  className="animate-photo-develop block max-h-[160px] w-full object-contain"
                />
              </div>
            );
          })}
        </div>
      )}

      {(hasAnyPhoto || isSingle) && (
        <div className="pt-[4px] text-center">
          <div
            className={`truncate ${
              theme.vintage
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
    </div>
  );
}
