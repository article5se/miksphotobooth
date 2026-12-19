import { Megaphone, Shield, Sparkles, X } from 'lucide-react';
import { ADMIN_DISPLAY_NAME, type HallAnnouncement } from '../lib/types';

interface BroadcastBannerProps {
  announcement: HallAnnouncement;
  onDismiss: () => void;
  onOpenChatHall?: () => void;
}

export function BroadcastBanner({
  announcement,
  onDismiss,
  onOpenChatHall,
}: BroadcastBannerProps) {
  const toneClass =
    announcement.severity === 'important'
      ? 'border-[#dc2626]/45 bg-[#fef2f2] text-[#7f1d1d]'
      : announcement.severity === 'event'
        ? 'border-accent/45 bg-[#fff6ef] text-ink'
        : 'border-line bg-surface text-ink';

  const iconBgClass =
    announcement.severity === 'important'
      ? 'bg-[#dc2626] text-white'
      : announcement.severity === 'event'
        ? 'bg-accent text-white'
        : 'bg-ink text-white';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`animate-soft-rise mb-3 flex flex-wrap items-center justify-between gap-2.5 rounded-[10px] border px-3.5 py-2.5 shadow-[0_3px_14px_rgba(39,35,31,0.08)] ${toneClass}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <span
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${iconBgClass}`}
        >
          {announcement.severity === 'event' ? <Sparkles size={13} /> : <Megaphone size={13} />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#dc2626] px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.6px] text-white">
              <Shield size={9} />
              {ADMIN_DISPLAY_NAME}
            </span>
            <strong className="text-[12px] font-semibold">{announcement.title}</strong>
          </div>
          <p className="m-0 mt-0.5 text-[11px] leading-relaxed opacity-90">
            {announcement.message}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {onOpenChatHall && (
          <button
            type="button"
            onClick={onOpenChatHall}
            className="cursor-pointer rounded-[5px] border border-current/25 bg-white/75 px-2.5 py-1 font-sans text-[10px] font-semibold text-ink hover:bg-white"
          >
            Chat Hall
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-0 bg-ink/8 text-ink hover:bg-ink/15"
        >
          <X size={12} />
        </button>
      </div>
    </div>
  );
}
