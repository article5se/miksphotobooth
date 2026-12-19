import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  Lock,
  LogIn,
  MessageSquare,
  Send,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  compressChatImage,
  deleteChatHallMessage,
  isSafeChatImageUrl,
  reloadCurrentHallUser,
  resendHallVerification,
  sendChatHallMessage,
} from '../lib/communityService';
import {
  ADMIN_COLOR,
  ADMIN_DISPLAY_NAME,
  type HallChatMessage,
  isReservedAdminName,
} from '../lib/types';

interface ChatHallModalProps {
  messages: HallChatMessage[];
  chatOpen: boolean;
  firebaseUser: User | null;
  isAdmin: boolean;
  defaultSenderName: string;
  defaultSenderColor: string;
  onOpenHallSignIn: () => void;
  onUserReloaded?: (user: User | null) => void;
  onOpenAdminHall?: () => void;
  onClose: () => void;
}

function formatClock(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function ChatHallModal({
  messages,
  chatOpen,
  firebaseUser,
  isAdmin,
  defaultSenderName,
  defaultSenderColor,
  onOpenHallSignIn,
  onUserReloaded,
  onOpenAdminHall,
  onClose,
}: ChatHallModalProps) {
  const [text, setText] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState('');
  const [error, setError] = useState('');
  const [zoomImage, setZoomImage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const safeSenderName = isAdmin
    ? ADMIN_DISPLAY_NAME
    : !defaultSenderName || isReservedAdminName(defaultSenderName)
      ? firebaseUser?.displayName && !isReservedAdminName(firebaseUser.displayName)
        ? firebaseUser.displayName.slice(0, 32)
        : 'Guest'
      : defaultSenderName.slice(0, 32);

  const canPost = Boolean(firebaseUser && (chatOpen || isAdmin));

  const handleImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setUploadingImage(true);
    try {
      const compressed = await compressChatImage(file);
      setImagePreview(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not attach image.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!canPost || sending) return;
    if (!text.trim() && !imagePreview) return;

    setError('');
    setSending(true);
    try {
      await sendChatHallMessage({
        senderName: safeSenderName,
        senderColor: isAdmin ? ADMIN_COLOR : defaultSenderColor,
        text,
        imageData: imagePreview,
      });
      setText('');
      setImagePreview('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteChatHallMessage(id);
    } catch {
      setError('Could not remove that message.');
    }
  };

  const handleResendVerify = async () => {
    setError('');
    setVerifyNotice('');
    const res = await resendHallVerification();
    if (!res.ok) {
      setError(res.error ?? 'Could not send verification email.');
    } else {
      setVerifyNotice('Verification link sent! Open it in your inbox, then tap Refresh.');
    }
  };

  const handleRefreshVerify = async () => {
    const refreshed = await reloadCurrentHallUser();
    onUserReloaded?.(refreshed);
    if (refreshed?.emailVerified) {
      setVerifyNotice('');
    } else {
      setVerifyNotice('Still waiting for email verification. Check your inbox or spam folder.');
    }
  };

  const needsVerification = Boolean(firebaseUser && !firebaseUser.emailVerified);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Community Chat Hall"
      onClick={onClose}
    >
      <div
        className="animate-soft-rise relative flex h-[min(86vh,680px)] w-full max-w-[540px] flex-col overflow-hidden rounded-[14px] border border-line bg-surface shadow-[0_20px_56px_rgba(39,35,31,0.28)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-line bg-paper px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mat text-accent">
              <MessageSquare size={15} />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="m-0 font-serif text-[19px] font-semibold text-ink">Chat Hall</h2>
                <span
                  className={`rounded-[4px] px-1.5 py-0.5 font-mono text-[8px] font-semibold tracking-[0.7px] uppercase ${
                    chatOpen ? 'bg-live/15 text-[#2d6a4f]' : 'bg-[#fef2f2] text-[#b91c1c]'
                  }`}
                >
                  {chatOpen ? 'Open' : 'Paused'}
                </span>
              </div>
              <p className="m-0 text-[10px] text-muted">
                Shared booth lounge — send text &amp; photos live across devices.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {isAdmin && onOpenAdminHall && (
              <button
                type="button"
                onClick={onOpenAdminHall}
                className="flex cursor-pointer items-center gap-1 rounded-[5px] border-0 bg-[#dc2626] px-2.5 py-1 font-mono text-[9px] font-bold tracking-[0.5px] text-white hover:bg-[#b91c1c]"
              >
                <Shield size={10} />
                ADMIN
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Chat Hall"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-0 bg-mat text-ink hover:bg-mat-hover"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted">
              <MessageSquare size={26} className="text-accent/60" />
              <p className="m-0 font-serif text-[16px] text-ink">No messages yet</p>
              <p className="m-0 max-w-[260px] text-[11px]">
                Drop a hello or share a favorite photo strip snapshot with everyone here.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {messages.map((msg) => {
                const mine = Boolean(firebaseUser && msg.authorUid === firebaseUser.uid);
                const canDelete = Boolean(isAdmin || mine);
                const safeImg = isSafeChatImageUrl(msg.imageData) ? msg.imageData : '';

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                  >
                    <div className="mb-0.5 flex items-center gap-1.5 px-0.5">
                      {msg.isAdmin ? (
                        <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#dc2626] px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.5px] text-white">
                          <Shield size={9} />
                          {ADMIN_DISPLAY_NAME}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-ink">
                          <span
                            className="inline-block h-2 w-2 rounded-full"
                            style={{ backgroundColor: msg.senderColor }}
                          />
                          {msg.senderName}
                        </span>
                      )}
                      <span className="font-mono text-[8px] text-muted">
                        {formatClock(msg.createdAtMs)}
                      </span>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(msg.id)}
                          aria-label="Delete message"
                          title="Delete message"
                          className="cursor-pointer border-0 bg-transparent p-0 text-muted hover:text-[#dc2626]"
                        >
                          <Trash2 size={10} />
                        </button>
                      )}
                    </div>

                    <div
                      className={`max-w-[82%] rounded-[10px] border px-3 py-2 text-[12px] leading-relaxed ${
                        msg.isAdmin
                          ? 'border-[#dc2626]/35 bg-[#fef2f2] text-[#7f1d1d]'
                          : mine
                            ? 'border-accent/35 bg-accent text-white'
                            : 'border-line bg-paper text-ink'
                      }`}
                    >
                      {safeImg && (
                        <button
                          type="button"
                          onClick={() => setZoomImage(safeImg)}
                          className="mb-1.5 block cursor-zoom-in overflow-hidden rounded-[6px] border-0 bg-transparent p-0"
                        >
                          <img
                            src={safeImg}
                            alt={`Shared by ${msg.senderName}`}
                            className="max-h-[220px] w-auto max-w-full rounded-[6px] object-contain"
                          />
                        </button>
                      )}
                      {msg.text && <p className="m-0 break-words whitespace-pre-wrap">{msg.text}</p>}
                    </div>
                  </div>
                );
              })}
              <div ref={scrollEndRef} />
            </div>
          )}
        </div>

        {/* Image Preview Bar */}
        {imagePreview && (
          <div className="flex items-center justify-between gap-2 border-t border-line bg-mat px-4 py-2">
            <div className="flex items-center gap-2">
              <img
                src={imagePreview}
                alt="Attachment preview"
                className="h-11 w-11 rounded-[6px] border border-line object-cover"
              />
              <span className="font-mono text-[9px] text-ink">Image ready to send</span>
            </div>
            <button
              type="button"
              onClick={() => setImagePreview('')}
              aria-label="Remove attachment"
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-0 bg-surface text-ink hover:bg-paper"
            >
              <X size={12} />
            </button>
          </div>
        )}

        {error && (
          <p className="m-0 border-t border-[#dc2626]/20 bg-[#fef2f2] px-4 py-1.5 text-[11px] text-[#991b1b]">
            {error}
          </p>
        )}

        {verifyNotice && (
          <p className="m-0 border-t border-accent/20 bg-[#fff6ef] px-4 py-1.5 text-[11px] text-ink">
            {verifyNotice}
          </p>
        )}

        {/* Composer */}
        <div className="border-t border-line bg-paper p-3">
          {!firebaseUser ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="m-0 text-[11px] text-muted">
                Sign in with your email &amp; password to post messages or photos in Chat Hall.
              </p>
              <button
                type="button"
                onClick={onOpenHallSignIn}
                className="flex cursor-pointer items-center gap-1.5 rounded-[6px] border-0 bg-ink px-3 py-1.5 font-sans text-[11px] font-semibold text-white hover:bg-accent"
              >
                <LogIn size={12} />
                Sign in
              </button>
            </div>
          ) : needsVerification ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="m-0 text-[11px] text-muted">
                Verify your email address to unlock posting in Chat Hall.
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleResendVerify()}
                  className="cursor-pointer rounded-[6px] border border-line bg-surface px-2.5 py-1.5 font-sans text-[10px] font-semibold text-ink hover:border-accent"
                >
                  Resend link
                </button>
                <button
                  type="button"
                  onClick={() => void handleRefreshVerify()}
                  className="cursor-pointer rounded-[6px] border-0 bg-accent px-2.5 py-1.5 font-sans text-[10px] font-semibold text-white hover:bg-accent-hover"
                >
                  Refresh
                </button>
              </div>
            </div>
          ) : !chatOpen && !isAdmin ? (
            <div className="flex items-center justify-center gap-1.5 py-1 text-[11px] text-muted">
              <Lock size={12} />
              Chat Hall is currently paused by <strong className="text-[#dc2626]">{ADMIN_DISPLAY_NAME}</strong>.
            </div>
          ) : (
            <form onSubmit={(e) => void handleSend(e)} className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleImagePick(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingImage || sending}
                onClick={() => fileRef.current?.click()}
                title="Attach an image"
                aria-label="Attach an image"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[6px] border border-line bg-surface text-ink transition-colors hover:border-accent disabled:opacity-50"
              >
                <ImagePlus size={15} />
              </button>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, 500))}
                placeholder={
                  isAdmin ? `Message as ${ADMIN_DISPLAY_NAME}…` : 'Say something to the hall…'
                }
                className="min-w-0 flex-1 rounded-[6px] border border-line bg-surface px-3 py-2 font-sans text-[12px] text-ink outline-none focus:border-accent"
              />
              <button
                type="submit"
                disabled={sending || uploadingImage || (!text.trim() && !imagePreview)}
                aria-label="Send message"
                className={`flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-[6px] border-0 px-3 font-sans text-[11px] font-semibold text-white transition-colors disabled:opacity-45 ${
                  isAdmin ? 'bg-[#dc2626] hover:bg-[#b91c1c]' : 'bg-accent hover:bg-accent-hover'
                }`}
              >
                <Send size={13} />
                <span className="hidden sm:inline">{sending ? '…' : 'Send'}</span>
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Full-size image lightbox */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setZoomImage(null);
          }}
        >
          <button
            type="button"
            onClick={() => setZoomImage(null)}
            aria-label="Close image preview"
            className="absolute top-4 right-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-0 bg-white/90 text-ink"
          >
            <X size={16} />
          </button>
          <img
            src={zoomImage}
            alt="Full preview"
            className="max-h-[86vh] max-w-[92vw] rounded-[10px] object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
