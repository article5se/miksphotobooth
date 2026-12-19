import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export type LayoutCount = 1 | 2 | 3 | 4 | 6 | 8;
export type DesignId =
  | 'cream'
  | 'film'
  | 'terracotta'
  | 'sage'
  | 'blush'
  | 'sky'
  | 'vintage'
  | 'blur'
  | 'mist';
export type PairStyle = 'duo' | 'alternate';
export type SessionStatus = 'invited' | 'active' | 'ended';
export type MemberRole = 'host' | 'guest';

export interface DirectoryUser {
  uid: string;
  displayName: string;
  photoURL: string;
}

export interface PairSession {
  id: string;
  hostUid: string;
  guestUid: string;
  memberUids: string[];
  hostName: string;
  guestName: string;
  hostAvatar: string;
  guestAvatar: string;
  status: SessionStatus;
  layoutCount: LayoutCount;
  designId: DesignId;
  pairStyle: PairStyle;
  caption: string;
  showDate: boolean;
  roundId: string;
  countdownSeq: number;
  countdownTargetMs: number;
  activeShotIndex: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PairFrame {
  id: string;
  sessionId: string;
  roundId: string;
  shotIndex: number;
  authorUid: string;
  role: MemberRole;
  imageData: string;
}

export interface BoothConfig {
  layoutCount: LayoutCount;
  designId: DesignId;
  pairStyle: PairStyle;
  caption: string;
  showDate: boolean;
}

const VALID_ID_CHARS = /[^a-zA-Z0-9_-]/g;

export function makeSafeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${randomPart}`.replace(VALID_ID_CHARS, '').slice(0, 60);
}

export function sanitizeDisplayName(name: string | null | undefined, email?: string | null): string {
  const raw = (name ?? '').trim() || (email ? email.split('@')[0] : '') || 'Friend';
  return raw.slice(0, 80);
}

export function sanitizePhotoUrl(url: string | null | undefined): string {
  const raw = (url ?? '').trim();
  if (!raw || raw.length > 500) return '';
  return raw.startsWith('https://') || raw.startsWith('http://') ? raw : '';
}

export function sanitizeCaption(caption: string): string {
  return caption.slice(0, 40);
}

export async function hashEmail(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  const bytes = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function syncSignedInUser(user: User): Promise<void> {
  if (!user.email || !user.emailVerified) {
    throw new Error('Please sign in with a verified Gmail account.');
  }

  const email = user.email.trim().toLowerCase().slice(0, 254);
  const emailHash = await hashEmail(email);
  const displayName = sanitizeDisplayName(user.displayName, email);
  const photoURL = sanitizePhotoUrl(user.photoURL);

  const userPath = `users/${user.uid}`;
  try {
    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      email,
      displayName,
      photoURL,
      emailHash,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  const dirPath = `emailDirectory/${emailHash}`;
  try {
    await setDoc(doc(db, 'emailDirectory', emailHash), {
      uid: user.uid,
      displayName,
      photoURL,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, dirPath);
  }
}

export async function findUserByGmail(rawEmail: string): Promise<DirectoryUser | null> {
  const normalized = rawEmail.trim().toLowerCase();
  if (!normalized || !normalized.includes('@')) {
    return null;
  }

  const emailHash = await hashEmail(normalized);
  const path = `emailDirectory/${emailHash}`;
  try {
    const snap = await getDoc(doc(db, 'emailDirectory', emailHash));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid),
      displayName: String(data.displayName || 'Friend'),
      photoURL: String(data.photoURL || ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createPairInvite(
  hostUser: User,
  guest: DirectoryUser,
  config: BoothConfig,
): Promise<string> {
  const sessionId = makeSafeId('pair');
  const roundId = makeSafeId('rnd');
  const path = `pairSessions/${sessionId}`;

  try {
    await setDoc(doc(db, 'pairSessions', sessionId), {
      hostUid: hostUser.uid,
      guestUid: guest.uid,
      memberUids: [hostUser.uid, guest.uid],
      hostName: sanitizeDisplayName(hostUser.displayName, hostUser.email),
      guestName: sanitizeDisplayName(guest.displayName),
      hostAvatar: sanitizePhotoUrl(hostUser.photoURL),
      guestAvatar: sanitizePhotoUrl(guest.photoURL),
      status: 'invited',
      layoutCount: config.layoutCount,
      designId: config.designId,
      pairStyle: config.pairStyle,
      caption: sanitizeCaption(config.caption),
      showDate: config.showDate,
      roundId,
      countdownSeq: 0,
      countdownTargetMs: 0,
      activeShotIndex: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return sessionId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function acceptPairInvite(sessionId: string): Promise<void> {
  const path = `pairSessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'pairSessions', sessionId), {
      status: 'active',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function endPairSession(sessionId: string): Promise<void> {
  const path = `pairSessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'pairSessions', sessionId), {
      status: 'ended',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePairBoothConfig(
  sessionId: string,
  config: BoothConfig,
): Promise<void> {
  const path = `pairSessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'pairSessions', sessionId), {
      layoutCount: config.layoutCount,
      designId: config.designId,
      pairStyle: config.pairStyle,
      caption: sanitizeCaption(config.caption),
      showDate: config.showDate,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function triggerPairCountdown(
  sessionId: string,
  roundId: string,
  nextSeq: number,
  targetMs: number,
  activeShotIndex: number,
): Promise<void> {
  const path = `pairSessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'pairSessions', sessionId), {
      roundId,
      countdownSeq: nextSeq,
      countdownTargetMs: Math.round(targetMs),
      activeShotIndex,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function uploadPairFrame(
  sessionId: string,
  roundId: string,
  shotIndex: number,
  authorUid: string,
  role: MemberRole,
  imageData: string,
): Promise<void> {
  if (imageData.length > 160000) {
    throw new Error('Captured photo is too large to sync.');
  }
  const frameId = `${roundId}_s${shotIndex}_${role}`.replace(VALID_ID_CHARS, '').slice(0, 120);
  const path = `pairSessions/${sessionId}/frames/${frameId}`;
  try {
    await setDoc(doc(db, 'pairSessions', sessionId, 'frames', frameId), {
      sessionId,
      roundId,
      shotIndex,
      authorUid,
      role,
      imageData,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeMyPairSessions(
  uid: string,
  onChange: (sessions: PairSession[]) => void,
  onError: (err: unknown) => void,
): () => void {
  const path = 'pairSessions';
  const q = query(
    collection(db, path),
    where('memberUids', 'array-contains', uid),
    limit(15),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: PairSession[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          hostUid: String(data.hostUid),
          guestUid: String(data.guestUid),
          memberUids: Array.isArray(data.memberUids) ? data.memberUids.map(String) : [],
          hostName: String(data.hostName || 'Host'),
          guestName: String(data.guestName || 'Guest'),
          hostAvatar: String(data.hostAvatar || ''),
          guestAvatar: String(data.guestAvatar || ''),
          status: (data.status as SessionStatus) || 'invited',
          layoutCount: ([1, 2, 3, 4, 6, 8].includes(Number(data.layoutCount))
            ? Number(data.layoutCount)
            : 3) as LayoutCount,
          designId: (data.designId as DesignId) || 'cream',
          pairStyle: (data.pairStyle as PairStyle) || 'duo',
          caption: String(data.caption ?? 'LITTLE MOMENTS ✳'),
          showDate: Boolean(data.showDate),
          roundId: String(data.roundId || 'init'),
          countdownSeq: Number(data.countdownSeq || 0),
          countdownTargetMs: Number(data.countdownTargetMs || 0),
          activeShotIndex: Number(data.activeShotIndex || 0),
          createdAt: data.createdAt as Timestamp | undefined,
          updatedAt: data.updatedAt as Timestamp | undefined,
        };
      });

      items.sort((a, b) => {
        const am = a.updatedAt?.toMillis?.() ?? 0;
        const bm = b.updatedAt?.toMillis?.() ?? 0;
        return bm - am;
      });

      onChange(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}

export function subscribeRoundFrames(
  sessionId: string,
  roundId: string,
  onChange: (frames: PairFrame[]) => void,
  onError: (err: unknown) => void,
): () => void {
  const path = `pairSessions/${sessionId}/frames`;
  const q = query(
    collection(db, 'pairSessions', sessionId, 'frames'),
    where('roundId', '==', roundId),
    limit(20),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const frames: PairFrame[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          sessionId: String(data.sessionId),
          roundId: String(data.roundId),
          shotIndex: Number(data.shotIndex || 0),
          authorUid: String(data.authorUid),
          role: (data.role as MemberRole) === 'guest' ? 'guest' : 'host',
          imageData: String(data.imageData || ''),
        };
      });
      onChange(frames);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}
