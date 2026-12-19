import { type FormEvent, useState } from 'react';
import {
  Eye,
  EyeOff,
  Megaphone,
  MessageSquare,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteAnnouncement,
  publishAnnouncement,
  setHallChatOpen,
  toggleAnnouncementActive,
} from '../lib/communityService';
import {
  ADMIN_DISPLAY_NAME,
  type BroadcastSeverity,
  type HallAnnouncement,
} from '../lib/types';

interface AdminHallModalProps {
  announcements: HallAnnouncement[];
  chatOpen: boolean;
  onOpenChatHall: () => void;
  onClose: () => void;
}

export function AdminHallModal({
  announcements,
  chatOpen,
  onOpenChatHall,
  onClose,
}: AdminHallModalProps) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState<BroadcastSeverity>('important');
  const [sending, setSending] = useState(false);
  const [togglingChat, setTogglingChat] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const handleBroadcast = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setError('');
    setFeedback('');
    setSending(true);
    try {
      await publishAnnouncement({ title, message, severity });
      setTitle('');
      setMessage('');
      setFeedback('Notification sent live to every connected device!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send notification.');
    } finally {
      setSending(false);
    }
  };

  const handleToggleChat = async () => {
    if (togglingChat) return;
    setError('');
    setTogglingChat(true);
    try {
      await setHallChatOpen(!chatOpen);
      setFeedback(!chatOpen ? 'Chat Hall is now OPEN for everyone.' : 'Chat Hall paused for regular users.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update Chat Hall state.');
    } finally {
      setTogglingChat(false);
    }
  };

  const handleToggleActive = async (item: HallAnnouncement) => {
    setError('');
    try {
      await toggleAnnouncementActive(item.id, !item.active);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update notification.');
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    try {
      await deleteAnnouncement(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete notification.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-3 backdrop-blur-[3px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Admin Hall"
      onClick={onClose}
    >
      <div
        className="animate-soft-rise relative flex max-h-[88vh] w-full max-w-[540px] flex-col overflow-hidden rounded-[14px] border border-[#dc2626]/40 bg-surface shadow-[0_22px_60px_rgba(127,29,29,0.28)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Red Admin Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#dc2626]/20 bg-[#fef2f2] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#dc2626] text-white">
              <Shield size={15} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="m-0 font-serif text-[21px] font-semibold text-[#7f1d1d]">
                  Admin Hall
                </h2>
                <span className="rounded-[4px] bg-[#dc2626] px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.6px] text-white">
                  {ADMIN_DISPLAY_NAME}
                </span>
              </div>
              <p className="m-0 text-[10px] text-[#991b1b]/80">
                Broadcast live notices to every device &amp; manage the shared Chat Hall.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Admin Hall"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-0 bg-white/80 text-[#7f1d1d] hover:bg-white"
          >
            <X size={14} />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
          {/* Quick Chat Hall controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[9px] border border-line bg-paper px-3.5 py-2.5">
            <div>
              <p className="m-0 font-mono text-[9px] tracking-[1px] text-muted">CHAT HALL CONTROL</p>
              <p className="m-0 text-[12px] font-semibold text-ink">
                Status:{' '}
                <span className={chatOpen ? 'text-[#2d6a4f]' : 'text-[#dc2626]'}>
                  {chatOpen ? 'Open to everyone' : 'Paused (Admin only)'}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={togglingChat}
                onClick={() => void handleToggleChat()}
                className="cursor-pointer rounded-[6px] border border-line bg-surface px-3 py-1.5 font-sans text-[11px] font-semibold text-ink hover:border-[#dc2626] disabled:opacity-50"
              >
                {chatOpen ? 'Pause Chat' : 'Reopen Chat'}
              </button>
              <button
                type="button"
                onClick={onOpenChatHall}
                className="flex cursor-pointer items-center gap-1.5 rounded-[6px] border-0 bg-[#dc2626] px-3 py-1.5 font-sans text-[11px] font-semibold text-white hover:bg-[#b91c1c]"
              >
                <MessageSquare size={12} />
                Open Chat Hall
              </button>
            </div>
          </div>

          {/* Broadcast Notification Composer */}
          <form
            onSubmit={(e) => void handleBroadcast(e)}
            className="flex flex-col gap-2.5 rounded-[10px] border border-[#dc2626]/25 bg-paper p-3.5"
          >
            <div className="flex items-center gap-1.5 font-mono text-[9px] font-semibold tracking-[1px] text-[#dc2626]">
              <Megaphone size={11} />
              SEND GLOBAL NOTIFICATION TO EVERY DEVICE
            </div>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, 80))}
              placeholder="Headline (e.g. New photo strips are live!)"
              className="w-full rounded-[6px] border border-line bg-surface px-3 py-2 font-sans text-[12px] text-ink outline-none focus:border-[#dc2626]"
            />

            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, 320))}
              rows={2}
              placeholder="Write your announcement message…"
              className="w-full resize-none rounded-[6px] border border-line bg-surface px-3 py-2 font-sans text-[12px] text-ink outline-none focus:border-[#dc2626]"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-[5px] border border-line bg-surface p-0.5">
                {(['important', 'event', 'info'] as BroadcastSeverity[]).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSeverity(sev)}
                    className={`cursor-pointer rounded-[4px] border-0 px-2 py-1 font-mono text-[9px] font-semibold uppercase ${
                      severity === sev
                        ? sev === 'important'
                          ? 'bg-[#dc2626] text-white'
                          : 'bg-ink text-white'
                        : 'bg-transparent text-muted hover:text-ink'
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={sending || !title.trim() || !message.trim()}
                className="flex cursor-pointer items-center gap-1.5 rounded-[6px] border-0 bg-[#dc2626] px-3.5 py-2 font-sans text-[11px] font-semibold text-white hover:bg-[#b91c1c] disabled:opacity-45"
              >
                <Megaphone size={12} />
                {sending ? 'Sending…' : 'Broadcast now'}
              </button>
            </div>
          </form>

          {feedback && (
            <p className="m-0 rounded-[6px] bg-[#ecfdf5] px-3 py-2 text-[11px] text-[#065f46]">
              {feedback}
            </p>
          )}
          {error && (
            <p className="m-0 rounded-[6px] bg-[#fef2f2] px-3 py-2 text-[11px] text-[#991b1b]">
              {error}
            </p>
          )}

          {/* Recent Broadcasts */}
          <div>
            <p className="m-0 mb-2 font-mono text-[9px] tracking-[1px] text-muted">
              RECENT BROADCASTS ({announcements.length})
            </p>
            {announcements.length === 0 ? (
              <p className="m-0 rounded-[8px] border border-dashed border-line py-4 text-center text-[11px] text-muted">
                No announcements sent yet.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {announcements.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-start justify-between gap-2 rounded-[8px] border px-3 py-2 ${
                      item.active
                        ? 'border-[#dc2626]/30 bg-white'
                        : 'border-line bg-paper opacity-65'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase ${
                            item.active
                              ? 'bg-[#dc2626] text-white'
                              : 'bg-mat text-muted'
                          }`}
                        >
                          {item.active ? 'Live' : 'Hidden'}
                        </span>
                        <strong className="truncate text-[12px] text-ink">{item.title}</strong>
                      </div>
                      <p className="m-0 mt-0.5 text-[11px] text-muted">{item.message}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(item)}
                        title={item.active ? 'Hide from devices' : 'Show on devices'}
                        aria-label={item.active ? 'Hide notification' : 'Show notification'}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[5px] border border-line bg-paper text-ink hover:border-[#dc2626]"
                      >
                        {item.active ? <EyeOff size={12} /> : <Eye size={12} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        title="Delete notification"
                        aria-label="Delete notification"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[5px] border border-line bg-paper text-[#dc2626] hover:bg-[#fef2f2]"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
