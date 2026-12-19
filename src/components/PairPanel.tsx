import { type FormEvent, useState } from 'react';
import type { User } from 'firebase/auth';
import { LogOut, Search, UserPlus, Users, X, Check } from 'lucide-react';
import type { PairSession, PairStyle } from '../lib/pairService';

interface PairPanelProps {
  authReady: boolean;
  user: User | null;
  authBusy: boolean;
  authError: string;
  onSignIn: () => void;
  onSignOut: () => void;
  incomingInvites: PairSession[];
  outgoingInvites: PairSession[];
  activeSession: PairSession | null;
  pairStyle: PairStyle;
  onChangePairStyle: (style: PairStyle) => void;
  onInviteByEmail: (email: string) => Promise<{ ok: boolean; message: string }>;
  onAcceptInvite: (sessionId: string) => void;
  onEndSession: (sessionId: string) => void;
  busy: boolean;
}

function Avatar({ name, src }: { name: string; src?: string }) {
  const initial = (name.trim()[0] || '?').toUpperCase();
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        className="h-7 w-7 rounded-full border border-line object-cover"
      />
    );
  }
  return (
    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-mat font-mono text-[11px] font-medium text-ink">
      {initial}
    </span>
  );
}

export function PairPanel({
  authReady,
  user,
  authBusy,
  authError,
  onSignIn,
  onSignOut,
  incomingInvites,
  outgoingInvites,
  activeSession,
  pairStyle,
  onChangePairStyle,
  onInviteByEmail,
  onAcceptInvite,
  onEndSession,
  busy,
}: PairPanelProps) {
  const [emailInput, setEmailInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const cleaned = emailInput.trim();
    if (!cleaned || searching) return;
    setSearching(true);
    setFeedback(null);
    const result = await onInviteByEmail(cleaned);
    setFeedback({ ok: result.ok, text: result.message });
    if (result.ok) {
      setEmailInput('');
    }
    setSearching(false);
  };

  if (!authReady) {
    return null;
  }

  // Signed-out state
  if (!user) {
    return (
      <section className="mb-[18px] flex flex-col items-start justify-between gap-3 rounded-[13px] border border-line bg-surface px-[15px] py-[13px] sm:flex-row sm:items-center md:px-[18px]">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] bg-mat text-accent">
            <Users size={16} />
          </span>
          <div>
            <p className="m-0 font-mono text-[9px] tracking-[1.3px] text-accent">
              DUO BOOTH · ANY DISTANCE
            </p>
            <p className="m-0 mt-0.5 text-[12px] text-muted">
              Sign in with Gmail to search a friend&apos;s email and snap a strip together.
            </p>
            {authError && (
              <p className="m-0 mt-1 text-[11px] text-[#b4482a]">{authError}</p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onSignIn}
          disabled={authBusy}
          className="shrink-0 cursor-pointer rounded-[5px] border border-line bg-paper px-4 py-2.5 font-sans text-[12px] font-semibold text-ink transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          {authBusy ? 'Signing in…' : 'Sign in with Gmail'}
        </button>
      </section>
    );
  }

  // Active paired session state
  if (activeSession) {
    const isHost = activeSession.hostUid === user.uid;
    const partnerName = isHost ? activeSession.guestName : activeSession.hostName;
    const partnerAvatar = isHost ? activeSession.guestAvatar : activeSession.hostAvatar;
    const myName = isHost ? activeSession.hostName : activeSession.guestName;
    const myAvatar = isHost ? activeSession.hostAvatar : activeSession.guestAvatar;

    return (
      <section className="mb-[18px] flex flex-col justify-between gap-3 rounded-[13px] border border-accent/35 bg-surface px-[15px] py-[12px] md:flex-row md:items-center md:px-[18px]">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            <Avatar name={myName} src={myAvatar} />
            <Avatar name={partnerName} src={partnerAvatar} />
          </div>
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[9px] tracking-[1.2px] text-accent">
              <span className="inline-block h-[6px] w-[6px] rounded-full bg-live" />
              PAIRED DUO SESSION
            </div>
            <p className="m-0 mt-0.5 text-[12px] font-medium text-ink">
              You &amp; <span className="font-semibold">{partnerName}</span>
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
            disabled={busy}
            onClick={() => onEndSession(activeSession.id)}
            className="cursor-pointer rounded-[5px] border border-line bg-mat px-3 py-1.5 font-sans text-[11px] font-semibold text-ink transition-colors hover:bg-mat-hover disabled:opacity-50"
          >
            Leave pair
          </button>

          <button
            type="button"
            onClick={onSignOut}
            disabled={busy}
            title="Sign out"
            className="flex cursor-pointer items-center gap-1 border-0 bg-transparent px-1.5 py-1 font-sans text-[11px] text-muted hover:text-ink disabled:opacity-50"
          >
            <LogOut size={13} />
          </button>
        </div>
      </section>
    );
  }

  // Signed in, idle (search friend by Gmail & manage invites)
  return (
    <section className="mb-[18px] rounded-[13px] border border-line bg-surface px-[15px] py-[13px] md:px-[18px]">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div className="flex items-center gap-2.5">
          <Avatar name={user.displayName || user.email || 'You'} src={user.photoURL || ''} />
          <div className="min-w-0">
            <p className="m-0 truncate text-[12px] font-semibold text-ink">
              {user.displayName || 'Signed in'}
            </p>
            <p className="m-0 truncate font-mono text-[10px] text-muted">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="ml-2 flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-sans text-[11px] text-muted hover:text-ink"
          >
            <LogOut size={12} />
            Sign out
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex w-full gap-2 md:w-auto">
          <div className="relative flex-1 md:w-[270px]">
            <Search
              size={13}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted"
            />
            <input
              type="email"
              value={emailInput}
              onChange={(e) => {
                setEmailInput(e.target.value);
                if (feedback) setFeedback(null);
              }}
              placeholder="Search friend's Gmail…"
              aria-label="Friend's Gmail address"
              className="w-full rounded-[5px] border border-line bg-paper py-2 pr-3 pl-8 font-sans text-[12px] text-ink outline-none placeholder:text-muted/75 focus:border-accent"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !emailInput.trim()}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[5px] border-0 bg-ink px-3.5 py-2 font-sans text-[12px] font-semibold text-white transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <UserPlus size={13} />
            {searching ? 'Finding…' : 'Pair'}
          </button>
        </form>
      </div>

      {feedback && (
        <p
          className={`m-0 mt-2 text-[11px] ${
            feedback.ok ? 'text-[#55744a]' : 'text-[#b4482a]'
          }`}
        >
          {feedback.text}
        </p>
      )}

      {(incomingInvites.length > 0 || outgoingInvites.length > 0) && (
        <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
          {incomingInvites.map((invite) => (
            <div
              key={invite.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[7px] bg-paper px-3 py-2"
            >
              <div className="flex items-center gap-2">
                <Avatar name={invite.hostName} src={invite.hostAvatar} />
                <span className="text-[12px] text-ink">
                  <strong>{invite.hostName}</strong> wants to take a photo strip with you
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onAcceptInvite(invite.id)}
                  className="flex cursor-pointer items-center gap-1 rounded-[5px] border-0 bg-accent px-3 py-1.5 font-sans text-[11px] font-semibold text-white hover:bg-accent-hover"
                >
                  <Check size={12} />
                  Accept
                </button>
                <button
                  type="button"
                  onClick={() => onEndSession(invite.id)}
                  className="flex cursor-pointer items-center gap-1 rounded-[5px] border-0 bg-mat px-2.5 py-1.5 font-sans text-[11px] font-semibold text-ink hover:bg-mat-hover"
                >
                  <X size={12} />
                  Decline
                </button>
              </div>
            </div>
          ))}

          {outgoingInvites.map((invite) => (
            <div
              key={invite.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[7px] bg-paper px-3 py-2"
            >
              <div className="flex items-center gap-2">
                <Avatar name={invite.guestName} src={invite.guestAvatar} />
                <span className="text-[12px] text-muted">
                  Invite sent to <strong className="text-ink">{invite.guestName}</strong> — waiting
                  to accept…
                </span>
              </div>
              <button
                type="button"
                onClick={() => onEndSession(invite.id)}
                className="cursor-pointer rounded-[5px] border-0 bg-mat px-2.5 py-1 font-sans text-[11px] font-medium text-ink hover:bg-mat-hover"
              >
                Cancel
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
