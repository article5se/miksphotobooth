import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ADMIN_COLOR,
  ADMIN_DISPLAY_NAME,
  ADMIN_EMAIL,
  type BroadcastSeverity,
  type HallAnnouncement,
  type HallChatMessage,
  type HallSettings,
  isReservedAdminName,
  makeSafeId,
} from './types';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const ANNOUNCEMENTS_COL = 'announcements';
const CHAT_HALL_COL = 'chatHallMessages';
const HALL_SETTINGS_COL = 'hallSettings';
const HALL_SETTINGS_ID = 'main';
const MAX_CHAT_IMAGE_CHARS = 158000;

export function isVerifiedAdminUser(user: User | null | undefined): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase(),
  );
}

export function isSafeChatImageUrl(src: string): boolean {
  if (!src) return false;
  return /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(src) && src.length <= 160000;
}

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (value && typeof (value as { toMillis?: () => number }).toMillis === 'function') {
    return (value as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function formatHallAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  if (code === 'auth/operation-not-allowed') {
    return 'Enable Email/Password in Firebase Console → Authentication → Sign-in method to activate online Chat Hall & Admin Hall.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Incorrect email or password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'That email is already registered. Try logging in instead.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  return 'Could not sign in right now. Please try again.';
}

export async function signInHallWithEmail(
  email: string,
  password: string,
): Promise<{ ok: true; user: User; isAdmin: boolean } | { ok: false; error: string }> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !password) {
    return { ok: false, error: 'Enter both your email and password.' };
  }
  try {
    const result = await signInWithEmailAndPassword(auth, cleanEmail, password);
    return {
      ok: true,
      user: result.user,
      isAdmin: isVerifiedAdminUser(result.user),
    };
  } catch (err) {
    return { ok: false, error: formatHallAuthError(err) };
  }
}

export async function signUpHallWithEmail(params: {
  displayName: string;
  email: string;
  password: string;
}): Promise<{ ok: true; user: User; isAdmin: boolean } | { ok: false; error: string }> {
  const cleanName = params.displayName.trim().slice(0, 32);
  const cleanEmail = params.email.trim();
  const isOwnerEmail = cleanEmail.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  if (!cleanName && !isOwnerEmail) {
    return { ok: false, error: 'Please enter your display name.' };
  }
  if (!isOwnerEmail && isReservedAdminName(cleanName)) {
    return {
      ok: false,
      error: 'That name is reserved exclusively for the verified Admin:Miks account.',
    };
  }
  if (!cleanEmail || params.password.length < 6) {
    return { ok: false, error: 'Enter a valid email and a password of at least 6 characters.' };
  }

  try {
    const result = await createUserWithEmailAndPassword(auth, cleanEmail, params.password);
    await updateProfile(result.user, {
      displayName: isOwnerEmail ? ADMIN_DISPLAY_NAME : cleanName,
    });
    await sendEmailVerification(result.user).catch(() => {
      // non-fatal; user can resend verification later
    });
    return {
      ok: true,
      user: result.user,
      isAdmin: isVerifiedAdminUser(result.user),
    };
  } catch (err) {
    return { ok: false, error: formatHallAuthError(err) };
  }
}

export async function resendHallVerification(): Promise<{ ok: boolean; error?: string }> {
  const user = auth.currentUser;
  if (!user) return { ok: false, error: 'Not signed in.' };
  try {
    await sendEmailVerification(user);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatHallAuthError(err) };
  }
}

export async function reloadCurrentHallUser(): Promise<User | null> {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    await user.reload();
    return auth.currentUser;
  } catch {
    return user;
  }
}

export async function signOutHall(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // ignore sign-out errors
  }
}

export function subscribeHallSettings(
  onUpdate: (settings: HallSettings) => void,
): () => void {
  const ref = doc(db, HALL_SETTINGS_COL, HALL_SETTINGS_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onUpdate({ chatOpen: true, updatedByUid: '', updatedAtMs: 0 });
        return;
      }
      const d = snap.data();
      onUpdate({
        chatOpen: d.chatOpen !== false,
        updatedByUid: String(d.updatedByUid ?? ''),
        updatedAtMs: toMillis(d.updatedAt),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `${HALL_SETTINGS_COL}/${HALL_SETTINGS_ID}`);
    },
  );
}

export async function setHallChatOpen(open: boolean): Promise<void> {
  const user = auth.currentUser;
  if (!isVerifiedAdminUser(user)) {
    throw new Error('Only the verified Admin:Miks account can update Chat Hall settings.');
  }
  const path = `${HALL_SETTINGS_COL}/${HALL_SETTINGS_ID}`;
  try {
    await setDoc(doc(db, HALL_SETTINGS_COL, HALL_SETTINGS_ID), {
      chatOpen: open,
      updatedByUid: user!.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeAnnouncements(
  isAdmin: boolean,
  onUpdate: (items: HallAnnouncement[]) => void,
): () => void {
  const q = isAdmin
    ? query(collection(db, ANNOUNCEMENTS_COL), orderBy('createdAt', 'desc'), limit(20))
    : query(
        collection(db, ANNOUNCEMENTS_COL),
        where('active', '==', true),
        orderBy('createdAt', 'desc'),
        limit(10),
      );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: HallAnnouncement[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const sev = d.severity;
        return {
          id: docSnap.id,
          title: String(d.title ?? ''),
          message: String(d.message ?? ''),
          severity: sev === 'important' || sev === 'event' ? sev : 'info',
          active: Boolean(d.active),
          authorUid: String(d.authorUid ?? ''),
          authorName: String(d.authorName ?? ADMIN_DISPLAY_NAME),
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        };
      });
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, ANNOUNCEMENTS_COL);
    },
  );
}

