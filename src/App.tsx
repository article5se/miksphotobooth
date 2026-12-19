import {
  type ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Check,
  Copy,
  Crop,
  Images,
  LogOut,
  Maximize2,
  MessageSquare,
  Move,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  Shield,
  Sun,
  SwitchCamera,
  Trash2,
  User as UserIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { AdminHallModal } from './components/AdminHallModal';
import { AuthModal } from './components/AuthModal';
import { BroadcastBanner } from './components/BroadcastBanner';
import { ChatHallModal } from './components/ChatHallModal';
import { ChatRoom } from './components/ChatRoom';
import { FrameAdjustModal } from './components/FrameAdjustModal';
import { GalleryDrawer } from './components/GalleryDrawer';
import { PairPanel } from './components/PairPanel';
import { PhotoStripPreview } from './components/PhotoStripPreview';
import {
  isVerifiedAdminUser,
  signOutHall,
  subscribeAnnouncements,
  subscribeChatHall,
  subscribeHallSettings,
} from './lib/communityService';
import { auth } from './lib/firebase';
import {
  deleteFromGallery,
  getActiveAccount,
  logOutAccount,
  readGallery,
  saveToGallery,
} from './lib/authStore';
import {
  BoothRoomClient,
  readRoomCodeFromUrl,
} from './lib/roomConnection';
import {
  capturePairSyncFrame,
  captureVideoFrame,
  copyBlobAsPng,
  DESIGN_MAP,
  DESIGNS,
  FILTER_MAP,
  type FilterKey,
  FILTERS,
  generateStripBlob,
  generateStripThumbnail,
  LAYOUTS,
  processUploadedPhoto,
  STICKERS,
  type StripSlot,
  triggerBlobDownload,
} from './lib/photoBooth';
import { playChatPing, playCountdownBeep, playShutterClick } from './lib/sound';
import {
  ADMIN_COLOR,
  ADMIN_DISPLAY_NAME,
  clampPhotoPosition,
  DEFAULT_PHOTO_POSITION,
  type BoothConfig,
  type ChatMessage,
  type CornerStyle,
  type CropMode,
  type DesignId,
  type HallAnnouncement,
  type HallChatMessage,
  type LayoutCount,
  type LightMode,
  isReservedAdminName,
  makeSafeId,
  type MemberRole,
  type Orientation,
  type PairStyle,
  type PartnerLook,
  type PhotoPosition,
  type RoomState,
  sanitizeCaption,
  sanitizeDisplayName,
  type SavedStrip,
  type StickerId,
  type TimerSeconds,
  type UserAccount,
} from './lib/types';

const DESIGN_SWATCH_BG: Record<DesignId, string> = {
  cream: 'bg-[#fffdf9] border-[#d6cbc0]',
  instant: 'instant-bg border-[#d9d5ce]',
  vintage: 'vintage-paper-bg border-[#bfa684]',
  blur: 'blur-aura-bg border-[#d9ced6]',
  mist: 'darkroom-mist-bg border-[#3b3634]',
  film: 'bg-[#1f1c19] border-[#1f1c19]',
  checkered: 'checkered-bg border-[#8f8276]',
  midnight: 'midnight-gold-bg border-[#c9a96e]',
  newsprint: 'newsprint-bg border-[#4f4b45]',
  strawberry: 'strawberry-bg border-[#e3a8bb]',
  matcha: 'matcha-bg border-[#9bae84]',
  terracotta: 'bg-[#d96d45] border-[#b85430]',
  sage: 'bg-[#7d9276] border-[#64795d]',
  blush: 'bg-[#efd9d2] border-[#dbb9ae]',
  sky: 'bg-[#d8e4ed] border-[#b4c7d6]',
};

const FILTER_SWATCH_BG: Record<FilterKey, string> = {
  normal: 'bg-[#d6cdc2]',
  warm: 'bg-[#d8a679]',
  golden: 'bg-[#dfa055]',
  vintage: 'bg-[#b59978]',
  'vintage-sepia': 'bg-[#8f7052]',
  'dreamy-blur': 'bg-[#e8dde5]',
  'film-blur': 'bg-[#d4c1ae]',
  rosy: 'bg-[#dfb1b4]',
  soft: 'bg-[#e8e0d8]',
  fade: 'bg-[#c8bfb5]',
  mint: 'bg-[#a9c7bf]',
  mono: 'bg-[#8f8b87]',
  noir: 'bg-[#383431]',
};

const AVATAR_BG: Record<string, string> = {
  '#d96d45': 'bg-[#d96d45]',
  '#7d9276': 'bg-[#7d9276]',
  '#6c8294': 'bg-[#6c8294]',
  '#b87a82': 'bg-[#b87a82]',
  '#8c6a4a': 'bg-[#8c6a4a]',
  '#564b43': 'bg-[#564b43]',
};

const LIGHT_ORDER: LightMode[] = ['off', 'warm', 'cool', 'pink'];
const LIGHT_LABELS: Record<LightMode, string> = {
  off: 'Light',
  warm: 'Warm',
  cool: 'Cool',
  pink: 'Pink',
};
const LIGHT_OVERLAY_CLASS: Record<LightMode, string> = {
  off: '',
  warm: 'ring-light-warm',
  cool: 'ring-light-cool',
  pink: 'ring-light-pink',
};

const NAME_STORAGE_KEY = 'miksphotobooth_nickname';
const DISMISSED_BROADCAST_KEY = 'miksphotobooth_dismissed_broadcast_v1';
const SEEN_BROADCAST_KEY = 'miksphotobooth_seen_broadcast_v1';
const TIMER_OPTIONS: TimerSeconds[] = [3, 5, 10];

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function swapIndexedRecord<T>(
  record: Record<number, T>,
  fromIndex: number,
  toIndex: number,
): Record<number, T> {
  const next = { ...record };
  const fromVal = next[fromIndex];
  const toVal = next[toIndex];
  if (toVal !== undefined) {
    next[fromIndex] = toVal;
  } else {
    delete next[fromIndex];
  }
  if (fromVal !== undefined) {
    next[toIndex] = fromVal;
  } else {
    delete next[toIndex];
  }
  return next;
}

function swapPositionEntries(
  positions: Record<string, PhotoPosition>,
  fromIndex: number,
  toIndex: number,
): Record<string, PhotoPosition> {
  const next = { ...positions };
  const pairs: Array<[string, string]> = [
    [`${fromIndex}`, `${toIndex}`],
    [`${fromIndex}-L`, `${toIndex}-L`],
    [`${fromIndex}-R`, `${toIndex}-R`],
  ];
  for (const [kA, kB] of pairs) {
    const vA = next[kA];
    const vB = next[kB];
    if (vB !== undefined) {
      next[kA] = vB;
    } else {
      delete next[kA];
    }
    if (vA !== undefined) {
      next[kB] = vA;
    } else {
      delete next[kB];
    }
  }
  return next;
}

export default function App() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const partnerVideoRef = useRef<HTMLVideoElement | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const syncCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const roomClientRef = useRef<BoothRoomClient | null>(null);
  const sessionTokenRef = useRef(0);

  const filterRef = useRef<FilterKey>('normal');
  const mirrorRef = useRef(true);
  const cameraReadyRef = useRef(false);
  const layoutCountRef = useRef<LayoutCount>(3);
  const pairStyleRef = useRef<PairStyle>('duo');
  const myRoleRef = useRef<MemberRole>('host');
  const activeRoundRef = useRef<string>('');
  const soundEnabledRef = useRef(true);
  const timerSecondsRef = useRef<TimerSeconds>(3);
  const chatOpenRef = useRef(true);
  const brightnessRef = useRef(0);

  // Account & Gallery state (device-local — works on any free hosting site)
  const [account, setAccount] = useState<UserAccount | null>(() => getActiveAccount());
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup' | null>(null);
  const [authModalSection, setAuthModalSection] = useState<'local' | 'hall'>('local');
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryItems, setGalleryItems] = useState<SavedStrip[]>(() =>
    readGallery(getActiveAccount()?.id ?? null),
  );

  // Firebase Community Chat Hall & Admin Hall state
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [, setAuthRefreshTick] = useState(0);
  const isVerifiedAdmin = isVerifiedAdminUser(firebaseUser);
  const [chatHallOpen, setChatHallOpen] = useState(false);
  const [adminHallOpen, setAdminHallOpen] = useState(false);
  const [hallChatEnabled, setHallChatEnabled] = useState(true);
  const [announcements, setAnnouncements] = useState<HallAnnouncement[]>([]);
  const [hallMessages, setHallMessages] = useState<HallChatMessage[]>([]);
  const [dismissedBroadcastId, setDismissedBroadcastId] = useState<string>(() => {
    try {
      return window.localStorage.getItem(DISMISSED_BROADCAST_KEY) ?? '';
    } catch {
      return '';
    }
  });

  // Room pairing state
  const [initialJoinCode] = useState(() => readRoomCodeFromUrl());
  const [roomState, setRoomState] = useState<RoomState>('idle');
  const [roomCode, setRoomCode] = useState('');
  const [roomError, setRoomError] = useState('');
  const [myRole, setMyRole] = useState<MemberRole>('host');
  const [myName, setMyName] = useState(() => {
    const existingAccount = getActiveAccount();
    if (existingAccount) return existingAccount.displayName;
    try {
      return window.localStorage.getItem(NAME_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [partnerName, setPartnerName] = useState('Friend');
  const [partnerCameraReady, setPartnerCameraReady] = useState(false);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [partnerLook, setPartnerLook] = useState<PartnerLook>({
    filter: 'normal',
    mirror: true,
    brightnessBoost: 0,
  });

  // Live Chatroom state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [chatOpen, setChatOpen] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  // Paired frame stores & manual review/slot-picking state
  const [pairRoundId, setPairRoundId] = useState('');
  const [hostPairPhotos, setHostPairPhotos] = useState<Record<number, string>>({});
  const [guestPairPhotos, setGuestPairPhotos] = useState<Record<number, string>>({});
  const [turnPhotos, setTurnPhotos] = useState<Record<number, string>>({});
  const [turnNextRole, setTurnNextRole] = useState<MemberRole>('host');
  const [turnActiveRole, setTurnActiveRole] = useState<MemberRole | null>(null);
  const [pendingDuo, setPendingDuo] = useState<{
    captureId: string;
    host?: string;
    guest?: string;
  } | null>(null);
  const [pendingTurn, setPendingTurn] = useState<{
    captureId: string;
    role: MemberRole;
    imageData?: string;
  } | null>(null);

  const pendingDuoRef = useRef<{
    captureId: string;
    host?: string;
    guest?: string;
  } | null>(null);
  const pendingTurnRef = useRef<{
    captureId: string;
    role: MemberRole;
    imageData?: string;
  } | null>(null);

  // Camera, lighting & booth state
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [lightMode, setLightMode] = useState<LightMode>('off');
  const [brightnessBoost, setBrightnessBoost] = useState(0);
  const [filter, setFilter] = useState<FilterKey>('normal');
  const [mirror, setMirror] = useState(true);
  const [timerSeconds, setTimerSeconds] = useState<TimerSeconds>(3);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [layoutCount, setLayoutCount] = useState<LayoutCount>(3);
  const [designId, setDesignId] = useState<DesignId>('cream');
  const [stickerId, setStickerId] = useState<StickerId>('none');
  const [cropMode, setCropMode] = useState<CropMode>('contain');
  const [orientation, setOrientation] = useState<Orientation>('landscape');
  const [cornerStyle, setCornerStyle] = useState<CornerStyle>('sharp');
  const [pairStyle, setPairStyle] = useState<PairStyle>('duo');
  const [caption, setCaption] = useState('MIKSPHOTOBOOTH ✳');
  const [showDate, setShowDate] = useState(true);

  // Solo captured photos (slot-indexed) & pending single shot
  const [soloPhotos, setSoloPhotos] = useState<Record<number, string>>({});
  const [pendingSoloShot, setPendingSoloShot] = useState<string | null>(null);
  const [retakingSlot, setRetakingSlot] = useState<number | null>(null);

  // Grid position editing state (swap/move slots + direct drag/pinch frame modal)
  const [slotPositions, setSlotPositions] = useState<Record<string, PhotoPosition>>({});
  const [editingGrid, setEditingGrid] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [selectedDuoSide, setSelectedDuoSide] = useState<'L' | 'R'>('L');
  const [adjustingSlot, setAdjustingSlot] = useState<number | null>(null);

  // Session feedback state
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [countdownText, setCountdownText] = useState('');
  const [countdownTick, setCountdownTick] = useState(0);
  const [flashTick, setFlashTick] = useState(0);
  const [status, setStatus] = useState(
    'Ready to snap! Press Capture for each photo, then retake or pick which grid slot to place it in.',
  );

  const isPaired = roomState === 'connected';

  useEffect(() => {
    pendingDuoRef.current = pendingDuo;
  }, [pendingDuo]);

  useEffect(() => {
    pendingTurnRef.current = pendingTurn;
  }, [pendingTurn]);

  // Keep refs synchronized for async loops & WebRTC callbacks
  useEffect(() => {
    filterRef.current = filter;
  }, [filter]);

  useEffect(() => {
    mirrorRef.current = mirror;
  }, [mirror]);

  useEffect(() => {
    cameraReadyRef.current = cameraReady;
  }, [cameraReady]);

  useEffect(() => {
    layoutCountRef.current = layoutCount;
  }, [layoutCount]);

  useEffect(() => {
    pairStyleRef.current = pairStyle;
  }, [pairStyle]);

  useEffect(() => {
    myRoleRef.current = myRole;
  }, [myRole]);

  useEffect(() => {
    activeRoundRef.current = pairRoundId;
  }, [pairRoundId]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    timerSecondsRef.current = timerSeconds;
  }, [timerSeconds]);

  useEffect(() => {
    brightnessRef.current = brightnessBoost;
  }, [brightnessBoost]);

  useEffect(() => {
    chatOpenRef.current = chatOpen;
    if (chatOpen) setUnreadCount(0);
  }, [chatOpen]);

  // Bind remote WebRTC MediaStream to partner <video> without unmounting it
  useEffect(() => {
    const el = partnerVideoRef.current;
    if (!el) return;
    if (remoteStream) {
      if (el.srcObject !== remoteStream) {
        el.srcObject = remoteStream;
      }
      void el.play().catch(() => {
        // autoplay may wait until stream has frames
      });
    } else if (el.srcObject) {
      el.srcObject = null;
    }
  }, [remoteStream]);

  // Keep partner's preview look (filter, mirror, brightness) synced live when paired
  useEffect(() => {
    if (!isPaired) return;
    roomClientRef.current?.sendLook({ filter, mirror, brightnessBoost });
  }, [isPaired, filter, mirror, brightnessBoost]);

  // Apply live exposure boost CSS on the <video> element without inline style clutter
  const previewVideoFilterStyle = useMemo(() => {
    const base = FILTER_MAP[filter].css;
    const factor = Number((1 + brightnessBoost / 100).toFixed(2));
    if (Math.abs(factor - 1) < 0.01) return undefined;
    return { filter: base === 'none' ? `brightness(${factor})` : `${base} brightness(${factor})` };
  }, [filter, brightnessBoost]);

  const partnerFilterKey: FilterKey =
    partnerLook.filter in FILTER_MAP ? (partnerLook.filter as FilterKey) : 'normal';
  const partnerActiveFilter = FILTER_MAP[partnerFilterKey];
  const partnerVideoFilterStyle = useMemo(() => {
    const base = partnerActiveFilter.css;
    const factor = Number((1 + partnerLook.brightnessBoost / 100).toFixed(2));
    if (Math.abs(factor - 1) < 0.01) return undefined;
    return { filter: base === 'none' ? `brightness(${factor})` : `${base} brightness(${factor})` };
  }, [partnerActiveFilter.css, partnerLook.brightnessBoost]);

  // Subscribe to Firebase Auth state for Chat Hall & Admin:Miks verification
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Subscribe to Hall Settings (open/closed state)
  useEffect(() => {
    const unsub = subscribeHallSettings((settings) => {
      setHallChatEnabled(settings.chatOpen);
    });
    return unsub;
  }, []);

  // Subscribe to live Admin Hall broadcast announcements across every device
  useEffect(() => {
    if (!authReady) return;
    const unsub = subscribeAnnouncements(isVerifiedAdmin, (items) => {
      setAnnouncements(items);
      const newestActive = items.find((a) => a.active);
      if (newestActive) {
        try {
          const prevSeen = window.localStorage.getItem(SEEN_BROADCAST_KEY);
          if (prevSeen !== newestActive.id) {
            window.localStorage.setItem(SEEN_BROADCAST_KEY, newestActive.id);
            if (soundEnabledRef.current) {
              playChatPing();
            }
          }
        } catch {
          // ignore storage errors
        }
      }
    });
    return unsub;
  }, [authReady, isVerifiedAdmin]);

  // Subscribe to Chat Hall messages when Chat Hall is open
  useEffect(() => {
    if (!chatHallOpen) return;
    const unsub = subscribeChatHall((items) => {
      setHallMessages(items);
    });
    return unsub;
  }, [chatHallOpen]);

  const activeBroadcast = useMemo(() => {
    const live = announcements.find((a) => a.active);
    if (!live || live.id === dismissedBroadcastId) return null;
    return live;
  }, [announcements, dismissedBroadcastId]);

  const handleDismissBroadcast = useCallback(() => {
    const live = announcements.find((a) => a.active);
    if (!live) return;
    setDismissedBroadcastId(live.id);
    try {
      window.localStorage.setItem(DISMISSED_BROADCAST_KEY, live.id);
    } catch {
      // ignore storage errors
    }
  }, [announcements]);

  const handleHallAuthSuccess = useCallback((isAdmin: boolean, emailVerified: boolean) => {
    if (isAdmin) {
      setMyName(ADMIN_DISPLAY_NAME);
      setStatus(`Signed in as verified ${ADMIN_DISPLAY_NAME}! Admin Hall is unlocked.`);
    } else if (!emailVerified) {
      setStatus('Account ready! Check your email inbox to verify your address before posting in Chat Hall.');
    } else {
      setStatus('Signed in for Chat Hall!');
    }
  }, []);

  const handleChangeMyName = useCallback(
    (value: string) => {
      if (!isVerifiedAdmin && isReservedAdminName(value)) {
        setStatus('The name Admin:Miks is reserved exclusively for the verified booth owner.');
        return;
      }
      setMyName(value);
      try {
        window.localStorage.setItem(NAME_STORAGE_KEY, value);
      } catch {
        // ignore storage errors
      }
    },
    [isVerifiedAdmin],
  );

  const handleAuthSuccess = useCallback((user: UserAccount, mode: 'login' | 'signup') => {
    setAccount(user);
    setMyName(user.displayName);
    setGalleryItems(readGallery(user.id));
    setAuthModalMode(null);
    setStatus(
      mode === 'signup'
        ? `Welcome to miksphotobooth, ${user.displayName}! Your gallery is ready.`
        : `Welcome back, ${user.displayName}!`,
    );
  }, []);

  const handleLogOut = useCallback(() => {
    logOutAccount();
    if (firebaseUser) {
      void signOutHall();
    }
    setAccount(null);
    setAdminHallOpen(false);
    setGalleryItems(readGallery(null));
    setStatus('Logged out. Your local keepsakes remain safely stored on this device.');
  }, [firebaseUser]);

  const handleCycleLight = useCallback(() => {
    setLightMode((prev) => {
      const next = LIGHT_ORDER[(LIGHT_ORDER.indexOf(prev) + 1) % LIGHT_ORDER.length];
      if (next !== 'off' && brightnessBoost === 0) {
        setBrightnessBoost(12);
      } else if (next === 'off' && brightnessBoost === 12) {
        setBrightnessBoost(0);
      }
      return next;
    });
  }, [brightnessBoost]);

  const currentConfig: BoothConfig = useMemo(
    () => ({
      layoutCount,
      designId,
      pairStyle,
      stickerId,
      cropMode,
      orientation,
      cornerStyle,
      caption: sanitizeCaption(caption),
      showDate,
    }),
    [layoutCount, designId, pairStyle, stickerId, cropMode, orientation, cornerStyle, caption, showDate],
  );

  const applyRemoteConfig = useCallback((cfg: BoothConfig) => {
    setLayoutCount(cfg.layoutCount);
    setDesignId(cfg.designId);
    setPairStyle(cfg.pairStyle);
    setStickerId(cfg.stickerId ?? 'none');
    setCropMode(cfg.cropMode ?? 'contain');
    setOrientation(cfg.orientation === 'portrait' ? 'portrait' : 'landscape');
    setCornerStyle(cfg.cornerStyle ?? 'sharp');
    setCaption(sanitizeCaption(cfg.caption));
    setShowDate(Boolean(cfg.showDate));
  }, []);

  // Run a SINGLE synchronized Side-by-Side duo capture (never auto-loops; pauses for Retake / Choose Grid Slot)
  const executeDuoSingleCapture = useCallback(
    async (captureId: string, syncedTimerSeconds?: number) => {
      const token = sessionTokenRef.current + 1;
      sessionTokenRef.current = token;

      const role = myRoleRef.current;
      const seconds = Math.max(3, Math.min(10, syncedTimerSeconds ?? timerSecondsRef.current));

      setPendingDuo((prev) =>
        prev && prev.captureId === captureId ? prev : { captureId },
      );
      setBusy(true);
      setStatus('Pose together! Capturing your side-by-side shot…');

      try {
        for (let n = seconds; n >= 1; n -= 1) {
          if (sessionTokenRef.current !== token) return;
          setCountdownText(String(n));
          setCountdownTick((t) => t + 1);
          if (soundEnabledRef.current && n <= 3) {
            playCountdownBeep(n === 1);
          }
          await wait(850);
        }

        if (sessionTokenRef.current !== token) return;
        setCountdownText('✳');
        setCountdownTick((t) => t + 1);
        setFlashTick((t) => t + 1);
        if (soundEnabledRef.current) {
          playShutterClick();
        }

        if (
          cameraReadyRef.current &&
          videoRef.current &&
          captureCanvasRef.current &&
          syncCanvasRef.current
        ) {
          const highRes = captureVideoFrame(
            videoRef.current,
            captureCanvasRef.current,
            filterRef.current,
            mirrorRef.current,
            960,
            0.92,
            brightnessRef.current,
          );
          const syncJpeg = capturePairSyncFrame(
            videoRef.current,
            syncCanvasRef.current,
            filterRef.current,
            mirrorRef.current,
            brightnessRef.current,
          );

          setPendingDuo((prev) => {
            const base = prev && prev.captureId === captureId ? prev : { captureId };
            return role === 'host'
              ? { ...base, host: highRes }
              : { ...base, guest: highRes };
          });
          roomClientRef.current?.sendFrame(captureId, 0, role, syncJpeg, 'pending-duo');
        }

        await wait(240);
        if (sessionTokenRef.current !== token) return;
        setStatus('Shot ready! Retake or tap any grid slot on the strip to place it.');
      } catch {
        if (sessionTokenRef.current === token) {
          setStatus('Something went wrong capturing that duo shot. Please try again.');
        }
      } finally {
        if (sessionTokenRef.current === token) {
          setBusy(false);
          setCountdownText('');
        }
      }
    },
    [],
  );

  // Run a SINGLE manual Take Turns shot (both sides watch countdown; pauses for Retake / Choose Grid Slot)
  const executeTurnShot = useCallback(
    async (
      captureId: string,
      _shotIndex: number,
      activeRole: MemberRole,
      syncedTimerSeconds?: number,
    ) => {
      const token = sessionTokenRef.current + 1;
      sessionTokenRef.current = token;

      const myCurrentRole = myRoleRef.current;
      const isMyTurn = activeRole === myCurrentRole;
      const seconds = Math.max(3, Math.min(10, syncedTimerSeconds ?? timerSecondsRef.current));

      setPendingTurn((prev) =>
        prev && prev.captureId === captureId ? prev : { captureId, role: activeRole },
      );
      setTurnActiveRole(activeRole);
      setBusy(true);
      setStatus(
        isMyTurn
          ? 'Strike your pose!'
          : 'Watching your partner strike a pose!',
      );

      try {
        for (let n = seconds; n >= 1; n -= 1) {
          if (sessionTokenRef.current !== token) return;
          setCountdownText(String(n));
          setCountdownTick((t) => t + 1);
          if (soundEnabledRef.current && n <= 3) {
            playCountdownBeep(n === 1);
          }
          await wait(850);
        }

        if (sessionTokenRef.current !== token) return;
        setCountdownText('✳');
        setCountdownTick((t) => t + 1);
        setFlashTick((t) => t + 1);
        if (soundEnabledRef.current) {
          playShutterClick();
        }

        if (
          isMyTurn &&
          cameraReadyRef.current &&
          videoRef.current &&
          captureCanvasRef.current &&
          syncCanvasRef.current
        ) {
          const highRes = captureVideoFrame(
            videoRef.current,
            captureCanvasRef.current,
            filterRef.current,
            mirrorRef.current,
            960,
            0.92,
            brightnessRef.current,
          );
          const syncJpeg = capturePairSyncFrame(
            videoRef.current,
            syncCanvasRef.current,
            filterRef.current,
            mirrorRef.current,
            brightnessRef.current,
          );

          setPendingTurn({ captureId, role: activeRole, imageData: highRes });
          roomClientRef.current?.sendFrame(captureId, 0, activeRole, syncJpeg, 'pending-turn');
        }

        await wait(240);
        if (sessionTokenRef.current !== token) return;
        setStatus(
          isMyTurn
            ? 'Review your shot! Retake it, or tap a grid slot to place it and pass the turn.'
            : 'Waiting for your partner to retake or pick a grid slot.',
        );
      } catch {
        if (sessionTokenRef.current === token) {
          setStatus('Something went wrong capturing this turn. Please try again.');
        }
      } finally {
        if (sessionTokenRef.current === token) {
          setBusy(false);
          setTurnActiveRole(null);
          setCountdownText('');
        }
      }
    },
    [],
  );

  // Commit / discard pending shots into a chosen grid slot
  const commitPendingDuo = useCallback((slotIndex: number, fromRemote = false) => {
    const pending = pendingDuoRef.current;
    if (!pending) return;

    if (pending.host) {
      setHostPairPhotos((prev) => ({ ...prev, [slotIndex]: pending.host as string }));
    }
    if (pending.guest) {
      setGuestPairPhotos((prev) => ({ ...prev, [slotIndex]: pending.guest as string }));
    }
    setPendingDuo(null);
    pendingDuoRef.current = null;

    if (!fromRemote) {
      roomClientRef.current?.sendDuoPlace(pending.captureId, slotIndex);
    }
    setStatus(`Placed duo shot in Slot ${slotIndex + 1}! Press Capture whenever you want another shot.`);
  }, []);

  const discardPendingDuo = useCallback((fromRemote = false) => {
    const pending = pendingDuoRef.current;
    setPendingDuo(null);
    pendingDuoRef.current = null;
    if (!fromRemote && pending) {
      roomClientRef.current?.sendDuoRetake(pending.captureId);
    }
    setStatus('Ready for a retake! Press Capture when you are both posed.');
  }, []);

  const commitPendingTurn = useCallback(
    (slotIndex: number, fromRemote = false) => {
      const pending = pendingTurnRef.current;
      if (!pending) return;
      const nextRole: MemberRole = pending.role === 'host' ? 'guest' : 'host';

      if (pending.imageData) {
        setTurnPhotos((prev) => ({ ...prev, [slotIndex]: pending.imageData as string }));
      }
      setPendingTurn(null);
      pendingTurnRef.current = null;
      setTurnNextRole(nextRole);

      if (!fromRemote) {
        roomClientRef.current?.sendTurnPlace(pending.captureId, pending.role, slotIndex, nextRole);
      }

      setStatus(
        nextRole === myRoleRef.current
          ? `Placed in Slot ${slotIndex + 1}! Now it's your turn — press Capture when ready.`
          : `Placed in Slot ${slotIndex + 1}! Now watching your partner until they press Capture.`,
      );
    },
    [],
  );

  const discardPendingTurn = useCallback((fromRemote = false) => {
    const pending = pendingTurnRef.current;
    const ownerRole = pending?.role ?? myRoleRef.current;
    setPendingTurn(null);
    pendingTurnRef.current = null;
    if (!fromRemote && pending) {
      roomClientRef.current?.sendTurnRetake(pending.captureId);
    }
    setStatus(
      ownerRole === myRoleRef.current
        ? 'Discarded! Still your turn — press Capture to retake.'
        : 'Partner is retaking their shot.',
    );
  }, []);

  // Legacy wrapper kept harmless if an older tab sends start-round
  const executePairedRound = useCallback(
    async (roundId: string, _initialDelayMs: number, syncedTimerSeconds?: number) => {
      await executeDuoSingleCapture(roundId, syncedTimerSeconds);
    },
    [executeDuoSingleCapture],
  );

  // Initialize PeerJS room client once
  useEffect(() => {
    const client = new BoothRoomClient({
      onWaiting: (code) => {
        setRoomCode(code);
        setRoomState('waiting');
        setRoomError('');
        setStatus(`Room ${code} ready! Share the code or invite link with your friend.`);
      },
      onConnected: (name, partnerCam, remoteConfig) => {
        const nextRoundId = makeSafeId('rnd');
        setPartnerName(name);
        setPartnerCameraReady(partnerCam);
        setRoomState('connected');
        setRoomError('');
        setChatMessages([]);
        setUnreadCount(0);
        setChatOpen(true);
        setPartnerTyping(false);
        setPairRoundId(nextRoundId);
        activeRoundRef.current = nextRoundId;
        setHostPairPhotos({});
        setGuestPairPhotos({});
        setTurnPhotos({});
        setTurnNextRole('host');
        setTurnActiveRole(null);
        setPendingDuo(null);
        setPendingTurn(null);
        if (remoteConfig) {
          applyRemoteConfig(remoteConfig);
        }
        roomClientRef.current?.sendLook({
          filter: filterRef.current,
          mirror: mirrorRef.current,
          brightnessBoost: brightnessRef.current,
        });
        setStatus(`Paired with ${name}! Turn on your cameras to see each other live.`);
      },
      onPartnerCamera: (ready) => {
        setPartnerCameraReady(ready);
        if (!ready) {
          setRemoteStream(null);
        }
      },
      onPartnerLook: (look) => {
        setPartnerLook(look);
      },
      onRemoteStream: (stream) => {
        setRemoteStream(stream);
      },
      onConfig: (cfg) => {
        applyRemoteConfig(cfg);
      },
      onStartRound: (roundId, delayMs, syncedTimer) => {
        void executePairedRound(roundId, delayMs, syncedTimer);
      },
      onDuoCapture: (captureId, syncedTimer) => {
        void executeDuoSingleCapture(captureId, syncedTimer);
      },
      onDuoPlace: (_captureId, slotIndex) => {
        commitPendingDuo(slotIndex, true);
      },
      onDuoRetake: () => {
        discardPendingDuo(true);
      },
      onTurnStart: (roundId, shotIndex, role, syncedTimer) => {
        void executeTurnShot(roundId, shotIndex, role, syncedTimer);
      },
      onTurnPlace: (_captureId, _role, slotIndex, nextRole) => {
        const pending = pendingTurnRef.current;
        if (pending?.imageData) {
          setTurnPhotos((prev) => ({ ...prev, [slotIndex]: pending.imageData as string }));
        }
        setPendingTurn(null);
        pendingTurnRef.current = null;
        setTurnNextRole(nextRole);
        setStatus(
          nextRole === myRoleRef.current
            ? `Partner placed in Slot ${slotIndex + 1}! Your turn — press Capture when ready.`
            : `Placed in Slot ${slotIndex + 1}! Waiting for partner to press Capture.`,
        );
      },
      onTurnRetake: () => {
        discardPendingTurn(true);
      },
      onSwapSlots: (fromIndex, toIndex) => {
        if (pairStyleRef.current === 'duo') {
          setHostPairPhotos((prev) => swapIndexedRecord(prev, fromIndex, toIndex));
          setGuestPairPhotos((prev) => swapIndexedRecord(prev, fromIndex, toIndex));
        } else {
          setTurnPhotos((prev) => swapIndexedRecord(prev, fromIndex, toIndex));
        }
        setSlotPositions((prev) => swapPositionEntries(prev, fromIndex, toIndex));
        setStatus(`Swapped Slot ${fromIndex + 1} ↔ Slot ${toIndex + 1}!`);
      },
      onSlotPosition: (key, position) => {
        setSlotPositions((prev) => ({ ...prev, [key]: position }));
      },
      onClearSlot: (slotIndex) => {
        if (pairStyleRef.current === 'duo') {
          setHostPairPhotos((prev) => {
            const next = { ...prev };
            delete next[slotIndex];
            return next;
          });
          setGuestPairPhotos((prev) => {
            const next = { ...prev };
            delete next[slotIndex];
            return next;
          });
        } else {
          setTurnPhotos((prev) => {
            const next = { ...prev };
            delete next[slotIndex];
            return next;
          });
        }
        setSlotPositions((prev) => {
          const next = { ...prev };
          delete next[`${slotIndex}`];
          delete next[`${slotIndex}-L`];
          delete next[`${slotIndex}-R`];
          return next;
        });
      },
      onRetake: (roundId) => {
        sessionTokenRef.current += 1;
        setBusy(false);
        setTurnActiveRole(null);
        setTurnNextRole('host');
        setPendingDuo(null);
        setPendingTurn(null);
        setCountdownText('');
        setPairRoundId(roundId);
        activeRoundRef.current = roundId;
        setHostPairPhotos({});
        setGuestPairPhotos({});
        setTurnPhotos({});
        setSlotPositions({});
        setEditingGrid(false);
        setSelectedSlot(null);
        setStatus('Strip cleared! Press Capture whenever you are ready.');
      },
      onChat: (msg) => {
        setChatMessages((prev) => [...prev, { ...msg, mine: false }]);
        setPartnerTyping(false);
        if (!chatOpenRef.current) {
          setUnreadCount((c) => c + 1);
        }
        if (soundEnabledRef.current) {
          playChatPing();
        }
      },
      onTyping: (isTyping) => {
        setPartnerTyping(isTyping);
      },
      onFrame: (frame) => {
        if (frame.purpose === 'pending-duo') {
          setPendingDuo((prev) => {
            const base =
              prev && prev.captureId === frame.roundId ? prev : { captureId: frame.roundId };
            return frame.role === 'host'
              ? { ...base, host: frame.imageData }
              : { ...base, guest: frame.imageData };
          });
          return;
        }
        if (frame.purpose === 'pending-turn') {
          setPendingTurn({
            captureId: frame.roundId,
            role: frame.role,
            imageData: frame.imageData,
          });
          return;
        }
        if (frame.roundId !== activeRoundRef.current) return;
        if (frame.role === 'host') {
          setHostPairPhotos((prev) => ({ ...prev, [frame.shotIndex]: frame.imageData }));
        } else {
          setGuestPairPhotos((prev) => ({ ...prev, [frame.shotIndex]: frame.imageData }));
        }
      },
      onPartnerLeft: () => {
        sessionTokenRef.current += 1;
        setBusy(false);
        setTurnActiveRole(null);
        setTurnNextRole('host');
        setPendingDuo(null);
        setPendingTurn(null);
        setCountdownText('');
        setRoomState('idle');
        setRoomCode('');
        setPartnerCameraReady(false);
        setRemoteStream(null);
        setPartnerTyping(false);
        setHostPairPhotos({});
        setGuestPairPhotos({});
        setTurnPhotos({});
        setSlotPositions({});
        setEditingGrid(false);
        setSelectedSlot(null);
        setStatus('Your partner left the room. Back in solo mode.');
      },
      onError: (message) => {
        setRoomError(message);
        setRoomState('idle');
        setRoomCode('');
      },
    });
    roomClientRef.current = client;

    return () => {
      client.destroy();
      roomClientRef.current = null;
    };
  }, [
    applyRemoteConfig,
    commitPendingDuo,
    discardPendingDuo,
    discardPendingTurn,
    executeDuoSingleCapture,
    executePairedRound,
    executeTurnShot,
  ]);

  // Camera cleanup
  const stopCamera = useCallback(() => {
    sessionTokenRef.current += 1;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
    setBusy(false);
    setTurnActiveRole(null);
    setCountdownText('');
    setRetakingSlot(null);
    roomClientRef.current?.setLocalStream(null);
    roomClientRef.current?.sendCameraReady(false);
  }, []);

  useEffect(() => {
    const handleBeforeUnload = () => {
      stopCamera();
      roomClientRef.current?.leave();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      stopCamera();
    };
  }, [stopCamera]);

  // Room controls
  const handleCreateRoom = useCallback(() => {
    setRoomError('');
    setMyRole('host');
    myRoleRef.current = 'host';
    setRoomState('creating');
    roomClientRef.current?.hostRoom(
      sanitizeDisplayName(account?.displayName || myName),
      cameraReadyRef.current,
      currentConfig,
    );
  }, [account?.displayName, currentConfig, myName]);

  const handleJoinRoom = useCallback(
    (code: string) => {
      setRoomError('');
      setMyRole('guest');
      myRoleRef.current = 'guest';
      setRoomCode(code);
      setRoomState('joining');
      roomClientRef.current?.joinRoom(
        code,
        sanitizeDisplayName(account?.displayName || myName),
        cameraReadyRef.current,
      );
    },
    [account?.displayName, myName],
  );

  const handleLeaveRoom = useCallback(() => {
    sessionTokenRef.current += 1;
    setBusy(false);
    setTurnActiveRole(null);
    setTurnNextRole('host');
    setPendingDuo(null);
    setPendingTurn(null);
    setCountdownText('');
    roomClientRef.current?.leave();
    setRoomState('idle');
    setRoomCode('');
    setRoomError('');
    setPartnerCameraReady(false);
    setRemoteStream(null);
    setPartnerTyping(false);
    setChatMessages([]);
    setUnreadCount(0);
    setHostPairPhotos({});
    setGuestPairPhotos({});
    setTurnPhotos({});
    setSlotPositions({});
    setEditingGrid(false);
    setSelectedSlot(null);
    setStatus('Left the room. You can still snap solo photos or start a new room.');
  }, []);

  // Chat actions
  const handleSendChat = useCallback(
    (text: string) => {
      const sender = sanitizeDisplayName(account?.displayName || myName);
      const msg: ChatMessage = {
        id: makeSafeId('msg'),
        sender,
        role: myRoleRef.current,
        text: text.slice(0, 400),
        timestamp: Date.now(),
        mine: true,
      };
      setChatMessages((prev) => [...prev, msg]);
      roomClientRef.current?.sendChat({
        id: msg.id,
        sender: msg.sender,
        role: msg.role,
        text: msg.text,
        timestamp: msg.timestamp,
      });
    },
    [account?.displayName, myName],
  );

  const handleTypingChange = useCallback((isTyping: boolean) => {
    roomClientRef.current?.sendTyping(isTyping);
  }, []);

  // Shared booth settings synced live over P2P
  const broadcastConfig = useCallback(
    (override?: Partial<BoothConfig>) => {
      if (!isPaired) return;
      const merged: BoothConfig = { ...currentConfig, ...override };
      roomClientRef.current?.sendConfig(merged);
    },
    [currentConfig, isPaired],
  );

  const handleSelectLayout = useCallback(
    (count: LayoutCount) => {
      setLayoutCount(count);
      if (!isPaired) {
        setSoloPhotos((prev) => {
          const next: Record<number, string> = {};
          Object.entries(prev).forEach(([k, v]) => {
            const idx = Number(k);
            if (idx < count) next[idx] = v;
          });
          return next;
        });
      }
      broadcastConfig({ layoutCount: count });
    },
    [broadcastConfig, isPaired],
  );

  const handleSelectDesign = useCallback(
    (nextDesign: DesignId) => {
      setDesignId(nextDesign);
      broadcastConfig({ designId: nextDesign });
    },
    [broadcastConfig],
  );

  const handleSelectSticker = useCallback(
    (nextSticker: StickerId) => {
      setStickerId(nextSticker);
      broadcastConfig({ stickerId: nextSticker });
    },
    [broadcastConfig],
  );

  const handleSelectCropMode = useCallback(
    (nextCrop: CropMode) => {
      setCropMode(nextCrop);
      broadcastConfig({ cropMode: nextCrop });
    },
    [broadcastConfig],
  );

  const handleSelectOrientation = useCallback(
    (nextOrientation: Orientation) => {
      setOrientation(nextOrientation);
      broadcastConfig({ orientation: nextOrientation });
    },
    [broadcastConfig],
  );

  const handleSelectCornerStyle = useCallback(
    (nextStyle: CornerStyle) => {
      setCornerStyle(nextStyle);
      broadcastConfig({ cornerStyle: nextStyle });
    },
    [broadcastConfig],
  );

  const handleSelectPairStyle = useCallback(
    (nextStyle: PairStyle) => {
      setPairStyle(nextStyle);
      setPendingDuo(null);
      setPendingTurn(null);
      broadcastConfig({ pairStyle: nextStyle });
      if (isPaired && nextStyle === 'alternate') {
        setStatus(
          turnNextRole === myRole
            ? 'Take turns mode: press Capture when ready, then retake or pick a grid slot!'
            : `Take turns mode: watching ${partnerName} live until they press Capture.`,
        );
      } else if (isPaired && nextStyle === 'duo') {
        setStatus('Side-by-side live mode: see both cameras together! Press Capture for each shot.');
      }
    },
    [broadcastConfig, isPaired, myRole, partnerName, turnNextRole],
  );

  const handleCaptionChange = useCallback(
    (nextCaption: string) => {
      const clipped = nextCaption.slice(0, 40);
      setCaption(clipped);
      broadcastConfig({ caption: sanitizeCaption(clipped) });
    },
    [broadcastConfig],
  );

  const handleToggleDate = useCallback(
    (checked: boolean) => {
      setShowDate(checked);
      broadcastConfig({ showDate: checked });
    },
    [broadcastConfig],
  );

  // Camera enable / switch / disable
  const startCameraWithFacing = useCallback(
    async (mode: 'user' | 'environment') => {
      if (cameraLoading) return;

      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus(
          'Camera access is unavailable here. Open this site over HTTPS or localhost, or upload photos instead.',
        );
        return;
      }

      setCameraLoading(true);
      stopCamera();

      try {
        const nextStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: mode,
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });

        streamRef.current = nextStream;
        const video = videoRef.current;
        if (!video) {
          nextStream.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
          return;
        }

        video.srcObject = nextStream;
        await video.play();
        setFacingMode(mode);
        if (mode === 'environment') {
          setMirror(false);
        }
        setCameraReady(true);
        roomClientRef.current?.setLocalStream(nextStream);
        roomClientRef.current?.sendCameraReady(true);
        setStatus(
          isPaired
            ? 'Camera ready! Live view is shared with your partner.'
            : 'Camera ready! Try the Light button if your room is dark.',
        );
      } catch (err) {
        const errorName = err instanceof Error ? err.name : '';
        if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
          setStatus(
            'Camera permission was blocked. Allow camera access in browser settings, or upload photos.',
          );
        } else if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
          setStatus('No camera found for that angle. Try switching back or uploading photos.');
        } else {
          setStatus('Could not start the camera. Check that no other app is using it and try again.');
        }
      } finally {
        setCameraLoading(false);
      }
    },
    [cameraLoading, isPaired, stopCamera],
  );

  const handleCameraButtonClick = useCallback(() => {
    if (cameraReady) {
      stopCamera();
      setStatus('Camera turned off. Enable it again whenever you are ready.');
      return;
    }
    void startCameraWithFacing(facingMode);
  }, [cameraReady, facingMode, startCameraWithFacing, stopCamera]);

  const handleSwitchCamera = useCallback(() => {
    if (busy || cameraLoading) return;
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    if (cameraReady) {
      void startCameraWithFacing(nextMode);
    } else {
      setFacingMode(nextMode);
    }
  }, [busy, cameraLoading, cameraReady, facingMode, startCameraWithFacing]);

  // Solo countdown helper
  const runSoloCountdown = useCallback(async (token: number): Promise<boolean> => {
    const seconds: number = timerSecondsRef.current;
    for (let n = seconds; n >= 1; n -= 1) {
      if (sessionTokenRef.current !== token) return false;
      setCountdownText(String(n));
      setCountdownTick((t) => t + 1);
      if (soundEnabledRef.current && n <= 3) {
        playCountdownBeep(n === 1);
      }
      await wait(850);
    }
    if (sessionTokenRef.current !== token) return false;
    setCountdownText('✳');
    setCountdownTick((t) => t + 1);
    await wait(240);
    if (sessionTokenRef.current !== token) return false;
    setCountdownText('');
    return true;
  }, []);

  // Retake a single frame in solo mode
  const handleRetakeSingleSlot = useCallback(
    async (slotIndex: number) => {
      if (busy || isPaired || !cameraReady || !videoRef.current || !captureCanvasRef.current) {
        if (!cameraReady && !isPaired) {
          setStatus('Enable your camera to retake this frame.');
        }
        return;
      }

      const token = sessionTokenRef.current + 1;
      sessionTokenRef.current = token;
      setBusy(true);
      setRetakingSlot(slotIndex);
      setStatus(`Retaking photo ${slotIndex + 1} — get ready!`);

      try {
        const completed = await runSoloCountdown(token);
        if (!completed || !videoRef.current || !captureCanvasRef.current) return;

        setFlashTick((t) => t + 1);
        if (soundEnabledRef.current) {
          playShutterClick();
        }
        const replacement = captureVideoFrame(
          videoRef.current,
          captureCanvasRef.current,
          filterRef.current,
          mirrorRef.current,
          960,
          0.92,
          brightnessRef.current,
        );
        setSoloPhotos((prev) => ({ ...prev, [slotIndex]: replacement }));
        setStatus(`Updated Slot ${slotIndex + 1}!`);
      } catch {
        setStatus('Could not retake that frame. Please try again.');
      } finally {
        if (sessionTokenRef.current === token) {
          setBusy(false);
          setRetakingSlot(null);
          setCountdownText('');
        }
      }
    },
    [busy, cameraReady, isPaired, runSoloCountdown],
  );

  // Manual SINGLE capture for Solo, Side-by-Side Duo, and Take Turns (never auto-runs multiple shots!)
  const startSession = useCallback(async () => {
    if (busy) return;

    if (isPaired) {
      if (pairStyle === 'alternate') {
        if (pendingTurn) {
          setStatus('Retake or choose a grid slot for the current shot first.');
          return;
        }
        if (turnNextRole !== myRole) {
          setStatus(`Waiting for ${partnerName} to press Capture.`);
          return;
        }
        if (!cameraReady) {
          setStatus('Enable your camera to take your turn!');
          return;
        }
        const captureId = makeSafeId('trn');
        roomClientRef.current?.sendTurnStart(captureId, 0, myRole, timerSeconds);
        void executeTurnShot(captureId, 0, myRole, timerSeconds);
        return;
      }

      // Paired Side-by-Side duo single shot
      if (pendingDuo) {
        setStatus('Retake or tap a grid slot for the current duo shot first.');
        return;
      }
      const captureId = makeSafeId('duo');
      roomClientRef.current?.sendDuoCapture(captureId, timerSeconds);
      void executeDuoSingleCapture(captureId, timerSeconds);
      return;
    }

    // Solo single manual shot
    if (pendingSoloShot) {
      setStatus('Retake this photo or tap a grid slot on the strip first.');
      return;
    }
    if (!cameraReady || !videoRef.current || !captureCanvasRef.current) return;

    const token = sessionTokenRef.current + 1;
    sessionTokenRef.current = token;

    setBusy(true);
    setStatus('Strike a pose — capturing 1 photo!');

    try {
      const completed = await runSoloCountdown(token);
      if (!completed || !videoRef.current || !captureCanvasRef.current) return;

      setFlashTick((t) => t + 1);
      if (soundEnabledRef.current) {
        playShutterClick();
      }
      const dataUrl = captureVideoFrame(
        videoRef.current,
        captureCanvasRef.current,
        filterRef.current,
        mirrorRef.current,
        960,
        0.92,
        brightnessRef.current,
      );
      setPendingSoloShot(dataUrl);
      setStatus('Got it! Retake it, or tap any grid slot on the strip to place this photo.');
    } catch {
      if (sessionTokenRef.current === token) {
        setStatus('Something went wrong while capturing. Please try again.');
      }
    } finally {
      if (sessionTokenRef.current === token) {
        setBusy(false);
        setCountdownText('');
      }
    }
  }, [
    busy,
    cameraReady,
    executeDuoSingleCapture,
    executeTurnShot,
    isPaired,
    myRole,
    pairStyle,
    partnerName,
    pendingDuo,
    pendingSoloShot,
    pendingTurn,
    runSoloCountdown,
    timerSeconds,
    turnNextRole,
  ]);

  const handlePlacePendingInSlot = useCallback(
    (slotIndex: number) => {
      if (isPaired) {
        if (pairStyle === 'duo' && pendingDuo) {
          commitPendingDuo(slotIndex, false);
          return;
        }
        if (pairStyle === 'alternate' && pendingTurn && pendingTurn.role === myRole) {
          commitPendingTurn(slotIndex, false);
          return;
        }
        return;
      }

      if (!pendingSoloShot) return;
      setSoloPhotos((prev) => ({ ...prev, [slotIndex]: pendingSoloShot }));
      setPendingSoloShot(null);
      setStatus(`Placed in Slot ${slotIndex + 1}! Press Capture whenever you're ready for the next photo.`);
    },
    [
      commitPendingDuo,
      commitPendingTurn,
      isPaired,
      myRole,
      pairStyle,
      pendingDuo,
      pendingSoloShot,
      pendingTurn,
    ],
  );

  const handleRetakePending = useCallback(() => {
    if (isPaired) {
      if (pairStyle === 'duo' && pendingDuo) {
        discardPendingDuo(false);
        return;
      }
      if (pairStyle === 'alternate' && pendingTurn && pendingTurn.role === myRole) {
        discardPendingTurn(false);
        return;
      }
      return;
    }

    if (!pendingSoloShot) return;
    setPendingSoloShot(null);
    setStatus('Discarded! Press Capture when you are ready to retake.');
  }, [
    discardPendingDuo,
    discardPendingTurn,
    isPaired,
    myRole,
    pairStyle,
    pendingDuo,
    pendingSoloShot,
    pendingTurn,
  ]);

  // Build normalized slots for preview & download
  const { displaySlots, filledCount } = useMemo(() => {
    if (!isPaired) {
      let count = 0;
      const slots: StripSlot[] = Array.from({ length: layoutCount }).map((_, idx) => {
        const src = soloPhotos[idx] ?? null;
        if (src) count += 1;
        return { left: src };
      });
      return { displaySlots: slots, filledCount: count };
    }

    const slots: StripSlot[] = [];
    let count = 0;

    for (let i = 0; i < layoutCount; i += 1) {
      if (pairStyle === 'duo') {
        const left = hostPairPhotos[i] ?? null;
        const right = guestPairPhotos[i] ?? null;
        if (left || right) count += 1;
        slots.push({ left, right });
      } else {
        const src = turnPhotos[i] ?? null;
        if (src) count += 1;
        slots.push({ left: src });
      }
    }

    return { displaySlots: slots, filledCount: count };
  }, [isPaired, layoutCount, soloPhotos, hostPairPhotos, guestPairPhotos, turnPhotos, pairStyle]);

  const handleRetake = useCallback(() => {
    if (busy) return;
    sessionTokenRef.current += 1;
    setCountdownText('');
    setRetakingSlot(null);

    if (isPaired) {
      const nextRoundId = makeSafeId('rnd');
      setPairRoundId(nextRoundId);
      activeRoundRef.current = nextRoundId;
      setHostPairPhotos({});
      setGuestPairPhotos({});
      setTurnPhotos({});
      setSlotPositions({});
      setEditingGrid(false);
      setSelectedSlot(null);
      setTurnNextRole('host');
      setTurnActiveRole(null);
      setPendingDuo(null);
      setPendingTurn(null);
      roomClientRef.current?.sendRetake(nextRoundId);
      setStatus(
        pairStyle === 'alternate'
          ? myRole === 'host'
            ? 'Strip cleared! Press Capture when ready.'
            : `Strip cleared! Waiting for ${partnerName} to press Capture.`
          : 'Strip cleared! Press Capture whenever you are both posed.',
      );
      return;
    }

    setSoloPhotos({});
    setPendingSoloShot(null);
    setSlotPositions({});
    setEditingGrid(false);
    setSelectedSlot(null);
    setStatus(
      cameraReady
        ? 'Strip cleared! Press Capture for your next shot.'
        : 'Enable your camera or upload photos to create a new keepsake.',
    );
  }, [busy, cameraReady, isPaired, myRole, pairStyle, partnerName]);

  // Grid position editing handlers (swap/move slots, adjust zoom/pan framing, clear single slot)
  const handleSwapSlots = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      if (isPaired) {
        if (pairStyle === 'duo') {
          setHostPairPhotos((prev) => swapIndexedRecord(prev, fromIndex, toIndex));
          setGuestPairPhotos((prev) => swapIndexedRecord(prev, fromIndex, toIndex));
        } else {
          setTurnPhotos((prev) => swapIndexedRecord(prev, fromIndex, toIndex));
        }
        roomClientRef.current?.sendSwapSlots(fromIndex, toIndex);
      } else {
        setSoloPhotos((prev) => swapIndexedRecord(prev, fromIndex, toIndex));
      }
      setSlotPositions((prev) => swapPositionEntries(prev, fromIndex, toIndex));
      setSelectedSlot(toIndex);
      setStatus(`Moved Slot ${fromIndex + 1} ↔ Slot ${toIndex + 1}!`);
    },
    [isPaired, pairStyle],
  );

  const handleEditSlotClick = useCallback(
    (slotIndex: number) => {
      if (selectedSlot === null) {
        setSelectedSlot(slotIndex);
        setStatus(`Slot ${slotIndex + 1} selected — tap "Move & Zoom" to edit framing, or tap another slot to swap.`);
        return;
      }
      if (selectedSlot === slotIndex) {
        setAdjustingSlot(slotIndex);
        return;
      }
      handleSwapSlots(selectedSlot, slotIndex);
    },
    [handleSwapSlots, selectedSlot],
  );

  const handleSetSlotPosition = useCallback(
    (posKey: string, nextPos: PhotoPosition) => {
      const clamped = clampPhotoPosition(nextPos);
      setSlotPositions((prev) => ({ ...prev, [posKey]: clamped }));
      if (isPaired) {
        roomClientRef.current?.sendSlotPosition(posKey, clamped);
      }
    },
    [isPaired],
  );

  const handleResetSlotPosition = useCallback(
    (posKey: string) => {
      setSlotPositions((prev) => {
        const next = { ...prev };
        delete next[posKey];
        return next;
      });
      if (isPaired) {
        roomClientRef.current?.sendSlotPosition(posKey, DEFAULT_PHOTO_POSITION);
      }
    },
    [isPaired],
  );

  const handleClearSingleSlot = useCallback(
    (slotIndex: number) => {
      if (isPaired) {
        if (pairStyle === 'duo') {
          setHostPairPhotos((prev) => {
            const next = { ...prev };
            delete next[slotIndex];
            return next;
          });
          setGuestPairPhotos((prev) => {
            const next = { ...prev };
            delete next[slotIndex];
            return next;
          });
        } else {
          setTurnPhotos((prev) => {
            const next = { ...prev };
            delete next[slotIndex];
            return next;
          });
        }
        roomClientRef.current?.sendClearSlot(slotIndex);
      } else {
        setSoloPhotos((prev) => {
          const next = { ...prev };
          delete next[slotIndex];
          return next;
        });
      }
      setSlotPositions((prev) => {
        const next = { ...prev };
        delete next[`${slotIndex}`];
        delete next[`${slotIndex}-L`];
        delete next[`${slotIndex}-R`];
        return next;
      });
      setSelectedSlot(null);
      setAdjustingSlot(null);
      setStatus(`Cleared Slot ${slotIndex + 1}.`);
    },
    [isPaired, pairStyle],
  );

  const handleDownload = useCallback(async () => {
    if (filledCount === 0 || downloading) return;
    setDownloading(true);
    try {
      const blob = await generateStripBlob({
        slots: displaySlots,
        slotPositions,
        layoutCount,
        designId,
        stickerId,
        cropMode,
        orientation,
        cornerStyle,
        caption,
        showDate,
        isPaired,
        pairStyle,
      });
      const slug = isPaired ? 'duo' : `${layoutCount}-shot`;
      triggerBlobDownload(blob, `miksphotobooth-${slug}-${orientation}-${designId}.jpg`);

      try {
        const thumbnail = await generateStripThumbnail(blob, 360);
        const saved = saveToGallery(account?.id ?? null, {
          id: makeSafeId('strip'),
          createdAt: Date.now(),
          caption: caption.trim() || 'MIKSPHOTOBOOTH ✳',
          layoutCount,
          designId,
          stickerId,
          isPaired,
          thumbnail,
        });
        setGalleryItems(saved);
      } catch {
        // non-fatal if storage is full
      }

      setStatus('Downloaded and saved to your gallery!');
    } catch {
      setStatus('Could not create the photo strip file. Please try again.');
    } finally {
      setDownloading(false);
    }
  }, [
    account?.id,
    caption,
    cornerStyle,
    cropMode,
    designId,
    displaySlots,
    downloading,
    filledCount,
    isPaired,
    layoutCount,
    orientation,
    pairStyle,
    showDate,
    slotPositions,
    stickerId,
  ]);

  const handleCopyStrip = useCallback(async () => {
    if (filledCount === 0 || downloading) return;
    setDownloading(true);
    try {
      const blob = await generateStripBlob({
        slots: displaySlots,
        slotPositions,
        layoutCount,
        designId,
        stickerId,
        cropMode,
        orientation,
        cornerStyle,
        caption,
        showDate,
        isPaired,
        pairStyle,
      });
      const ok = await copyBlobAsPng(blob);
      if (ok) {
        setCopiedImage(true);
        setStatus('Strip copied! Paste it directly into Messenger, Discord, or iMessage.');
        window.setTimeout(() => setCopiedImage(false), 2000);
      } else {
        setStatus('Clipboard image copy is not supported here—use Download strip instead.');
      }
    } catch {
      setStatus('Could not copy the strip right now.');
    } finally {
      setDownloading(false);
    }
  }, [
    caption,
    cornerStyle,
    cropMode,
    designId,
    displaySlots,
    downloading,
    filledCount,
    isPaired,
    layoutCount,
    orientation,
    pairStyle,
    showDate,
    slotPositions,
    stickerId,
  ]);

  const handleDeleteGalleryItem = useCallback(
    (id: string) => {
      const next = deleteFromGallery(account?.id ?? null, id);
      setGalleryItems(next);
    },
    [account?.id],
  );

  const handleDownloadGalleryItem = useCallback((item: SavedStrip) => {
    const link = document.createElement('a');
    link.href = item.thumbnail;
    link.download = `miksphotobooth-${item.layoutCount}-shot-${item.designId}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  const handleUploadChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(event.target.files ?? []).slice(0, layoutCount);
      event.target.value = '';
      if (!files.length || busy) return;

      if (isPaired) {
        setStatus('Leave the duo room to upload solo photos from your device.');
        return;
      }

      const emptySlots: number[] = [];
      for (let i = 0; i < layoutCount; i += 1) {
        if (!soloPhotos[i]) emptySlots.push(i);
      }
      const targetSlots =
        emptySlots.length > 0
          ? emptySlots.slice(0, files.length)
          : Array.from({ length: Math.min(files.length, layoutCount) }).map((_, i) => i);
      const toProcess = files.slice(0, targetSlots.length);

      setBusy(true);
      setStatus('Adding your photos to the keepsake…');
      try {
        const processed = await Promise.all(
          toProcess.map((file) =>
            processUploadedPhoto(file, filterRef.current, brightnessRef.current),
          ),
        );
        const nextPhotos: Record<number, string> = { ...soloPhotos };
        processed.forEach((img, idx) => {
          nextPhotos[targetSlots[idx]] = img;
        });
        setSoloPhotos(nextPhotos);
        const nextCount = Array.from({ length: layoutCount }).filter((_, i) =>
          Boolean(nextPhotos[i]),
        ).length;
        if (nextCount >= layoutCount) {
          setStatus('Your keepsake is ready! Toggle Smart crop or No crop anytime.');
        } else {
          setStatus(
            `Added ${nextCount} of ${layoutCount} photos. Upload or snap ${
              layoutCount - nextCount
            } more.`,
          );
        }
      } catch {
        setStatus('Could not read one of those image files. Try JPG, PNG, or WebP.');
      } finally {
        setBusy(false);
      }
    },
    [busy, isPaired, layoutCount, soloPhotos],
  );

  const activeFilter = FILTER_MAP[filter];
  const displayOwnerName = account?.displayName || myName.trim() || 'Your';

  // View mode & manual review state
  const isDuoSplit = isPaired && pairStyle === 'duo';
  const isTakeTurns = isPaired && pairStyle === 'alternate';
  const isMyTurnNow = isTakeTurns && turnNextRole === myRole;
  const isPartnerTurnNow = isTakeTurns && turnNextRole !== myRole;
  const hasPendingDuo = isDuoSplit && Boolean(pendingDuo);
  const hasPendingTurn = isTakeTurns && Boolean(pendingTurn);
  const hasPendingSolo = !isPaired && Boolean(pendingSoloShot);
  const canChooseSlot =
    hasPendingSolo ||
    hasPendingDuo ||
    (hasPendingTurn && pendingTurn?.role === myRole);
  const isReviewingAny = hasPendingSolo || hasPendingDuo || hasPendingTurn;

  const showSplitLive = isDuoSplit && !isReviewingAny;
  const showPartnerMain = isPartnerTurnNow && !isReviewingAny;
  const partnerVideoReady = Boolean(partnerCameraReady && remoteStream);
  const showPartnerPip = isTakeTurns && isMyTurnNow && !isReviewingAny && partnerVideoReady;
  const showSelfPip = showPartnerMain && cameraReady;

  const hostVideoIsSelf = myRole === 'host';
  const videoFitClass =
    cropMode === 'crop' ? 'object-cover object-[50%_26%]' : 'object-contain';

  const startButtonDisabled = isTakeTurns
    ? busy || hasPendingTurn || isPartnerTurnNow || !cameraReady
    : isDuoSplit
      ? busy || hasPendingDuo || (!cameraReady && !partnerCameraReady)
      : !cameraReady || busy || hasPendingSolo;

  const startButtonLabel = isTakeTurns
    ? busy
      ? turnActiveRole === myRole
        ? 'Capturing…'
        : `${partnerName} is shooting…`
      : hasPendingTurn
        ? pendingTurn?.role === myRole
          ? 'Retake or pick slot ↓'
          : `Waiting for ${partnerName}…`
        : isPartnerTurnNow
          ? `Waiting for ${partnerName}…`
          : !cameraReady
            ? 'Enable camera for your turn'
            : 'Capture my shot'
    : isDuoSplit
      ? busy
        ? 'Capturing together…'
        : hasPendingDuo
          ? 'Retake or pick slot ↓'
          : 'Capture duo shot'
      : busy
        ? 'Capturing…'
        : hasPendingSolo
          ? 'Retake or pick slot ↓'
          : 'Capture photo';

  return (
    <>
      {/* Full-viewport softbox Ring Light overlay for dark rooms */}
      {lightMode !== 'off' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-40 transition-all duration-300 ${LIGHT_OVERLAY_CLASS[lightMode]}`}
        />
      )}

      <main className="relative z-10 mx-auto max-w-[1180px] px-[15px] py-[17px] md:px-[34px] md:pt-[22px] md:pb-[22px]">
        {/* Topbar */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-[15px]">
          <a
            href="#"
            className="flex items-center text-[19px] font-bold tracking-[-0.5px] text-ink no-underline"
          >
            <span className="animate-gentle-spin mr-[7px] inline-block text-[23px] leading-none text-accent">
              ✳
            </span>
            <span>
              miks<span className="font-serif font-semibold text-accent italic">photobooth</span>
            </span>
          </a>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleCycleLight}
              title="Toggle screen ring light for dark rooms"
              className={`flex cursor-pointer items-center gap-1.5 rounded-[5px] border px-2.5 py-1.5 font-sans text-[11px] font-semibold transition-colors ${
                lightMode !== 'off'
                  ? 'border-accent bg-accent text-white'
                  : 'border-line bg-surface text-ink hover:border-accent'
              }`}
            >
              <Sun size={13} />
              <span className="hidden sm:inline">{LIGHT_LABELS[lightMode]}</span>
            </button>

            <button
              type="button"
              onClick={() => setChatHallOpen(true)}
              className="flex cursor-pointer items-center gap-1.5 rounded-[5px] border border-line bg-surface px-2.5 py-1.5 font-sans text-[11px] font-semibold text-ink transition-colors hover:border-accent"
            >
              <MessageSquare size={13} className="text-accent" />
              <span className="hidden sm:inline">Chat Hall</span>
            </button>

            {isVerifiedAdmin && (
              <button
                type="button"
                onClick={() => setAdminHallOpen(true)}
                className="flex cursor-pointer items-center gap-1.5 rounded-[5px] border-0 bg-[#dc2626] px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-[0.5px] text-white transition-colors hover:bg-[#b91c1c]"
              >
                <Shield size={12} />
                <span>Admin Hall</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              className="flex cursor-pointer items-center gap-1.5 rounded-[5px] border border-line bg-surface px-2.5 py-1.5 font-sans text-[11px] font-semibold text-ink transition-colors hover:border-accent"
            >
              <Images size={13} className="text-accent" />
              <span className="hidden sm:inline">Gallery</span>
              {galleryItems.length > 0 && (
                <span className="rounded bg-mat px-1.5 py-0.5 font-mono text-[9px] text-ink">
                  {galleryItems.length}
                </span>
              )}
            </button>

            {isVerifiedAdmin ? (
              <div className="flex items-center gap-1.5 rounded-[5px] border border-[#dc2626]/40 bg-[#fef2f2] py-1 pr-2 pl-1.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#dc2626] font-mono text-[10px] font-bold text-white">
                  <Shield size={11} />
                </span>
                <span className="text-[11px] font-bold text-[#dc2626]">{ADMIN_DISPLAY_NAME}</span>
                <button
                  type="button"
                  onClick={handleLogOut}
                  title="Log out"
                  aria-label="Log out"
                  className="flex cursor-pointer items-center border-0 bg-transparent p-1 text-[#991b1b] hover:text-[#7f1d1d]"
                >
                  <LogOut size={13} />
                </button>
              </div>
            ) : account ? (
              <div className="flex items-center gap-2 rounded-[5px] border border-line bg-surface py-1 pr-2 pl-1.5">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-[10px] font-semibold text-white ${
                    AVATAR_BG[account.avatarColor] ?? 'bg-accent'
                  }`}
                >
                  {account.displayName.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-[100px] truncate text-[11px] font-semibold text-ink sm:inline">
                  {account.displayName}
                </span>
                <button
                  type="button"
                  onClick={handleLogOut}
                  title="Log out"
                  aria-label="Log out"
                  className="flex cursor-pointer items-center border-0 bg-transparent p-1 text-muted hover:text-ink"
                >
                  <LogOut size={13} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalSection('local');
                    setAuthModalMode('login');
                  }}
                  className="cursor-pointer rounded-[5px] border border-line bg-surface px-3 py-1.5 font-sans text-[11px] font-semibold text-ink transition-colors hover:border-accent"
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalSection('local');
                    setAuthModalMode('signup');
                  }}
                  className="flex cursor-pointer items-center gap-1 rounded-[5px] border-0 bg-ink px-3 py-1.5 font-sans text-[11px] font-semibold text-white transition-colors hover:bg-accent"
                >
                  <UserIcon size={12} />
                  Sign up
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Global Broadcast Banner from Admin:Miks */}
        {activeBroadcast && (
          <div className="mt-3">
            <BroadcastBanner
              announcement={activeBroadcast}
              onDismiss={handleDismissBroadcast}
              onOpenChatHall={() => setChatHallOpen(true)}
            />
          </div>
        )}

        {/* Hero Intro */}
        <section className="pt-[24px] pb-[18px] md:pt-[28px] md:pb-[20px]">
          <p className="m-0 mb-[7px] font-mono text-[10px] tracking-[1.4px] text-accent">
            YOUR COZY ONLINE PHOTO BOOTH
          </p>
          <h1 className="m-0 text-[clamp(38px,5.5vw,58px)] leading-[0.98] font-bold tracking-[-2.6px] text-ink">
            Snap, chat &amp; keep every{' '}
            <em className="font-serif font-semibold text-accent italic">moment.</em>
          </h1>
          <p className="mt-[10px] mb-0 text-[14px] text-muted">
            Strike a pose solo, or pair with a friend using a room code—complete with live chat.
          </p>
        </section>

        {/* Duo Pairing Bar */}
        <PairPanel
          roomState={roomState}
          roomCode={roomCode}
          initialJoinCode={initialJoinCode}
          myName={isVerifiedAdmin ? ADMIN_DISPLAY_NAME : account?.displayName || myName}
          onChangeMyName={handleChangeMyName}
          partnerName={partnerName}
          partnerCameraReady={partnerCameraReady}
          pairStyle={pairStyle}
          onChangePairStyle={handleSelectPairStyle}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onLeaveRoom={handleLeaveRoom}
          roomError={roomError}
          busy={busy}
          chatOpen={chatOpen}
          unreadCount={unreadCount}
          onToggleChat={() => setChatOpen((prev) => !prev)}
        />

        {/* Main Booth Grid */}
        <section className="grid grid-cols-1 items-stretch gap-[14px] lg:grid-cols-[1.12fr_0.88fr] lg:gap-[22px]">
          {/* Camera Side */}
          <div className="flex flex-col rounded-[13px] border border-line bg-surface p-[13px] shadow-[0_2px_12px_rgba(39,35,31,0.03)] md:p-[17px]">
            <div className="mb-[12px] flex items-center justify-between font-mono text-[10px] tracking-[1.3px] text-muted">
              <span className="flex items-center">
                <i
                  className={`mr-[7px] inline-block h-[7px] w-[7px] rounded-full transition-colors ${
                    (showPartnerMain ? partnerVideoReady : cameraReady)
                      ? 'bg-live'
                      : 'bg-muted/45'
                  }`}
                />
                {hasPendingDuo
                  ? 'REVIEW DUO SHOT'
                  : hasPendingTurn
                    ? 'REVIEW TURN SHOT'
                    : hasPendingSolo
                      ? 'REVIEW PHOTO'
                      : showSplitLive
                        ? 'LIVE SPLIT · YOU & ' + partnerName.toUpperCase()
                        : showPartnerMain
                          ? `${partnerName.toUpperCase()}'S TURN · LIVE`
                          : isMyTurnNow
                            ? 'YOUR TURN · TAKE TURNS'
                            : 'CAMERA PREVIEW'}
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSwitchCamera}
                  disabled={busy || cameraLoading}
                  title="Switch front/back camera"
                  className="flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-mono text-[9px] tracking-[1px] text-muted hover:text-ink disabled:opacity-40"
                >
                  <SwitchCamera size={12} />
                  {facingMode === 'user' ? 'FRONT' : 'BACK'}
                </button>
                <span>
                  {filledCount} / {layoutCount}
                </span>
              </div>
            </div>

            <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-[7px] bg-booth-dark">
              {/* Own live video (always mounted to preserve srcObject cleanly) */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={previewVideoFilterStyle}
                className={`${videoFitClass} ${activeFilter.className} ${mirror ? '-scale-x-100' : ''} ${
                  showSplitLive && cameraReady
                    ? `absolute inset-y-0 z-10 h-full w-1/2 bg-booth-dark ${
                        hostVideoIsSelf ? 'left-0' : 'right-0'
                      }`
                    : showSelfPip
                      ? 'absolute right-[10px] bottom-[10px] z-20 h-[25%] max-h-[108px] w-[25%] max-w-[144px] rounded-[6px] border-2 border-white/75 bg-booth-dark shadow-[0_6px_18px_rgba(0,0,0,0.45)]'
                      : isReviewingAny || showPartnerMain || !cameraReady
                        ? 'pointer-events-none absolute inset-0 h-full w-full opacity-0'
                        : 'relative z-10 h-full w-full opacity-100'
                }`}
              />

              {/* Partner live video (always mounted to preserve srcObject cleanly) */}
              <video
                ref={partnerVideoRef}
                autoPlay
                playsInline
                muted
                style={partnerVideoFilterStyle}
                className={`${videoFitClass} ${partnerActiveFilter.className} ${
                  partnerLook.mirror ? '-scale-x-100' : ''
                } ${
                  showSplitLive && partnerVideoReady
                    ? `absolute inset-y-0 z-10 h-full w-1/2 bg-booth-dark ${
                        hostVideoIsSelf ? 'right-0' : 'left-0'
                      }`
                    : showPartnerMain && partnerVideoReady
                      ? 'relative z-10 h-full w-full opacity-100'
                      : showPartnerPip
                        ? 'absolute right-[10px] bottom-[10px] z-20 h-[25%] max-h-[108px] w-[25%] max-w-[144px] rounded-[6px] border-2 border-white/75 bg-booth-dark shadow-[0_6px_18px_rgba(0,0,0,0.45)]'
                        : 'pointer-events-none absolute inset-0 h-full w-full opacity-0'
                }`}
              />

              {/* Live Side-by-Side Split Divider & Labels */}
              {showSplitLive && (
                <>
                  <div className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-[2px] -translate-x-1/2 bg-white/40" />
                  <span className="pointer-events-none absolute bottom-[10px] left-[10px] z-30 rounded-[3px] bg-ink/75 px-1.5 py-0.5 font-mono text-[8px] tracking-[0.8px] text-white uppercase">
                    {hostVideoIsSelf ? 'You' : partnerName}
                  </span>
                  <span className="pointer-events-none absolute right-[10px] bottom-[10px] z-30 rounded-[3px] bg-ink/75 px-1.5 py-0.5 font-mono text-[8px] tracking-[0.8px] text-white uppercase">
                    {hostVideoIsSelf ? partnerName : 'You'}
                  </span>
                  {!(hostVideoIsSelf ? cameraReady : partnerVideoReady) && (
                    <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex w-1/2 flex-col items-center justify-center gap-1 px-3 text-center text-[#e8ded2]">
                      <span className="text-[28px] leading-none text-accent">◎</span>
                      <span className="text-[11px] font-medium">
                        {hostVideoIsSelf
                          ? 'Enable your camera'
                          : partnerCameraReady
                            ? `Connecting ${partnerName}…`
                            : `${partnerName}'s cam off`}
                      </span>
                    </div>
                  )}
                  {!(hostVideoIsSelf ? partnerVideoReady : cameraReady) && (
                    <div className="pointer-events-none absolute inset-y-0 right-0 z-10 flex w-1/2 flex-col items-center justify-center gap-1 px-3 text-center text-[#e8ded2]">
                      <span className="text-[28px] leading-none text-accent">◎</span>
                      <span className="text-[11px] font-medium">
                        {!hostVideoIsSelf
                          ? 'Enable your camera'
                          : partnerCameraReady
                            ? `Connecting ${partnerName}…`
                            : `${partnerName}'s cam off`}
                      </span>
                    </div>
                  )}
                </>
              )}

              {/* Pending Captured Shot Review Preview */}
              {hasPendingDuo && pendingDuo && (
                <div className="absolute inset-0 z-25 grid grid-cols-2 gap-[2px] bg-booth-dark">
                  <div className="flex h-full w-full items-center justify-center overflow-hidden bg-booth-dark">
                    {pendingDuo.host ? (
                      <img
                        src={pendingDuo.host}
                        alt="Captured left shot preview"
                        className={`h-full w-full ${videoFitClass}`}
                      />
                    ) : (
                      <span className="font-mono text-[10px] text-[#b9afa4]">Waiting…</span>
                    )}
                  </div>
                  <div className="flex h-full w-full items-center justify-center overflow-hidden bg-booth-dark">
                    {pendingDuo.guest ? (
                      <img
                        src={pendingDuo.guest}
                        alt="Captured right shot preview"
                        className={`h-full w-full ${videoFitClass}`}
                      />
                    ) : (
                      <span className="font-mono text-[10px] text-[#b9afa4]">Waiting…</span>
                    )}
                  </div>
                </div>
              )}

              {hasPendingTurn && pendingTurn && (
                <div className="absolute inset-0 z-25 flex items-center justify-center bg-booth-dark">
                  {pendingTurn.imageData ? (
                    <img
                      src={pendingTurn.imageData}
                      alt="Captured turn shot preview"
                      className={`h-full w-full ${videoFitClass}`}
                    />
                  ) : (
                    <span className="font-mono text-[10px] text-[#b9afa4]">Loading preview…</span>
                  )}
                </div>
              )}

              {hasPendingSolo && pendingSoloShot && (
                <div className="absolute inset-0 z-25 flex items-center justify-center bg-booth-dark">
                  <img
                    src={pendingSoloShot}
                    alt="Captured shot preview"
                    className={`h-full w-full ${videoFitClass}`}
                  />
                </div>
              )}

              {/* Corner PiP name label */}
              {(showPartnerPip || showSelfPip) && (
                <span className="pointer-events-none absolute right-[16px] bottom-[15px] z-30 rounded-[3px] bg-ink/75 px-1.5 py-0.5 font-mono text-[8px] tracking-[0.8px] text-white uppercase">
                  {showSelfPip ? 'You' : partnerName}
                </span>
              )}

              {/* Subtle status badge inside viewfinder for Take Turns & Review */}
              {(isTakeTurns || isReviewingAny) && (
                <div className="pointer-events-none absolute top-[12px] left-1/2 z-30 -translate-x-1/2 rounded-full border border-white/25 bg-ink/75 px-3 py-1 font-mono text-[9px] tracking-[0.7px] whitespace-nowrap text-white backdrop-blur-xs">
                  {isReviewingAny
                    ? canChooseSlot
                      ? 'RETAKE OR CHOOSE A GRID SLOT'
                      : `WAITING FOR ${partnerName.toUpperCase()} TO PLACE SHOT`
                    : busy
                      ? turnActiveRole === myRole
                        ? 'SMILE!'
                        : `${partnerName.toUpperCase()} IS POSING`
                      : isPartnerTurnNow
                        ? `WAITING FOR ${partnerName.toUpperCase()} TO PRESS CAPTURE`
                        : 'YOUR TURN · PRESS CAPTURE'}
                </div>
              )}

              <canvas ref={captureCanvasRef} className="hidden" />
              <canvas ref={syncCanvasRef} className="hidden" />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleUploadChange}
                className="hidden"
                aria-label="Upload photos for strip"
              />

              {showPartnerMain && !partnerVideoReady && (
                <div className="relative z-10 flex flex-col items-center justify-center gap-[7px] px-6 text-center text-[#e8ded2]">
                  <div className="text-[42px] leading-none text-accent">◎</div>
                  <strong className="text-[14px] font-semibold">
                    {partnerCameraReady
                      ? `Connecting ${partnerName}'s live video…`
                      : `${partnerName}'s camera is off`}
                  </strong>
                  <span className="text-[11px] text-[#b9afa4]">
                    {partnerCameraReady
                      ? `Waiting for ${partnerName} to press Capture.`
                      : `Once ${partnerName} enables their camera, you'll see them live here.`}
                  </span>
                </div>
              )}

              {!isReviewingAny && !showSplitLive && !showPartnerMain && !cameraReady && (
                <div className="relative z-10 flex flex-col items-center justify-center gap-[7px] px-6 text-center text-[#e8ded2]">
                  <div className="text-[45px] leading-none text-accent">◎</div>
                  <strong className="text-[14px] font-semibold">Your camera goes here</strong>
                  <span className="text-[11px] text-[#b9afa4]">Allow camera access to begin</span>
                  {!isPaired && (
                    <button
                      type="button"
                      onClick={() => !busy && fileInputRef.current?.click()}
                      disabled={busy}
                      className="mt-2 cursor-pointer border-0 bg-transparent font-mono text-[10px] tracking-[0.8px] text-[#e8ded2]/80 underline decoration-[#e8ded2]/40 underline-offset-4 transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      or upload {layoutCount} {layoutCount === 1 ? 'photo' : 'photos'}
                    </button>
                  )}
                </div>
              )}

              {flashTick > 0 && (
                <div
                  key={flashTick}
                  aria-hidden="true"
                  className="animate-shutter-flash pointer-events-none absolute inset-0 z-30 bg-white"
                />
              )}

              <div
                aria-live="polite"
                className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
              >
                {countdownText && (
                  <span
                    key={countdownTick}
                    className="animate-countdown-pop text-[90px] font-bold text-white [text-shadow:0_3px_20px_rgba(0,0,0,0.55)]"
                  >
                    {countdownText}
                  </span>
                )}
              </div>

              <div className="pointer-events-none absolute top-[12px] left-[12px] z-20 h-[17px] w-[17px] border-t border-l border-white/55" />
              <div className="pointer-events-none absolute top-[12px] right-[12px] z-20 h-[17px] w-[17px] border-t border-r border-white/55" />
              <div className="pointer-events-none absolute bottom-[12px] left-[12px] z-20 h-[17px] w-[17px] border-b border-l border-white/55" />
              <div className="pointer-events-none absolute right-[12px] bottom-[12px] z-20 h-[17px] w-[17px] border-r border-b border-white/55" />
            </div>

            {/* Post-shot Retake or Choose Grid Slot prompt bar */}
            {canChooseSlot && (
              <div className="mt-[11px] flex flex-col gap-2 rounded-[7px] border border-accent bg-accent/8 px-3 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold tracking-[0.9px] text-accent">
                    KEEP OR RETAKE? · TAP A GRID SLOT
                  </span>
                  <button
                    type="button"
                    onClick={handleRetakePending}
                    className="cursor-pointer rounded-[4px] border border-line bg-surface px-2.5 py-1 font-sans text-[11px] font-semibold text-ink transition-colors hover:border-accent"
                  >
                    ↺ Retake
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {Array.from({ length: layoutCount }).map((_, idx) => {
                    const slot = displaySlots[idx] ?? {};
                    const isFilled = Boolean(slot.left || slot.right);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handlePlacePendingInSlot(idx)}
                        className="flex cursor-pointer items-center gap-1 rounded-[4px] border border-accent/55 bg-surface px-2.5 py-1 font-mono text-[10px] font-semibold text-ink transition-colors hover:bg-accent hover:text-white"
                      >
                        <span>0{idx + 1}</span>
                        {isFilled && (
                          <span className="text-[8px] opacity-70">replace</span>
                        )}
                      </button>
                    );
                  })}
                  <span className="ml-1 text-[10px] text-muted">
                    or tap the strip grid directly →
                  </span>
                </div>
              </div>
            )}

            {/* Lighting / Brightness helper bar */}
            <div className="mt-[11px] flex flex-wrap items-center gap-2 rounded-[6px] border border-line bg-paper/70 px-2.5 py-2">
              <button
                type="button"
                onClick={handleCycleLight}
                className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-[4px] border px-2 py-1 font-mono text-[9px] font-medium tracking-[0.8px] transition-colors ${
                  lightMode !== 'off'
                    ? 'border-accent bg-accent text-white'
                    : 'border-line bg-surface text-ink hover:border-accent'
                }`}
              >
                <Sun size={11} />
                LIGHT: {LIGHT_LABELS[lightMode].toUpperCase()}
              </button>

              <label className="flex min-w-[140px] flex-1 items-center gap-2 font-mono text-[9px] tracking-[0.8px] text-muted">
                <span>BRIGHT</span>
                <input
                  type="range"
                  min={-20}
                  max={45}
                  step={5}
                  value={brightnessBoost}
                  onChange={(e) => setBrightnessBoost(Number(e.target.value))}
                  aria-label="Camera brightness boost"
                  className="h-1.5 flex-1 cursor-pointer accent-accent"
                />
                <span className="w-[34px] text-right text-ink">
                  {brightnessBoost > 0 ? `+${brightnessBoost}%` : `${brightnessBoost}%`}
                </span>
              </label>
            </div>

            {/* Filters, Timer, Sound, Mirror */}
            <div className="pt-[12px]">
              <div className="mb-[8px] flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] tracking-[1.3px] text-muted">
                  LOOK · {activeFilter.label.toUpperCase()}
                </span>

                <div className="flex items-center gap-3">
                  <div className="flex items-center rounded-[4px] border border-line bg-paper p-0.5">
                    {TIMER_OPTIONS.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        disabled={busy}
                        onClick={() => setTimerSeconds(sec)}
                        className={`cursor-pointer rounded-[3px] border-0 px-1.5 py-0.5 font-mono text-[9px] font-medium transition-colors ${
                          timerSeconds === sec
                            ? 'bg-ink text-white'
                            : 'bg-transparent text-muted hover:text-ink'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSoundEnabled((prev) => !prev)}
                    aria-label={soundEnabled ? 'Mute booth sounds' : 'Enable booth sounds'}
                    title={soundEnabled ? 'Sound on' : 'Sound muted'}
                    className="flex cursor-pointer items-center border-0 bg-transparent p-0 text-muted hover:text-ink"
                  >
                    {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                  </button>

                  <label className="flex cursor-pointer items-center gap-[5px] font-sans text-[12px] text-muted select-none">
                    <input
                      id="mirror"
                      type="checkbox"
                      checked={mirror}
                      onChange={(e) => setMirror(e.target.checked)}
                      className="accent-accent"
                    />
                    Mirror
                  </label>
                </div>
              </div>

              <div className="soft-scroll mb-[13px] flex gap-[6px] overflow-x-auto pb-1.5">
                {FILTERS.map((opt) => {
                  const selected = filter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFilter(opt.value)}
                      className={`flex shrink-0 cursor-pointer items-center gap-[6px] rounded-[5px] border px-[9px] py-[6px] font-sans text-[11px] font-medium transition-colors ${
                        selected
                          ? 'border-ink bg-ink text-white'
                          : 'border-line bg-paper text-ink hover:border-accent/60'
                      }`}
                    >
                      <span
                        className={`h-[10px] w-[10px] rounded-full border border-black/15 ${FILTER_SWATCH_BG[opt.value]}`}
                      />
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-[9px]">
                <button
                  type="button"
                  onClick={handleCameraButtonClick}
                  disabled={busy || cameraLoading}
                  className="cursor-pointer rounded-[5px] border-0 bg-mat px-[11px] py-[12px] font-sans text-[12px] font-semibold text-ink transition-all duration-200 hover:not-disabled:-translate-y-px hover:not-disabled:bg-mat-hover disabled:cursor-not-allowed disabled:opacity-40 md:px-[15px]"
                >
                  {cameraLoading
                    ? 'Starting…'
                    : cameraReady
                      ? 'Turn off camera'
                      : 'Enable camera'}
                </button>
                <button
                  type="button"
                  onClick={() => void startSession()}
                  disabled={startButtonDisabled}
                  className="flex flex-1 cursor-pointer items-center justify-between rounded-[5px] border-0 bg-accent px-[11px] py-[12px] font-sans text-[12px] font-semibold text-white transition-all duration-200 hover:not-disabled:-translate-y-px hover:not-disabled:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 md:px-[15px]"
                >
                  <span>{startButtonLabel}</span>
                  <span>↗</span>
                </button>
              </div>

              <p className="mt-[10px] mb-0 text-[10px] leading-[1.5] text-muted">{status}</p>
            </div>
          </div>

          {/* Result Side */}
          <aside className="flex min-h-[460px] flex-col rounded-[13px] border border-line bg-surface p-[13px] shadow-[0_2px_12px_rgba(39,35,31,0.03)] lg:min-h-0 md:p-[17px]">
            <div className="flex items-center justify-between">
              <div>
                <p className="m-0 mb-[4px] font-mono text-[10px] tracking-[1.3px] text-accent">
                  YOUR KEEPSAKE
                </p>
                <h2 className="m-0 font-serif text-[25px] font-semibold text-ink">
                  Photo strip
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={filledCount === 0 || busy || canChooseSlot}
                  onClick={() => {
                    setEditingGrid((prev) => {
                      const next = !prev;
                      if (!next) setSelectedSlot(null);
                      return next;
                    });
                  }}
                  title="Edit photo positions, swap slots, or adjust framing"
                  className={`flex cursor-pointer items-center gap-1 rounded-[4px] border px-[8px] py-[5px] font-mono text-[9px] font-medium tracking-[1px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                    editingGrid && !canChooseSlot
                      ? 'border-accent bg-accent text-white'
                      : 'border-line bg-paper text-ink hover:border-accent'
                  }`}
                >
                  <Move size={10} />
                  {editingGrid && !canChooseSlot ? 'DONE' : 'EDIT GRID'}
                </button>
                <span className="rounded-[3px] border border-line px-[8px] py-[5px] font-mono text-[9px] tracking-[1.3px] text-muted">
                  0{layoutCount} {layoutCount === 1 ? 'FRAME' : 'FRAMES'}
                </span>
              </div>
            </div>

            {/* Layout, Design, Framing, Corners & Sticker Pickers */}
            <div className="mt-[12px] flex flex-col gap-[8px] border-b border-line pb-[11px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-[4px]">
                  <span className="mr-0.5 font-mono text-[9px] tracking-[1.2px] text-muted">
                    COUNT
                  </span>
                  {LAYOUTS.map((layout) => {
                    const selected = layoutCount === layout.count;
                    return (
                      <button
                        key={layout.count}
                        type="button"
                        disabled={busy}
                        onClick={() => handleSelectLayout(layout.count)}
                        className={`cursor-pointer rounded-[4px] border px-[7px] py-[3px] font-mono text-[10px] font-medium transition-colors disabled:opacity-45 ${
                          selected
                            ? 'border-accent bg-accent text-white'
                            : 'border-line bg-paper text-ink hover:border-accent/60'
                        }`}
                      >
                        {layout.count}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Orientation: Landscape / Portrait */}
                  <div className="flex items-center rounded-[4px] border border-line bg-paper p-0.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSelectOrientation('landscape')}
                      title="Landscape frame (4:3)"
                      className={`flex cursor-pointer items-center gap-1 rounded-[3px] border-0 px-1.5 py-0.5 font-sans text-[10px] font-medium transition-colors ${
                        orientation === 'landscape'
                          ? 'bg-ink text-white'
                          : 'bg-transparent text-muted hover:text-ink'
                      }`}
                    >
                      <RectangleHorizontal size={10} />
                      Land
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSelectOrientation('portrait')}
                      title="Portrait frame (3:4)"
                      className={`flex cursor-pointer items-center gap-1 rounded-[3px] border-0 px-1.5 py-0.5 font-sans text-[10px] font-medium transition-colors ${
                        orientation === 'portrait'
                          ? 'bg-ink text-white'
                          : 'bg-transparent text-muted hover:text-ink'
                      }`}
                    >
                      <RectangleVertical size={10} />
                      Port
                    </button>
                  </div>

                  {/* No crop / Smart face-safe crop */}
                  <div className="flex items-center rounded-[4px] border border-line bg-paper p-0.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSelectCropMode('contain')}
                      title="Keep full uncropped shot"
                      className={`flex cursor-pointer items-center gap-1 rounded-[3px] border-0 px-1.5 py-0.5 font-sans text-[10px] font-medium transition-colors ${
                        cropMode === 'contain'
                          ? 'bg-ink text-white'
                          : 'bg-transparent text-muted hover:text-ink'
                      }`}
                    >
                      <Maximize2 size={9} />
                      Full
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSelectCropMode('crop')}
                      title="Face-safe smart crop"
                      className={`flex cursor-pointer items-center gap-1 rounded-[3px] border-0 px-1.5 py-0.5 font-sans text-[10px] font-medium transition-colors ${
                        cropMode === 'crop'
                          ? 'bg-ink text-white'
                          : 'bg-transparent text-muted hover:text-ink'
                      }`}
                    >
                      <Crop size={9} />
                      Crop
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-[6px]">
                <span className="mr-0.5 font-mono text-[9px] tracking-[1.2px] text-muted">
                  DESIGN
                </span>
                {DESIGNS.map((design) => {
                  const selected = designId === design.id;
                  return (
                    <button
                      key={design.id}
                      type="button"
                      disabled={busy}
                      onClick={() => handleSelectDesign(design.id)}
                      title={design.label}
                      aria-label={design.label}
                      className={`h-[19px] w-[19px] cursor-pointer rounded-full border transition-transform hover:scale-110 disabled:opacity-45 ${
                        DESIGN_SWATCH_BG[design.id]
                      } ${selected ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''}`}
                    />
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-[4px]">
                  <span className="mr-0.5 font-mono text-[9px] tracking-[1.2px] text-muted">
                    STAMP
                  </span>
                  {STICKERS.map((sticker) => {
                    const selected = stickerId === sticker.id;
                    return (
                      <button
                        key={sticker.id}
                        type="button"
                        disabled={busy}
                        onClick={() => handleSelectSticker(sticker.id)}
                        title={sticker.label}
                        className={`cursor-pointer rounded-[4px] border px-[6px] py-[2px] font-sans text-[10px] transition-colors disabled:opacity-45 ${
                          selected
                            ? 'border-ink bg-ink text-white'
                            : 'border-line bg-paper text-ink hover:border-accent/60'
                        }`}
                      >
                        {sticker.id === 'none' ? 'None' : sticker.glyph}
                      </button>
                    );
                  })}
                </div>

                {/* Sharp / Rounded corners */}
                <div className="flex items-center rounded-[4px] border border-line bg-paper p-0.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSelectCornerStyle('sharp')}
                    className={`cursor-pointer rounded-[3px] border-0 px-1.5 py-0.5 font-sans text-[10px] font-medium transition-colors ${
                      cornerStyle === 'sharp'
                        ? 'bg-ink text-white'
                        : 'bg-transparent text-muted hover:text-ink'
                    }`}
                  >
                    Sharp
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSelectCornerStyle('rounded')}
                    className={`cursor-pointer rounded-[3px] border-0 px-1.5 py-0.5 font-sans text-[10px] font-medium transition-colors ${
                      cornerStyle === 'rounded'
                        ? 'bg-ink text-white'
                        : 'bg-transparent text-muted hover:text-ink'
                    }`}
                  >
                    Round
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between font-sans text-[10px] text-muted">
                <span>{DESIGN_MAP[designId].label}</span>
                <span>
                  {cropMode === 'crop'
                    ? 'Face-safe smart crop'
                    : 'Full uncropped photo'}
                </span>
              </div>
            </div>

            {/* Strip Preview Mat */}
            <div className="my-[12px] flex min-h-[255px] flex-1 items-center justify-center overflow-hidden rounded-[7px] bg-mat p-[16px]">
              <PhotoStripPreview
                slots={displaySlots}
                filledCount={filledCount}
                layoutCount={layoutCount}
                designId={designId}
                stickerId={stickerId}
                cropMode={cropMode}
                orientation={orientation}
                cornerStyle={cornerStyle}
                caption={caption}
                showDate={showDate}
                isPaired={isPaired}
                pairStyle={pairStyle}
                myLabel="You"
                partnerLabel={partnerName}
                canRetakeSingle={!isPaired && cameraReady && !busy && !canChooseSlot}
                retakingSlot={retakingSlot}
                onRetakeSlot={(idx) => void handleRetakeSingleSlot(idx)}
                choosingSlot={canChooseSlot}
                onSelectSlot={handlePlacePendingInSlot}
                slotPositions={slotPositions}
                editingGrid={editingGrid && !canChooseSlot}
                selectedSlot={selectedSlot}
                onEditSlotClick={handleEditSlotClick}
                onSwapSlots={handleSwapSlots}
              />
            </div>

            {/* Edit Photo Position Panel — direct drag/pinch editor (zero range sliders) */}
            {editingGrid && !canChooseSlot && (
              <div className="mb-[10px] flex flex-col gap-2 rounded-[7px] border border-accent/60 bg-accent/6 px-3 py-2.5">
                {selectedSlot === null ? (
                  <p className="m-0 text-center font-mono text-[9px] tracking-[0.7px] text-accent">
                    DRAG TO SWAP SLOTS · TAP A PHOTO TO MOVE, ZOOM OR DELETE
                  </p>
                ) : (
                  (() => {
                    const slotObj = displaySlots[selectedSlot] ?? {};
                    const activePosKey = isDuoSplit
                      ? `${selectedSlot}-${selectedDuoSide}`
                      : `${selectedSlot}`;
                    const hasPhoto = Boolean(slotObj.left || slotObj.right);
                    return (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-semibold tracking-[0.9px] text-accent">
                              SLOT 0{selectedSlot + 1}
                            </span>
                            {isDuoSplit && (
                              <div className="flex items-center rounded-[4px] border border-line bg-surface p-0.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedDuoSide('L')}
                                  className={`cursor-pointer rounded-[3px] border-0 px-1.5 py-0.5 font-mono text-[9px] ${
                                    selectedDuoSide === 'L'
                                      ? 'bg-ink text-white'
                                      : 'bg-transparent text-muted hover:text-ink'
                                  }`}
                                >
                                  Left
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedDuoSide('R')}
                                  className={`cursor-pointer rounded-[3px] border-0 px-1.5 py-0.5 font-mono text-[9px] ${
                                    selectedDuoSide === 'R'
                                      ? 'bg-ink text-white'
                                      : 'bg-transparent text-muted hover:text-ink'
                                  }`}
                                >
                                  Right
                                </button>
                              </div>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {hasPhoto && (
                              <button
                                type="button"
                                onClick={() => setAdjustingSlot(selectedSlot)}
                                className="flex cursor-pointer items-center gap-1 rounded-[4px] border-0 bg-accent px-2.5 py-1 font-sans text-[10px] font-semibold text-white hover:bg-accent-hover"
                              >
                                <Move size={10} />
                                Move &amp; zoom
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleResetSlotPosition(activePosKey)}
                              title="Reset framing"
                              className="flex cursor-pointer items-center gap-1 rounded-[4px] border border-line bg-surface px-2 py-1 font-sans text-[10px] text-ink hover:border-accent"
                            >
                              <RotateCcw size={10} />
                              Reset
                            </button>
                            {hasPhoto && (
                              <button
                                type="button"
                                onClick={() => handleClearSingleSlot(selectedSlot)}
                                title="Remove photo from this slot"
                                className="flex cursor-pointer items-center gap-1 rounded-[4px] border border-line bg-surface px-2 py-1 font-sans text-[10px] text-[#b4482a] hover:border-[#b4482a]"
                              >
                                <Trash2 size={10} />
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="m-0 text-center text-[9px] text-muted">
                          Tap <strong>Move &amp; zoom</strong> (or tap this slot again) to drag the photo around directly. Tap another slot to swap.
                        </p>
                      </>
                    );
                  })()
                )}
              </div>
            )}

            {/* Caption + Date Controls */}
            <div className="mb-[10px] flex items-center gap-[8px]">
              <input
                type="text"
                value={caption}
                onChange={(e) => handleCaptionChange(e.target.value)}
                maxLength={40}
                placeholder="Strip caption…"
                aria-label="Photo strip caption"
                className="min-w-0 flex-1 rounded-[5px] border border-line bg-paper px-[9px] py-[6px] font-mono text-[10px] tracking-[0.8px] text-ink uppercase outline-none focus:border-accent"
              />
              <label className="flex shrink-0 cursor-pointer items-center gap-[5px] font-sans text-[11px] text-muted select-none">
                <input
                  type="checkbox"
                  checked={showDate}
                  onChange={(e) => handleToggleDate(e.target.checked)}
                  className="accent-accent"
                />
                Date
              </label>
            </div>

            <div className="flex gap-[8px]">
              <button
                type="button"
                onClick={handleRetake}
                disabled={filledCount === 0 || busy}
                className="cursor-pointer rounded-[5px] border-0 bg-mat px-[12px] py-[12px] font-sans text-[12px] font-semibold whitespace-nowrap text-ink transition-all duration-200 hover:not-disabled:-translate-y-px hover:not-disabled:bg-mat-hover disabled:cursor-not-allowed disabled:opacity-40"
              >
                ↺ Clear strip
              </button>
              <button
                type="button"
                onClick={() => void handleCopyStrip()}
                disabled={filledCount === 0 || busy || downloading}
                title="Copy strip image to clipboard"
                aria-label="Copy strip image"
                className="flex cursor-pointer items-center justify-center rounded-[5px] border border-line bg-paper px-[11px] py-[12px] text-ink transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                {copiedImage ? <Check size={14} className="text-live" /> : <Copy size={14} />}
              </button>
              <button
                type="button"
                onClick={() => void handleDownload()}
                disabled={filledCount === 0 || busy || downloading}
                className="flex flex-1 cursor-pointer items-center justify-center rounded-[5px] border-0 bg-accent px-[12px] py-[12px] font-sans text-[12px] font-semibold whitespace-nowrap text-white transition-all duration-200 hover:not-disabled:-translate-y-px hover:not-disabled:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
              >
                {downloading ? 'Preparing…' : 'Download strip ↓'}
              </button>
            </div>

            <p className="mt-[9px] mb-0 text-center text-[10px] leading-[1.5] text-muted">
              {!isPaired && filledCount > 0 && cameraReady
                ? 'Tip: hover any photo to retake just that frame.'
                : 'A little imperfect. A lot memorable.'}
            </p>
          </aside>
        </section>

        {/* Live Paired Booth Chatroom */}
        {isPaired && chatOpen && (
          <ChatRoom
            partnerName={partnerName}
            messages={chatMessages}
            partnerTyping={partnerTyping}
            onSendMessage={handleSendChat}
            onTypingChange={handleTypingChange}
            onClose={() => setChatOpen(false)}
          />
        )}

        <footer className="mt-[22px] flex justify-between border-t border-line pt-[14px] font-mono text-[8px] tracking-[1.3px] text-muted md:text-[9px]">
          <span>MIKSPHOTOBOOTH · MADE FOR YOUR MOMENTS</span>
          <span>✳ &nbsp; SMILE, YOU&apos;RE HERE</span>
        </footer>

        {adjustingSlot !== null && (
          <FrameAdjustModal
            slotIndex={adjustingSlot}
            srcLeft={displaySlots[adjustingSlot]?.left}
            srcRight={displaySlots[adjustingSlot]?.right}
            isDuoSplit={isDuoSplit}
            activeSide={selectedDuoSide}
            onChangeSide={setSelectedDuoSide}
            leftLabel={myRole === 'host' ? 'You' : partnerName}
            rightLabel={myRole === 'host' ? partnerName : 'You'}
            orientation={orientation}
            cropMode={cropMode}
            positions={slotPositions}
            onChangePosition={handleSetSlotPosition}
            onResetPosition={handleResetSlotPosition}
            onRemoveSlot={handleClearSingleSlot}
            onClose={() => setAdjustingSlot(null)}
          />
        )}

        {chatHallOpen && (
          <ChatHallModal
            messages={hallMessages}
            chatOpen={hallChatEnabled}
            firebaseUser={firebaseUser}
            isAdmin={isVerifiedAdmin}
            defaultSenderName={
              isVerifiedAdmin
                ? ADMIN_DISPLAY_NAME
                : account?.displayName || myName || firebaseUser?.displayName || 'Friend'
            }
            defaultSenderColor={isVerifiedAdmin ? ADMIN_COLOR : account?.avatarColor || '#d96d45'}
            onOpenHallSignIn={() => {
              setChatHallOpen(false);
              setAuthModalSection('hall');
              setAuthModalMode('login');
            }}
            onUserReloaded={(u) => {
              setFirebaseUser(u);
              setAuthRefreshTick((t) => t + 1);
            }}
            onOpenAdminHall={
              isVerifiedAdmin
                ? () => {
                    setChatHallOpen(false);
                    setAdminHallOpen(true);
                  }
                : undefined
            }
            onClose={() => setChatHallOpen(false)}
          />
        )}

        {adminHallOpen && isVerifiedAdmin && (
          <AdminHallModal
            announcements={announcements}
            chatOpen={hallChatEnabled}
            onOpenChatHall={() => {
              setAdminHallOpen(false);
              setChatHallOpen(true);
            }}
            onClose={() => setAdminHallOpen(false)}
          />
        )}

        {authModalMode && (
          <AuthModal
            initialMode={authModalMode}
            initialSection={authModalSection}
            onClose={() => setAuthModalMode(null)}
            onSuccess={handleAuthSuccess}
            onHallAuthSuccess={handleHallAuthSuccess}
          />
        )}

        {galleryOpen && (
          <GalleryDrawer
            items={galleryItems}
            ownerName={displayOwnerName}
            onClose={() => setGalleryOpen(false)}
            onDelete={handleDeleteGalleryItem}
            onDownload={handleDownloadGalleryItem}
          />
        )}
      </main>
    </>
  );
}
