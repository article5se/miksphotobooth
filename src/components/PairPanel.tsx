import { type FormEvent, useEffect, useState } from 'react';
import { Check, Copy, Link2, MessageCircle, Users, X } from 'lucide-react';
import { buildInviteUrl, normalizeRoomCode } from '../lib/roomConnection';
import type { PairStyle, RoomState } from '../lib/types';

interface PairPanelProps {
  roomState: RoomState;
  roomCode: string;
  initialJoinCode: string;
  myName: string;
  onChangeMyName: (name: string) => void;
  partnerName: string;
  partnerCameraReady: boolean;
  pairStyle: PairStyle;
  onChangePairStyle: (style: PairStyle) => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onLeaveRoom: () => void;
  roomError: string;
  busy: boolean;
  chatOpen: boolean;
  unreadCount: number;
  onToggleChat: () => void;
}

function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => false);
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return Promise.resolve(ok);
  } catch {
    return Promise.resolve(false);
  }
}

export function PairPanel({
  roomState,
  roomCode,
  initialJoinCode,
  myName,
  onChangeMyName,
  partnerName,
  partnerCameraReady,
  pairStyle,
  onChangePairStyle,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  roomError,
  busy,
  chatOpen,
  unreadCount,
  onToggleChat,
}: PairPanelProps) {
  const [joinInput, setJoinInput] = useState(initialJoinCode);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  useEffect(() => {
    if (initialJoinCode) {
      setJoinInput(initialJoinCode);
    }
  }, [initialJoinCode]);

  const handleCopy = async (type: 'code' | 'link') => {
    const value = type === 'code' ? roomCode : buildInviteUrl(roomCode);
    const ok = await copyText(value);
    if (ok) {
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 1800);
    }
  };

  const handleJoinSubmit = (event: FormEvent) => {
    event.preventDefault();
    const normalized = normalizeRoomCode(joinInput);
    if (normalized.length === 6) {
      onJoinRoom(normalized);
    }
  };

  // Connected duo room
  if (roomState === 'connected') {
    return (
      <section className="mb-[18px] flex flex-col justify-between gap-3 rounded-[13px] border border-accent/35 bg-surface px-[15px] py-[12px] md:flex-row md:items-center md:px-[18px]">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mat font-mono text-[11px] font-semibold text-accent">
            ✳
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[9px] tracking-[1.2px] text-accent">
              <span className="inline-block h-[6px] w-[6px] rounded-full bg-live" />
              <span>PAIRED · ROOM {roomCode}</span>
              <span className="text-muted">
                · {partnerCameraReady ? 'Partner cam ready' : 'Partner cam off'}
              </span>
            </div>
            <p className="m-0 mt-0.5 text-[12px] font-medium text-ink">
              You &amp; <strong className="font-semibold">{partnerName}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-[5px] border border-line bg-paper p-0.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => onChangePairStyle('duo')}
              className={`cursor-pointer rounded-[4px] border-0 px-2.5 py-1.5 font-sans text-[11px] font-medium transition-colors disabled:opacity-50 ${
                pairStyle === 'duo'
                  ? 'bg-ink text-white'
                  : 'bg-transparent text-muted hover:text-ink'
              }`}
            >
              Side-by-side
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onChangePairStyle('alternate')}
              className={`cursor-pointer rounded-[4px] border-0 px-2.5 py-1.5 font-sans text-[11px] font-medium transition-colors disabled:opacity-50 ${
                pairStyle === 'alternate'
                  ? 'bg-ink text-white'
                  : 'bg-transparent text-muted hover:text-ink'
              }`}
            >
              Take turns
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleChat}
            className={`relative flex cursor-pointer items-center gap-1.5 rounded-[5px] border px-3 py-1.5 font-sans text-[11px] font-semibold transition-colors ${
              chatOpen
                ? 'border-accent bg-accent text-white'
                : 'border-line bg-paper text-ink hover:border-accent'
            }`}
          >
            <MessageCircle size={12} />
            Chat
            {!chatOpen && unreadCount > 0 && (
              <span className="ml-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 font-mono text-[9px] text-white">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onLeaveRoom}
            className="cursor-pointer rounded-[5px] border border-line bg-mat px-3 py-1.5 font-sans text-[11px] font-semibold text-ink transition-colors hover:bg-mat-hover disabled:opacity-50"
          >
            Leave room
          </button>
        </div>
      </section>
    );
  }

  // Waiting for friend to join
  if (roomState === 'waiting' || roomState === 'creating' || roomState === 'joining') {
    const isWaiting = roomState === 'waiting';
    return (
      <section className="mb-[18px] rounded-[13px] border border-accent/35 bg-surface px-[15px] py-[13px] md:px-[18px]">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] bg-mat text-accent">
              <Users size={16} />
            </span>
            <div>
              <p className="m-0 font-mono text-[9px] tracking-[1.3px] text-accent">
                {roomState === 'creating'
                  ? 'CREATING ROOM…'
                  : roomState === 'joining'
                    ? `JOINING ROOM ${roomCode}…`
                    : 'WAITING FOR FRIEND'}
              </p>
              {isWaiting ? (
                <p className="m-0 mt-0.5 text-[12px] text-muted">
                  Share code{' '}
                  <strong className="rounded bg-paper px-1.5 py-0.5 font-mono text-[13px] tracking-[2px] text-ink">
                    {roomCode}
                  </strong>{' '}
                  or send the invite link.
                </p>
              ) : (
                <p className="m-0 mt-0.5 text-[12px] text-muted">
                  Connecting directly browser-to-browser…
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isWaiting && (
              <>
                <button
                  type="button"
                  onClick={() => void handleCopy('code')}
                  className="flex cursor-pointer items-center gap-1.5 rounded-[5px] border border-line bg-paper px-3 py-1.5 font-sans text-[11px] font-semibold text-ink transition-colors hover:border-accent"
                >
                  {copiedType === 'code' ? <Check size={12} /> : <Copy size={12} />}
                  {copiedType === 'code' ? 'Copied' : 'Copy code'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopy('link')}
                  className="flex cursor-pointer items-center gap-1.5 rounded-[5px] border-0 bg-accent px-3 py-1.5 font-sans text-[11px] font-semibold text-white transition-colors hover:bg-accent-hover"
                >
                  {copiedType === 'link' ? <Check size={12} /> : <Link2 size={12} />}
                  {copiedType === 'link' ? 'Link copied' : 'Copy invite link'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onLeaveRoom}
              className="flex cursor-pointer items-center gap-1 rounded-[5px] border-0 bg-mat px-2.5 py-1.5 font-sans text-[11px] font-semibold text-ink hover:bg-mat-hover"
            >
              <X size={12} />
              Cancel
            </button>
          </div>
        </div>
        {roomError && <p className="m-0 mt-2 text-[11px] text-[#b4482a]">{roomError}</p>}
      </section>
    );
  }

  // Idle state: Create room or Join with code/link (zero login!)
  return (
    <section className="mb-[18px] rounded-[13px] border border-line bg-surface px-[15px] py-[13px] md:px-[18px]">
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] bg-mat text-accent">
            <Users size={16} />
          </span>
          <div>
            <p className="m-0 font-mono text-[9px] tracking-[1.3px] text-accent">
              DUO BOOTH · NO LOGIN NEEDED
            </p>
            <p className="m-0 mt-0.5 text-[12px] text-muted">
              Create a room code or paste your friend&apos;s code to snap together from anywhere.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={myName}
            onChange={(e) => onChangeMyName(e.target.value.slice(0, 32))}
            placeholder="Your name"
            aria-label="Your display name"
            className="w-[116px] rounded-[5px] border border-line bg-paper px-2.5 py-2 font-sans text-[12px] text-ink outline-none placeholder:text-muted/75 focus:border-accent"
          />

          <button
            type="button"
            onClick={onCreateRoom}
            className="shrink-0 cursor-pointer rounded-[5px] border-0 bg-ink px-3.5 py-2 font-sans text-[12px] font-semibold text-white transition-colors hover:bg-accent"
          >
            Create room
          </button>

          <form onSubmit={handleJoinSubmit} className="flex items-center gap-1.5">
            <input
              type="text"
              value={joinInput}
              onChange={(e) => setJoinInput(normalizeRoomCode(e.target.value))}
              placeholder="CODE"
              aria-label="6-character room code"
              maxLength={6}
              className="w-[86px] rounded-[5px] border border-line bg-paper px-2.5 py-2 text-center font-mono text-[12px] tracking-[1.5px] text-ink uppercase outline-none placeholder:text-muted/60 focus:border-accent"
            />
            <button
              type="submit"
              disabled={joinInput.length !== 6}
              className="shrink-0 cursor-pointer rounded-[5px] border border-line bg-mat px-3 py-2 font-sans text-[12px] font-semibold text-ink transition-colors hover:bg-mat-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              Join
            </button>
          </form>
        </div>
      </div>

      {initialJoinCode && (
        <p className="m-0 mt-2 text-[11px] text-[#55744a]">
          Invite code <strong className="font-mono tracking-[1px]">{initialJoinCode}</strong> is
          ready — click <strong>Join</strong> to connect with your friend.
        </p>
      )}
      {roomError && <p className="m-0 mt-2 text-[11px] text-[#b4482a]">{roomError}</p>}
    </section>
  );
}
