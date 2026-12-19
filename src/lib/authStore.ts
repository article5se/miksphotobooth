import { isReservedAdminName, makeSafeId, type SavedStrip, type UserAccount } from './types';

const ACCOUNTS_KEY = 'miksphotobooth_accounts_v1';
const ACTIVE_USER_KEY = 'miksphotobooth_active_user_v1';
const GALLERY_PREFIX = 'miksphotobooth_gallery_v1_';
const MAX_GALLERY_ITEMS = 12;

export const AVATAR_COLORS = [
  '#d96d45',
  '#7d9276',
  '#6c8294',
  '#b87a82',
  '#8c6a4a',
  '#564b43',
];

interface StoredAccount extends UserAccount {
  salt: string;
  passwordHash: string;
}

function readAccounts(): StoredAccount[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredAccount[]) : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccount[]): void {
  window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function toPublicAccount(account: StoredAccount): UserAccount {
  return {
    id: account.id,
    username: account.username,
    displayName: account.displayName,
    avatarColor: account.avatarColor,
    createdAt: account.createdAt,
  };
}

function generateSalt(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback simple digest for non-secure local contexts without crypto.subtle
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function getActiveAccount(): UserAccount | null {
  try {
    const activeId = window.localStorage.getItem(ACTIVE_USER_KEY);
    if (!activeId) return null;
    const match = readAccounts().find((acc) => acc.id === activeId);
    if (!match) return null;
    if (isReservedAdminName(match.displayName) || isReservedAdminName(match.username)) {
      return null;
    }
    return toPublicAccount(match);
  } catch {
    return null;
  }
}

export async function signUpAccount(params: {
  displayName: string;
  username: string;
  password: string;
  avatarColor: string;
}): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  const displayName = params.displayName.trim().slice(0, 32);
  const username = params.username.trim().toLowerCase().replace(/^@+/, '');
  const password = params.password;

  if (!displayName) {
    return { ok: false, error: 'Please enter your display name.' };
  }
  if (isReservedAdminName(displayName) || isReservedAdminName(username)) {
    return {
      ok: false,
      error: 'That name is reserved for the verified Admin:Miks account.',
    };
  }
  if (!/^[a-z0-9._-]{3,24}$/.test(username)) {
    return {
      ok: false,
      error: 'Username must be 3–24 characters using letters, numbers, dots, _ or -.',
    };
  }
  if (password.length < 4) {
    return { ok: false, error: 'Password must be at least 4 characters.' };
  }

  const accounts = readAccounts();
  if (accounts.some((acc) => acc.username === username)) {
    return { ok: false, error: `Username @${username} is already taken on this device.` };
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const newAccount: StoredAccount = {
    id: makeSafeId('usr'),
    username,
    displayName,
    avatarColor: AVATAR_COLORS.includes(params.avatarColor)
      ? params.avatarColor
      : AVATAR_COLORS[0],
    createdAt: Date.now(),
    salt,
    passwordHash,
  };

  try {
    writeAccounts([...accounts, newAccount]);
    window.localStorage.setItem(ACTIVE_USER_KEY, newAccount.id);
  } catch {
    return { ok: false, error: 'Could not save account in browser storage.' };
  }

  return { ok: true, user: toPublicAccount(newAccount) };
}

export async function logInAccount(params: {
  username: string;
  password: string;
}): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  const username = params.username.trim().toLowerCase().replace(/^@+/, '');
  if (!username || !params.password) {
    return { ok: false, error: 'Enter both your username and password.' };
  }

  const match = readAccounts().find((acc) => acc.username === username);
  if (!match) {
    return { ok: false, error: `No account found for @${username} on this device.` };
  }

  const candidateHash = await hashPassword(params.password, match.salt);
  if (candidateHash !== match.passwordHash) {
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }

  try {
    window.localStorage.setItem(ACTIVE_USER_KEY, match.id);
  } catch {
    return { ok: false, error: 'Could not start session in browser storage.' };
  }

  return { ok: true, user: toPublicAccount(match) };
}

export function logOutAccount(): void {
  try {
    window.localStorage.removeItem(ACTIVE_USER_KEY);
  } catch {
    // ignore storage errors
  }
}

function galleryKey(ownerId: string | null): string {
  return `${GALLERY_PREFIX}${ownerId || 'guest'}`;
}

export function readGallery(ownerId: string | null): SavedStrip[] {
  try {
    const raw = window.localStorage.getItem(galleryKey(ownerId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedStrip[]) : [];
  } catch {
    return [];
  }
}

export function saveToGallery(ownerId: string | null, item: SavedStrip): SavedStrip[] {
  const current = readGallery(ownerId);
  const next = [item, ...current].slice(0, MAX_GALLERY_ITEMS);

  try {
    window.localStorage.setItem(galleryKey(ownerId), JSON.stringify(next));
    return next;
  } catch {
    // Trim oldest entries if localStorage quota is tight
    let trimmed = next;
    while (trimmed.length > 1) {
      trimmed = trimmed.slice(0, -1);
      try {
        window.localStorage.setItem(galleryKey(ownerId), JSON.stringify(trimmed));
        return trimmed;
      } catch {
        // continue trimming
      }
    }
    return current;
  }
}

export function deleteFromGallery(ownerId: string | null, itemId: string): SavedStrip[] {
  const next = readGallery(ownerId).filter((item) => item.id !== itemId);
  try {
    window.localStorage.setItem(galleryKey(ownerId), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}
