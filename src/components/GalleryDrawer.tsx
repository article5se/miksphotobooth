import { Download, Trash2, X } from 'lucide-react';
import { formatStripDate } from '../lib/photoBooth';
import type { SavedStrip } from '../lib/types';

interface GalleryDrawerProps {
  items: SavedStrip[];
  ownerName: string;
  onClose: () => void;
  onDelete: (id: string) => void;
  onDownload: (item: SavedStrip) => void;
}

export function GalleryDrawer({
  items,
  ownerName,
  onClose,
  onDelete,
  onDownload,
}: GalleryDrawerProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Saved photo strip gallery"
      onClick={onClose}
    >
      <div
        className="animate-soft-rise relative flex max-h-[85vh] w-full max-w-[680px] flex-col rounded-[14px] border border-line bg-surface p-5 shadow-[0_18px_50px_rgba(39,35,31,0.22)] md:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-line pb-3">
          <div>
            <p className="m-0 font-mono text-[9px] tracking-[1.3px] text-accent">
              KEEPSAKE ARCHIVE
            </p>
            <h2 className="m-0 mt-0.5 font-serif text-[25px] font-semibold text-ink">
              {ownerName}&apos;s gallery
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-0 bg-mat text-ink hover:bg-mat-hover"
          >
            <X size={15} />
          </button>
        </div>

        <div className="soft-scroll mt-4 flex-1 overflow-y-auto pr-1">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-[9px] bg-paper py-14 text-center text-muted">
              <span className="text-[30px] text-accent">✳</span>
              <p className="m-0 font-serif text-[16px] text-ink">No saved strips yet</p>
              <p className="m-0 max-w-[260px] text-[12px]">
                Snap a strip and click <strong>Download strip</strong> or <strong>Save</strong> to
                keep it here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-[9px] border border-line bg-paper p-2"
                >
                  <div className="flex h-[180px] items-center justify-center overflow-hidden rounded-[5px] bg-mat p-1.5">
                    <img
                      src={item.thumbnail}
                      alt={item.caption || 'Saved photo strip'}
                      className="max-h-full max-w-full object-contain shadow-[0_3px_10px_rgba(39,35,31,0.12)]"
                    />
                  </div>
                  <div className="mt-2 flex items-start justify-between gap-1">
                    <div className="min-w-0">
                      <p className="m-0 truncate font-mono text-[9px] font-medium text-ink uppercase">
                        {item.caption || 'MIKSPHOTOBOOTH'}
                      </p>
                      <p className="m-0 mt-0.5 font-mono text-[8px] text-muted">
                        {item.layoutCount} {item.layoutCount === 1 ? 'SHOT' : 'SHOTS'} ·{' '}
                        {formatStripDate(new Date(item.createdAt))}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onDownload(item)}
                      className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-[4px] border-0 bg-ink py-1.5 font-sans text-[10px] font-semibold text-white hover:bg-accent"
                    >
                      <Download size={11} />
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label="Delete strip"
                      className="flex cursor-pointer items-center justify-center rounded-[4px] border-0 bg-mat px-2 py-1.5 text-ink hover:bg-[#f2ded7] hover:text-[#a33e23]"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
