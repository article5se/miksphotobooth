import { useRef, useState } from 'react';
import { Minus, Move, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import {
  clampPhotoPosition,
  type CropMode,
  DEFAULT_PHOTO_POSITION,
  type Orientation,
  type PhotoPosition,
} from '../lib/types';

interface FrameAdjustModalProps {
  slotIndex: number;
  srcLeft?: string | null;
  srcRight?: string | null;
  isDuoSplit: boolean;
  activeSide: 'L' | 'R';
  onChangeSide: (side: 'L' | 'R') => void;
  leftLabel?: string;
  rightLabel?: string;
  orientation: Orientation;
  cropMode: CropMode;
  positions: Record<string, PhotoPosition>;
  onChangePosition: (posKey: string, next: PhotoPosition) => void;
  onResetPosition: (posKey: string) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onClose: () => void;
}

interface PointerPoint {
  x: number;
  y: number;
}

function getDistance(a: PointerPoint, b: PointerPoint): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function FrameAdjustModal({
  slotIndex,
  srcLeft,
  srcRight,
  isDuoSplit,
  activeSide,
  onChangeSide,
  leftLabel = 'Left',
  rightLabel = 'Right',
  orientation,
  cropMode,
  positions,
  onChangePosition,
  onResetPosition,
  onRemoveSlot,
  onClose,
}: FrameAdjustModalProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef<Map<number, PointerPoint>>(new Map());
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startPos: PhotoPosition;
  } | null>(null);
  const pinchStartRef = useRef<{
    distance: number;
    startZoom: number;
  } | null>(null);

  const [isDragging, setIsDragging] = useState(false);

  const activeKey = isDuoSplit ? `${slotIndex}-${activeSide}` : `${slotIndex}`;
  const activeSrc = isDuoSplit
    ? activeSide === 'L'
      ? srcLeft
      : srcRight
    : srcLeft || srcRight;
  const currentPos = positions[activeKey] ?? DEFAULT_PHOTO_POSITION;

  const isPortrait = orientation === 'portrait';
  const stageAspectClass = isPortrait ? 'aspect-[3/4] max-w-[290px]' : 'aspect-[4/3] max-w-[400px]';
  const fitClass =
    cropMode === 'crop'
      ? 'h-full w-full object-cover object-[50%_26%]'
      : 'h-full w-full object-contain';

  const commitPosition = (next: Partial<PhotoPosition>) => {
    onChangePosition(activeKey, clampPhotoPosition({ ...currentPos, ...next }));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeSrc) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      dragStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        startPos: currentPos,
      };
      pinchStartRef.current = null;
      setIsDragging(true);
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      pinchStartRef.current = {
        distance: getDistance(pts[0], pts[1]),
        startZoom: currentPos.zoom,
      };
      dragStartRef.current = null;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const stage = stageRef.current;
    if (!stage) return;

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = getDistance(pts[0], pts[1]);
      if (pinchStartRef.current.distance > 10) {
        const ratio = dist / pinchStartRef.current.distance;
        const nextZoom = pinchStartRef.current.startZoom * ratio;
        commitPosition({ zoom: nextZoom });
      }
      return;
    }

    if (pointersRef.current.size === 1 && dragStartRef.current) {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dxPct = ((e.clientX - dragStartRef.current.clientX) / rect.width) * 100;
      const dyPct = ((e.clientY - dragStartRef.current.clientY) / rect.height) * 100;
      onChangePosition(
        activeKey,
        clampPhotoPosition({
          zoom: dragStartRef.current.startPos.zoom,
          offsetX: dragStartRef.current.startPos.offsetX + dxPct,
          offsetY: dragStartRef.current.startPos.offsetY + dyPct,
        }),
      );
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      dragStartRef.current = null;
      setIsDragging(false);
    } else if (pointersRef.current.size === 1) {
      const [pt] = Array.from(pointersRef.current.values());
      dragStartRef.current = {
        clientX: pt.x,
        clientY: pt.y,
        startPos: currentPos,
      };
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!activeSrc) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    commitPosition({ zoom: currentPos.zoom + delta });
  };

  const handleDoubleClick = () => {
    if (!activeSrc) return;
    if (currentPos.zoom > 1.05 || currentPos.offsetX !== 0 || currentPos.offsetY !== 0) {
      onResetPosition(activeKey);
    } else {
      commitPosition({ zoom: 1.5 });
    }
  };

  const stepZoom = (delta: number) => {
    commitPosition({ zoom: currentPos.zoom + delta });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Adjust photo in slot ${slotIndex + 1}`}
      onClick={onClose}
    >
      <div
        className="animate-soft-rise relative flex w-full max-w-[460px] flex-col gap-3 rounded-[14px] border border-line bg-surface p-5 shadow-[0_20px_56px_rgba(39,35,31,0.3)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="m-0 font-mono text-[9px] tracking-[1.3px] text-accent">
              ADJUST PHOTO · SLOT 0{slotIndex + 1}
            </p>
            <h2 className="m-0 mt-0.5 font-serif text-[22px] font-semibold text-ink">
              Move &amp; frame your shot
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo editor"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-0 bg-mat text-ink hover:bg-mat-hover"
          >
            <X size={14} />
          </button>
        </div>

        {isDuoSplit && (
          <div className="grid grid-cols-2 rounded-[6px] border border-line bg-paper p-0.5">
            <button
              type="button"
              onClick={() => onChangeSide('L')}
              className={`cursor-pointer rounded-[4px] border-0 py-1.5 font-sans text-[11px] font-semibold transition-colors ${
                activeSide === 'L' ? 'bg-ink text-white' : 'bg-transparent text-muted hover:text-ink'
              }`}
            >
              Left · {leftLabel}
            </button>
            <button
              type="button"
              onClick={() => onChangeSide('R')}
              className={`cursor-pointer rounded-[4px] border-0 py-1.5 font-sans text-[11px] font-semibold transition-colors ${
                activeSide === 'R' ? 'bg-ink text-white' : 'bg-transparent text-muted hover:text-ink'
              }`}
            >
              Right · {rightLabel}
            </button>
          </div>
        )}

        {/* Direct-manipulation touch/drag frame stage */}
        <div className="flex flex-col items-center justify-center rounded-[10px] border border-line bg-mat p-4">
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            onDoubleClick={handleDoubleClick}
            className={`relative w-full touch-none overflow-hidden rounded-[6px] border-2 border-accent/60 bg-ink/10 select-none ${stageAspectClass} ${
              activeSrc
                ? isDragging
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : 'flex items-center justify-center'
            }`}
          >
            {activeSrc ? (
              <>
                <img
                  src={activeSrc}
                  alt={`Frame preview for slot ${slotIndex + 1}`}
                  draggable={false}
                  style={{
                    transform: `translate(${currentPos.offsetX}%, ${currentPos.offsetY}%) scale(${currentPos.zoom})`,
                    transformOrigin: 'center center',
                  }}
                  className={`pointer-events-none block ${fitClass}`}
                />
                {/* Rule-of-thirds crop guide overlay */}
                <div
                  className={`pointer-events-none absolute inset-0 transition-opacity duration-150 ${
                    isDragging ? 'opacity-90' : 'opacity-35'
                  }`}
                >
                  <div className="absolute top-1/3 right-0 left-0 h-px bg-white/75 shadow-[0_1px_2px_rgba(0,0,0,0.25)]" />
                  <div className="absolute top-2/3 right-0 left-0 h-px bg-white/75 shadow-[0_1px_2px_rgba(0,0,0,0.25)]" />
                  <div className="absolute top-0 bottom-0 left-1/3 w-px bg-white/75 shadow-[1px_0_2px_rgba(0,0,0,0.25)]" />
                  <div className="absolute top-0 bottom-0 left-2/3 w-px bg-white/75 shadow-[1px_0_2px_rgba(0,0,0,0.25)]" />
                </div>
                <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-ink/65 px-2.5 py-0.5 font-mono text-[9px] tracking-[0.7px] whitespace-nowrap text-white">
                  <Move size={9} className="mr-1 inline align-[-1px]" />
                  DRAG TO MOVE · PINCH OR SCROLL TO ZOOM
                </span>
              </>
            ) : (
              <p className="m-0 px-4 text-center font-mono text-[10px] text-muted">
                No photo on this side yet.
              </p>
            )}
          </div>
        </div>

        {/* Crisp Zoom Buttons (zero range sliders!) */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!activeSrc || currentPos.zoom <= 1}
              onClick={() => stepZoom(-0.15)}
              aria-label="Zoom out"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] border border-line bg-paper text-ink transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus size={14} />
            </button>
            <span className="min-w-[46px] text-center font-mono text-[11px] font-semibold text-ink">
              {currentPos.zoom.toFixed(2)}×
            </span>
            <button
              type="button"
              disabled={!activeSrc || currentPos.zoom >= 2.6}
              onClick={() => stepZoom(0.15)}
              aria-label="Zoom in"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] border border-line bg-paper text-ink transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus size={14} />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!activeSrc}
              onClick={() => onResetPosition(activeKey)}
              className="flex cursor-pointer items-center gap-1 rounded-[6px] border border-line bg-paper px-2.5 py-1.5 font-sans text-[11px] font-semibold text-ink hover:border-accent disabled:opacity-40"
            >
              <RotateCcw size={12} />
              Reset
            </button>
            <button
              type="button"
              onClick={() => {
                onRemoveSlot(slotIndex);
                onClose();
              }}
              className="flex cursor-pointer items-center gap-1 rounded-[6px] border border-line bg-paper px-2.5 py-1.5 font-sans text-[11px] font-semibold text-[#b4482a] hover:border-[#b4482a]"
            >
              <Trash2 size={12} />
              Remove
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-[6px] border-0 bg-accent px-3.5 py-1.5 font-sans text-[11px] font-semibold text-white hover:bg-accent-hover"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
