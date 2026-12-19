import { type FormEvent, useState } from 'react';
import { Eye, EyeOff, Shield, X } from 'lucide-react';
import { AVATAR_COLORS, logInAccount, signUpAccount } from '../lib/authStore';
import { signInHallWithEmail, signUpHallWithEmail } from '../lib/communityService';
import type { UserAccount } from '../lib/types';

const COLOR_SWATCH_CLASS: Record<string, string> = {
  '#d96d45': 'bg-[#d96d45]',
  '#7d9276': 'bg-[#7d9276]',
  '#6c8294': 'bg-[#6c8294]',
  '#b87a82': 'bg-[#b87a82]',
  '#8c6a4a': 'bg-[#8c6a4a]',
  '#564b43': 'bg-[#564b43]',
};

interface AuthModalProps {
  initialMode: 'login' | 'signup';
  initialSection?: 'local' | 'hall';
  onClose: () => void;
  onSuccess: (user: UserAccount, mode: 'login' | 'signup') => void;
  onHallAuthSuccess?: (isAdmin: boolean, emailVerified: boolean) => void;
}

export function AuthModal({
  initialMode,
  initialSection = 'local',
  onClose,
  onSuccess,
  onHallAuthSuccess,
}: AuthModalProps) {
  const [section, setSection] = useState<'local' | 'hall'>(initialSection);
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);

    try {
      if (section === 'hall') {
        if (mode === 'signup') {
          const result = await signUpHallWithEmail({ displayName, email, password });
          if (!result.ok) {
            setError(result.error);
          } else {
            onHallAuthSuccess?.(result.isAdmin, result.user.emailVerified);
            onClose();
          }
        } else {
          const result = await signInHallWithEmail(email, password);
          if (!result.ok) {
            setError(result.error);
          } else {
            onHallAuthSuccess?.(result.isAdmin, result.user.emailVerified);
            onClose();
          }
        }
        return;
      }

      if (mode === 'signup') {
        const result = await signUpAccount({
          displayName,
          username,
          password,
          avatarColor,
        });
        if (!result.ok) {
          setError(result.error);
        } else {
          onSuccess(result.user, 'signup');
        }
      } else {
        const result = await logInAccount({ username, password });
        if (!result.ok) {
          setError(result.error);
        } else {
          onSuccess(result.user, 'login');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'signup' ? 'Create account' : 'Log in'}
      onClick={onClose}
    >
      <div
        className="animate-soft-rise relative w-full max-w-[395px] rounded-[14px] border border-line bg-surface p-6 shadow-[0_18px_50px_rgba(39,35,31,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-0 bg-mat text-ink hover:bg-mat-hover"
        >
          <X size={14} />
        </button>

        <p className="m-0 font-mono text-[9px] tracking-[1.3px] text-accent">
          {section === 'hall' ? 'CHAT HALL & ADMIN:MIKS' : 'MIKSPHOTOBOOTH ACCOUNT'}
        </p>
        <h2 className="m-0 mt-1 font-serif text-[26px] font-semibold text-ink">
          {section === 'hall'
            ? mode === 'signup'
              ? 'Join online hall'
              : 'Hall sign in'
            : mode === 'signup'
              ? 'Create your profile'
              : 'Welcome back'}
        </h2>
        <p className="m-0 mt-1 text-[12px] text-muted">
          {section === 'hall'
            ? 'Use your email & password for Chat Hall and Admin:Miks—works on any free hosting site.'
            : mode === 'signup'
              ? 'Save your name and keepsake gallery on this device.'
              : 'Log in to access your saved name and photo strip gallery.'}
        </p>

        {/* Account Type Switcher */}
        <div className="mt-3.5 grid grid-cols-2 rounded-[6px] border border-line bg-paper p-0.5">
          <button
            type="button"
            onClick={() => {
              setSection('local');
              setError('');
            }}
            className={`cursor-pointer rounded-[4px] border-0 py-1.5 font-sans text-[11px] font-semibold transition-colors ${
              section === 'local' ? 'bg-accent text-white' : 'bg-transparent text-muted hover:text-ink'
            }`}
          >
            Booth Profile
          </button>
          <button
            type="button"
            onClick={() => {
              setSection('hall');
              setError('');
            }}
            className={`flex cursor-pointer items-center justify-center gap-1 rounded-[4px] border-0 py-1.5 font-sans text-[11px] font-semibold transition-colors ${
              section === 'hall' ? 'bg-[#dc2626] text-white' : 'bg-transparent text-muted hover:text-ink'
            }`}
          >
            <Shield size={11} />
            Hall / Admin
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="mt-2.5 grid grid-cols-2 rounded-[6px] border border-line bg-paper p-0.5">
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`cursor-pointer rounded-[4px] border-0 py-1.5 font-sans text-[12px] font-semibold transition-colors ${
              mode === 'signup' ? 'bg-ink text-white' : 'bg-transparent text-muted hover:text-ink'
            }`}
          >
            Sign up
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`cursor-pointer rounded-[4px] border-0 py-1.5 font-sans text-[12px] font-semibold transition-colors ${
              mode === 'login' ? 'bg-ink text-white' : 'bg-transparent text-muted hover:text-ink'
            }`}
          >
            Log in
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 flex flex-col gap-3">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block font-mono text-[9px] tracking-[1.1px] text-muted">
                DISPLAY NAME
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value.slice(0, 32))}
                placeholder="e.g. Mik"
                autoComplete="name"
                className="w-full rounded-[6px] border border-line bg-paper px-3 py-2 font-sans text-[13px] text-ink outline-none focus:border-accent"
              />
            </div>
          )}

          {section === 'hall' ? (
            <div>
              <label className="mb-1 block font-mono text-[9px] tracking-[1.1px] text-muted">
                EMAIL
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full rounded-[6px] border border-line bg-paper px-3 py-2 font-sans text-[13px] text-ink outline-none focus:border-[#dc2626]"
              />
            </div>
          ) : (
            <div>
              <label className="mb-1 block font-mono text-[9px] tracking-[1.1px] text-muted">
                USERNAME
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. mik.booth"
                autoComplete="username"
                className="w-full rounded-[6px] border border-line bg-paper px-3 py-2 font-sans text-[13px] text-ink outline-none focus:border-accent"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block font-mono text-[9px] tracking-[1.1px] text-muted">
              PASSWORD
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={section === 'hall' ? 'At least 6 characters' : 'At least 4 characters'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                className="w-full rounded-[6px] border border-line bg-paper py-2 pr-9 pl-3 font-sans text-[13px] text-ink outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer border-0 bg-transparent p-0 text-muted hover:text-ink"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {section === 'local' && mode === 'signup' && (
            <div>
              <label className="mb-1.5 block font-mono text-[9px] tracking-[1.1px] text-muted">
                PROFILE COLOR
              </label>
              <div className="flex items-center gap-2">
                {AVATAR_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Choose color ${hex}`}
                    onClick={() => setAvatarColor(hex)}
                    className={`h-6 w-6 cursor-pointer rounded-full border-0 transition-transform hover:scale-110 ${
                      COLOR_SWATCH_CLASS[hex] ?? 'bg-accent'
                    } ${avatarColor === hex ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''}`}
                  />
                ))}
              </div>
            </div>
          )}

          {error && (
            <p className="m-0 rounded-[5px] bg-[#fbeae4] px-3 py-2 text-[11px] text-[#a33e23]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`mt-1 cursor-pointer rounded-[6px] border-0 py-2.5 font-sans text-[13px] font-semibold text-white transition-colors disabled:opacity-50 ${
              section === 'hall' ? 'bg-[#dc2626] hover:bg-[#b91c1c]' : 'bg-accent hover:bg-accent-hover'
            }`}
          >
            {submitting
              ? 'Please wait…'
              : mode === 'signup'
                ? 'Create account ✳'
                : 'Log in ↗'}
          </button>
        </form>

        <p className="m-0 mt-3 text-center text-[10px] leading-relaxed text-muted">
          The name <strong className="text-[#dc2626]">Admin:Miks</strong> is reserved exclusively for
          the verified booth owner account.
        </p>
      </div>
    </div>
  );
}