export async function publishAnnouncement(params: {
  title: string;
  message: string;
  severity: BroadcastSeverity;
}): Promise<void> {
  const user = auth.currentUser;
  if (!isVerifiedAdminUser(user)) {
    throw new Error('Only the verified Admin:Miks account can send global notifications.');
  }
  const title = params.title.trim().slice(0, 80);
  const message = params.message.trim().slice(0, 320);
  if (!title || !message) {
    throw new Error('Enter both a notification title and message.');
  }
  const id = makeSafeId('ann');
  try {
    await setDoc(doc(db, ANNOUNCEMENTS_COL, id), {
      title,
      message,
      severity: params.severity,
      active: true,
      authorUid: user!.uid,
      authorName: ADMIN_DISPLAY_NAME,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${ANNOUNCEMENTS_COL}/${id}`);
  }
}

export async function toggleAnnouncementActive(id: string, active: boolean): Promise<void> {
  const user = auth.currentUser;
  if (!isVerifiedAdminUser(user)) {
    throw new Error('Only Admin:Miks can update announcements.');
  }
  try {
    await updateDoc(doc(db, ANNOUNCEMENTS_COL, id), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ANNOUNCEMENTS_COL}/${id}`);
  }
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const user = auth.currentUser;
  if (!isVerifiedAdminUser(user)) {
    throw new Error('Only Admin:Miks can delete announcements.');
  }
  try {
    await deleteDoc(doc(db, ANNOUNCEMENTS_COL, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${ANNOUNCEMENTS_COL}/${id}`);
  }
}

export function subscribeChatHall(
  onUpdate: (messages: HallChatMessage[]) => void,
): () => void {
  const q = query(
    collection(db, CHAT_HALL_COL),
    where('visibility', '==', 'public'),
    orderBy('createdAt', 'desc'),
    limit(60),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: HallChatMessage[] = snapshot.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            authorUid: String(d.authorUid ?? ''),
            senderName: String(d.senderName ?? 'Guest'),
            senderColor: /^#[0-9a-fA-F]{6}$/.test(String(d.senderColor ?? ''))
              ? String(d.senderColor)
              : '#d96d45',
            isAdmin: Boolean(d.isAdmin),
            text: String(d.text ?? ''),
            imageData: typeof d.imageData === 'string' && isSafeChatImageUrl(d.imageData) ? d.imageData : '',
            visibility: 'public' as const,
            createdAtMs: toMillis(d.createdAt),
          };
        })
        .reverse();
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, CHAT_HALL_COL);
    },
  );
}

export async function compressChatImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, or WebP).');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image is too large (max 10 MB).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image.'));
      el.src = objectUrl;
    });

    const attempts: Array<[number, number]> = [
      [640, 0.72],
      [560, 0.62],
      [480, 0.54],
      [400, 0.46],
      [320, 0.4],
    ];
    for (const [maxDim, quality] of attempts) {
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not process image.');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_CHAT_IMAGE_CHARS) {
        return dataUrl;
      }
    }
    throw new Error('Image could not be compressed small enough to send.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function sendChatHallMessage(params: {
  senderName: string;
  senderColor: string;
  text: string;
  imageData?: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in first to send messages in Chat Hall.');
  }

  const admin = isVerifiedAdminUser(user);
  const text = params.text.trim().slice(0, 500);
  const imageData = params.imageData ? params.imageData.trim() : '';

  if (!text && !imageData) {
    throw new Error('Write a message or attach an image.');
  }
  if (imageData && !isSafeChatImageUrl(imageData)) {
    throw new Error('Attached image format is invalid or too large.');
  }

  let safeName = admin ? ADMIN_DISPLAY_NAME : params.senderName.trim().slice(0, 32);
  if (!admin) {
    if (!safeName) safeName = (user.displayName ?? 'Friend').trim().slice(0, 32);
    if (isReservedAdminName(safeName)) {
      throw new Error('That name is reserved for the verified Admin:Miks account.');
    }
  }

  const safeColor = admin
    ? ADMIN_COLOR
    : /^#[0-9a-fA-F]{6}$/.test(params.senderColor)
      ? params.senderColor
      : '#d96d45';

  const id = makeSafeId('msg');
  try {
    await setDoc(doc(db, CHAT_HALL_COL, id), {
      authorUid: user.uid,
      senderName: safeName,
      senderColor: safeColor,
      isAdmin: admin,
      text,
      imageData,
      visibility: 'public',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${CHAT_HALL_COL}/${id}`);
  }
}

export async function deleteChatHallMessage(id: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to delete messages.');
  }
  try {
    await deleteDoc(doc(db, CHAT_HALL_COL, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${CHAT_HALL_COL}/${id}`);
  }
}
