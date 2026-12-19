import {
  type ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { PairPanel } from './components/PairPanel';
import { PhotoStripPreview } from './components/PhotoStripPreview';
import {
  auth,
  ensureAuthPersistence,
  formatAuthErrorMessage,
  googleProvider,
  popupResolver,
} from './lib/firebase';
import {
  acceptPairInvite,
  type BoothConfig,
  createPairInvite,
  type DesignId,
  endPairSession,
  findUserByGmail,
  type LayoutCount,
  makeSafeId,
  type MemberRole,
  type PairFrame,
  type PairSession,
  type PairStyle,
  sanitizeCaption,
  subscribeMyPairSessions,
  subscribeRoundFrames,
  syncSignedInUser,
  triggerPairCountdown,
  updatePairBoothConfig,
  uploadPairFrame,
} from './lib/pairService';
import {
  capturePairSyncFrame,
  captureVideoFrame,
  DESIGN_MAP,
  DESIGNS,
  FILTER_MAP,
  type FilterKey,
  FILTERS,
  generateStripBlob,
  LAYOUTS,
  processUploadedPhoto,
  type StripSlot,
  triggerBlobDownload,
} from './lib/photoBooth';

const DESIGN_SWATCH_BG: Record<DesignId, string> = {
  cream: 'bg-[#fffdf9] border-[#d6cbc0]',
  vintage: 'vintage-paper-bg border-[#bfa684]',
  blur: 'blur-aura-bg border-[#d9ced6]',
  mist: 'darkroom-mist-bg border-[#3b3634]',
  film: 'bg-[#1f1c19] border-[#1f1c19]',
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

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export default function App() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const syncCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionTokenRef = useRef(0);
  const filterRef = useRef<FilterKey>('normal');
  const mirrorRef = useRef(true);
  const handledSeqRef = useRef<string>('');
  const captionDebounceRef = useRef<number | null>(null);
  const cameraReadyRef = useRef(false);

  // Auth & Pairing state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [pairSessions, setPairSessions] = useState<PairSession[]>([]);
  const [remoteFrames, setRemoteFrames] = useState<PairFrame[]>([]);
  const [localPairPhotos, setLocalPairPhotos] = useState<Record<number, string>>({});

  // Camera & Booth state
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [filter, setFilter] = useState<FilterKey>('normal');
  const [mirror, setMirror] = useState(true);
  const [layoutCount, setLayoutCount] = useState<LayoutCount>(3);
  const [designId, setDesignId] = useState<DesignId>('cream');
  const [pairStyle, setPairStyle] = useState<PairStyle>('duo');
  const [caption, setCaption] = useState('LITTLE MOMENTS ✳');
  const [showDate, setShowDate] = useState(false);

  // Solo captured photos
  const [soloPhotos, setSoloPhotos] = useState<string[]>([]);

  // Session feedback state
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [countdownText, setCountdownText] = useState('');
  const [countdownTick, setCountdownTick] = useState(0);
  const [flashTick, setFlashTick] = useState(0);
  const [status, setStatus] = useState(
    'Your photos stay on this device in solo mode. Sign in with Gmail to pair with a friend.',
  );

  // Sync refs
  useEffect(() => {
    filterRef.current = filter;
  }, [filter]);

  useEffect(() => {
    mirrorRef.current = mirror;
  }, [mirror]);

  useEffect(() => {
    cameraReadyRef.current = cameraReady;
  }, [cameraReady]);

  // Derived active session & invites
  const activeSession = useMemo(
    () => pairSessions.find((s) => s.status === 'active') ?? null,
    [pairSessions],
  );

  const incomingInvites = useMemo(
    () =>
      user
        ? pairSessions.filter((s) => s.status === 'invited' && s.guestUid === user.uid)
        : [],
    [pairSessions, user],
  );

  const outgoingInvites = useMemo(
    () =>
      user
        ? pairSessions.filter((s) => s.status === 'invited' && s.hostUid === user.uid)
        : [],
    [pairSessions, user],
  );

  const isPaired = Boolean(activeSession && user);
  const myRole: MemberRole | null = useMemo(() => {
    if (!activeSession || !user) return null;
    return activeSession.hostUid === user.uid ? 'host' : 'guest';
  }, [activeSession, user]);

  // Sync shared booth settings from active session into local UI
  useEffect(() => {
    if (!activeSession) return;
    setLayoutCount(activeSession.layoutCount);
    setDesignId(activeSession.designId);
    setPairStyle(activeSession.pairStyle);
    setCaption(activeSession.caption);
    setShowDate(activeSession.showDate);
  }, [
    activeSession?.id,
    activeSession?.layoutCount,
    activeSession?.designId,
    activeSession?.pairStyle,
    activeSession?.caption,
    activeSession?.showDate,
  ]);

  // Clear local pair captures when round or active session changes
  const activeSessionId = activeSession?.id ?? '';
  const activeRoundId = activeSession?.roundId ?? '';
  useEffect(() => {
    setLocalPairPhotos({});
    setRemoteFrames([]);
  }, [activeSessionId, activeRoundId]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void syncSignedInUser(nextUser).catch((err) => {
          console.error('Failed to sync user profile:', err);
        });
      } else {
        setPairSessions([]);
        setRemoteFrames([]);
        setLocalPairPhotos({});
      }
    });
    return unsubscribe;
  }, []);

  // Subscribe to my pair sessions when authenticated
  const uid = user?.uid ?? '';
  useEffect(() => {
    if (!authReady || !uid) return;
    const unsubscribe = subscribeMyPairSessions(
      uid,
      (sessions) => setPairSessions(sessions),
      () => {
        setStatus('Could not sync pairing sessions right now. Please refresh and try again.');
      },
    );
    return unsubscribe;
  }, [authReady, uid]);

  // Subscribe to active round frames
  useEffect(() => {
    if (!authReady || !uid || !activeSessionId || !activeRoundId) return;
    const unsubscribe = subscribeRoundFrames(
      activeSessionId,
      activeRoundId,
      (frames) => setRemoteFrames(frames),
      () => {
        setStatus('Could not load partner photos for this round.');
      },
    );
    return unsubscribe;
  }, [authReady, uid, activeSessionId, activeRoundId]);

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
    setCountdownText('');
  }, []);

  useEffect(() => {
    const handleBeforeUnload = () => stopCamera();
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (captionDebounceRef.current) {
        window.clearTimeout(captionDebounceRef.current);
      }
      stopCamera();
    };
  }, [stopCamera]);

  // Run synchronized paired capture loop
  const executePairedRound = useCallback(
    async (session: PairSession, role: MemberRole, currentUid: string) => {
      const token = sessionTokenRef.current + 1;
      sessionTokenRef.current = token;

      const totalShots = session.layoutCount;
      setBusy(true);
      setLocalPairPhotos({});
      setStatus(`Paired shoot starting! ${totalShots} synchronized shots.`);

      try {
        // Wait until the coordinated targetMs for shot 0
        const now = Date.now();
        const remainingToStart = Math.max(0, session.countdownTargetMs - now);

        for (let shot = 0; shot < totalShots; shot += 1) {
          if (sessionTokenRef.current !== token) return;

          const waitDuration = shot === 0 ? remainingToStart : 2550;
          const stepMs = Math.max(250, Math.min(850, waitDuration / 3));

          const myTurn =
            session.pairStyle === 'duo' ||
            (session.pairStyle === 'alternate' &&
              ((role === 'host' && shot % 2 === 0) ||
                (role === 'guest' && shot % 2 === 1)));

          setStatus(
            session.pairStyle === 'duo'
              ? `Shot ${shot + 1} of ${totalShots} — pose together!`
              : myTurn
                ? `Shot ${shot + 1} of ${totalShots} — your turn!`
                : `Shot ${shot + 1} of ${totalShots} — partner's turn…`,
          );

          for (let n = 3; n >= 1; n -= 1) {
            if (sessionTokenRef.current !== token) return;
            setCountdownText(String(n));
            setCountdownTick((t) => t + 1);
            await wait(stepMs);
          }

          if (sessionTokenRef.current !== token) return;
          setCountdownText('✳');
          setCountdownTick((t) => t + 1);

          if (myTurn && cameraReadyRef.current && videoRef.current && captureCanvasRef.current && syncCanvasRef.current) {
            setFlashTick((t) => t + 1);
            const highRes = captureVideoFrame(
              videoRef.current,
              captureCanvasRef.current,
              filterRef.current,
              mirrorRef.current,
            );
            const syncJpeg = capturePairSyncFrame(
              videoRef.current,
              syncCanvasRef.current,
              filterRef.current,
              mirrorRef.current,
            );
            setLocalPairPhotos((prev) => ({ ...prev, [shot]: highRes }));
            void uploadPairFrame(
              session.id,
              session.roundId,
              shot,
              currentUid,
              role,
              syncJpeg,
            ).catch(() => {
              setStatus('One photo could not upload to your partner. Try retaking if missing.');
            });
          } else if (myTurn && !cameraReadyRef.current) {
            setStatus('Enable your camera so your side joins the photo strip!');
          }

          await wait(240);
          if (sessionTokenRef.current !== token) return;
          setCountdownText('');

          if (shot < totalShots - 1) {
            await wait(650);
          }
        }

        if (sessionTokenRef.current === token) {
          setStatus('Duo strip complete! Waiting a moment for any final partner frames…');
        }
      } catch {
        if (sessionTokenRef.current === token) {
          setStatus('Something went wrong during the duo capture. Please try again.');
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

  // Trigger paired round automatically when countdownSeq increments in Firestore
  useEffect(() => {
    if (!activeSession || !myRole || !user) return;
    if (activeSession.countdownSeq <= 0 || activeSession.countdownTargetMs <= 0) return;

    const seqKey = `${activeSession.id}:${activeSession.roundId}:${activeSession.countdownSeq}`;
    if (handledSeqRef.current === seqKey) return;

    // Ignore stale countdown triggers older than 12 seconds (e.g. when reopening tab)
    if (Date.now() - activeSession.countdownTargetMs > 12000) {
      handledSeqRef.current = seqKey;
      return;
    }

    handledSeqRef.current = seqKey;
    void executePairedRound(activeSession, myRole, user.uid);
  }, [activeSession, myRole, user, executePairedRound]);

  // Auth actions
  const handleSignIn = useCallback(async () => {
    if (authBusy) return;
    setAuthBusy(true);
    setAuthError('');
    try {
      await ensureAuthPersistence();
      const result = await signInWithPopup(auth, googleProvider, popupResolver);

      // Keep login successful even if profile directory sync runs into a temporary issue
      try {
        await syncSignedInUser(result.user);
        setStatus('Signed in with Gmail! Search your friend’s Gmail above to pair up.');
      } catch (syncErr) {
        console.error('Profile sync error after sign-in:', syncErr);
        setStatus('Signed in with Gmail! (Note: profile directory sync had a hiccup.)');
      }
    } catch (err) {
      console.error('Google Sign-In error:', err);
      const friendly = formatAuthErrorMessage(err);
      setAuthError(friendly);
    } finally {
      setAuthBusy(false);
    }
  }, [authBusy]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      setStatus('Signed out. You can still use the photo booth in solo mode.');
    } catch {
      setStatus('Could not sign out right now.');
    }
  }, []);

  const currentConfig: BoothConfig = useMemo(
    () => ({
      layoutCount,
      designId,
      pairStyle,
      caption: sanitizeCaption(caption),
      showDate,
    }),
    [layoutCount, designId, pairStyle, caption, showDate],
  );

  const pushConfigIfPaired = useCallback(
    (override?: Partial<BoothConfig>) => {
      if (!activeSession) return;
      const merged: BoothConfig = {
        ...currentConfig,
        ...override,
      };
      void updatePairBoothConfig(activeSession.id, merged).catch(() => {
        setStatus('Could not sync design change to your partner.');
      });
    },
    [activeSession, currentConfig],
  );

  const handleSelectLayout = useCallback(
    (count: LayoutCount) => {
      setLayoutCount(count);
      if (!isPaired && soloPhotos.length > count) {
        setSoloPhotos((prev) => prev.slice(0, count));
      }
      pushConfigIfPaired({ layoutCount: count });
    },
    [isPaired, soloPhotos.length, pushConfigIfPaired],
  );

  const handleSelectDesign = useCallback(
    (nextDesign: DesignId) => {
      setDesignId(nextDesign);
      pushConfigIfPaired({ designId: nextDesign });
    },
    [pushConfigIfPaired],
  );

  const handleSelectPairStyle = useCallback(
    (nextStyle: PairStyle) => {
      setPairStyle(nextStyle);
      pushConfigIfPaired({ pairStyle: nextStyle });
    },
    [pushConfigIfPaired],
  );

  const handleCaptionChange = useCallback(
    (nextCaption: string) => {
      const clipped = nextCaption.slice(0, 40);
      setCaption(clipped);
      if (!activeSession) return;
      if (captionDebounceRef.current) {
        window.clearTimeout(captionDebounceRef.current);
      }
      captionDebounceRef.current = window.setTimeout(() => {
        void updatePairBoothConfig(activeSession.id, {
          ...currentConfig,
          caption: sanitizeCaption(clipped),
        }).catch(() => {});
      }, 1000);
    },
    [activeSession, currentConfig],
  );

  const handleToggleDate = useCallback(
    (checked: boolean) => {
      setShowDate(checked);
      pushConfigIfPaired({ showDate: checked });
    },
    [pushConfigIfPaired],
  );

  const handleInviteByEmail = useCallback(
    async (email: string): Promise<{ ok: boolean; message: string }> => {
      if (!user) return { ok: false, message: 'Sign in with Gmail first.' };
      const normalized = email.trim().toLowerCase();
      if (user.email && normalized === user.email.toLowerCase()) {
        return { ok: false, message: "That's your own Gmail! Enter a friend's Gmail address." };
      }

      try {
        const friend = await findUserByGmail(normalized);
        if (!friend) {
          return {
            ok: false,
            message: 'No account found for that Gmail yet. Ask them to sign in here once first!',
          };
        }

        const alreadyPending = pairSessions.some(
          (s) =>
            (s.status === 'invited' || s.status === 'active') &&
            s.memberUids.includes(friend.uid),
        );
        if (alreadyPending) {
          return { ok: false, message: `You already have an invite or session with ${friend.displayName}.` };
        }

        await createPairInvite(user, friend, currentConfig);
        return { ok: true, message: `Invite sent to ${friend.displayName}!` };
      } catch {
        return { ok: false, message: 'Could not search right now. Please try again.' };
      }
    },
    [user, pairSessions, currentConfig],
  );

  const handleAcceptInvite = useCallback(async (sessionId: string) => {
    try {
      await acceptPairInvite(sessionId);
      setStatus('Paired! Enable your camera, then click Start duo session together.');
    } catch {
      setStatus('Could not accept that invite. It may have been canceled.');
    }
  }, []);

  const handleEndSession = useCallback(async (sessionId: string) => {
    sessionTokenRef.current += 1;
    setBusy(false);
    setCountdownText('');
    try {
      await endPairSession(sessionId);
      setStatus('Left the paired session. Back in solo mode.');
    } catch {
      setStatus('Could not leave the session right now.');
    }
  }, []);

  // Camera enable / disable
  const enableCamera = useCallback(async () => {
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
          facingMode: 'user',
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
      setCameraReady(true);
      setStatus(
        isPaired
          ? 'Camera ready! Start your duo session when both of you are set.'
          : 'Camera ready! Pick a look, layout, and design, then start your session.',
      );
    } catch (err) {
      const errorName = err instanceof Error ? err.name : '';
      if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
        setStatus(
          'Camera permission was blocked. Allow camera access in browser settings, or upload photos.',
        );
      } else if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
        setStatus('No camera was found on this device. Connect a webcam or upload photos instead.');
      } else {
        setStatus('Could not start the camera. Check that no other app is using it and try again.');
      }
    } finally {
      setCameraLoading(false);
    }
  }, [cameraLoading, isPaired, stopCamera]);

  const handleCameraButtonClick = useCallback(() => {
    if (cameraReady) {
      stopCamera();
      setStatus('Camera turned off. Enable it again whenever you are ready.');
      return;
    }
    void enableCamera();
  }, [cameraReady, enableCamera, stopCamera]);

  // Solo countdown helper
  const runSoloCountdown = useCallback(async (token: number): Promise<boolean> => {
    for (let n = 3; n >= 1; n -= 1) {
      if (sessionTokenRef.current !== token) return false;
      setCountdownText(String(n));
      setCountdownTick((t) => t + 1);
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

  // Start session (Solo OR Synced Paired Duo)
  const startSession = useCallback(async () => {
    if (busy) return;

    if (isPaired && activeSession) {
      const nextSeq = activeSession.countdownSeq + 1;
      const nextRoundId = makeSafeId('rnd');
      const targetMs = Date.now() + 2700;
      setStatus('Syncing countdown with your partner…');
      try {
        await triggerPairCountdown(activeSession.id, nextRoundId, nextSeq, targetMs, 0);
      } catch {
        setStatus('Could not start the synced countdown. Please try again.');
      }
      return;
    }

    if (!cameraReady || !videoRef.current || !captureCanvasRef.current) return;

    const token = sessionTokenRef.current + 1;
    sessionTokenRef.current = token;

    setBusy(true);
    setSoloPhotos([]);
    setStatus(`Get ready! Taking ${layoutCount} ${layoutCount === 1 ? 'photo' : 'photos'}.`);

    try {
      const captured: string[] = [];
      for (let i = 0; i < layoutCount; i += 1) {
        if (sessionTokenRef.current !== token) return;
        setStatus(`Photo ${i + 1} of ${layoutCount} — get your pose ready!`);

        const completed = await runSoloCountdown(token);
        if (!completed || !videoRef.current || !captureCanvasRef.current) return;

        setFlashTick((t) => t + 1);
        const dataUrl = captureVideoFrame(
          videoRef.current,
          captureCanvasRef.current,
          filterRef.current,
          mirrorRef.current,
        );
        captured.push(dataUrl);
        setSoloPhotos([...captured]);

        if (i < layoutCount - 1) {
          await wait(650);
        }
      }

      if (sessionTokenRef.current === token) {
        setStatus('Your keepsake is ready! Customize the design or download it.');
      }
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
  }, [activeSession, busy, cameraReady, isPaired, layoutCount, runSoloCountdown]);

  // Build normalized slots for preview & download
  const { displaySlots, filledCount } = useMemo(() => {
    if (!isPaired || !activeSession || !myRole) {
      const slots: StripSlot[] = Array.from({ length: layoutCount }).map((_, idx) => ({
        left: soloPhotos[idx] ?? null,
      }));
      return { displaySlots: slots, filledCount: Math.min(soloPhotos.length, layoutCount) };
    }

    const hostFrames: Record<number, string> = {};
    const guestFrames: Record<number, string> = {};

    for (const f of remoteFrames) {
      if (f.role === 'host') hostFrames[f.shotIndex] = f.imageData;
      if (f.role === 'guest') guestFrames[f.shotIndex] = f.imageData;
    }

    // Prefer local high-res captures for your own side
    Object.entries(localPairPhotos).forEach(([idxStr, src]) => {
      const idx = Number(idxStr);
      if (myRole === 'host') hostFrames[idx] = src;
      else guestFrames[idx] = src;
    });

    const slots: StripSlot[] = [];
    let count = 0;

    for (let i = 0; i < layoutCount; i += 1) {
      if (pairStyle === 'duo') {
        const left = hostFrames[i] ?? null;
        const right = guestFrames[i] ?? null;
        if (left || right) count += 1;
        slots.push({ left, right });
      } else {
        const src = i % 2 === 0 ? hostFrames[i] ?? null : guestFrames[i] ?? null;
        if (src) count += 1;
        slots.push({ left: src });
      }
    }

    return { displaySlots: slots, filledCount: count };
  }, [isPaired, activeSession, myRole, layoutCount, soloPhotos, remoteFrames, localPairPhotos, pairStyle]);

  const handleRetake = useCallback(() => {
    if (busy) return;
    sessionTokenRef.current += 1;
    setCountdownText('');

    if (isPaired && activeSession) {
      const nextRoundId = makeSafeId('rnd');
      setLocalPairPhotos({});
      setRemoteFrames([]);
      void triggerPairCountdown(
        activeSession.id,
        nextRoundId,
        activeSession.countdownSeq,
        0,
        0,
      ).catch(() => {});
      setStatus('Cleared! Start a new duo session whenever both of you are ready.');
      return;
    }

    setSoloPhotos([]);
    setStatus(
      cameraReady
        ? 'Ready when you are. Start a new photo session!'
        : 'Enable your camera or upload photos to create a new keepsake.',
    );
  }, [activeSession, busy, cameraReady, isPaired]);

  const handleDownload = useCallback(async () => {
    if (filledCount === 0 || downloading) return;
    setDownloading(true);
    try {
      const blob = await generateStripBlob({
        slots: displaySlots,
        layoutCount,
        designId,
        caption,
        showDate,
        isPaired,
        pairStyle,
      });
      const slug = isPaired ? 'duo' : `${layoutCount}-shot`;
      triggerBlobDownload(blob, `little-moments-${slug}-${designId}.jpg`);
      setStatus('Photo strip downloaded! Ready for another round whenever you are.');
    } catch {
      setStatus('Could not create the photo strip file. Please try again.');
    } finally {
      setDownloading(false);
    }
  }, [
    caption,
    designId,
    displaySlots,
    downloading,
    filledCount,
    isPaired,
    layoutCount,
    pairStyle,
    showDate,
  ]);

  const handleUploadChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(event.target.files ?? []).slice(0, layoutCount);
      event.target.value = '';
      if (!files.length || busy) return;

      if (isPaired) {
        setStatus('Leave the duo session to upload solo photos from your device.');
        return;
      }

      const remaining = layoutCount - soloPhotos.length;
      const toProcess = soloPhotos.length >= layoutCount ? files : files.slice(0, remaining);

      setBusy(true);
      setStatus('Adding your photos to the keepsake…');
      try {
        const processed = await Promise.all(
          toProcess.map((file) => processUploadedPhoto(file, filterRef.current)),
        );
        const nextPhotos =
          soloPhotos.length >= layoutCount
            ? processed.slice(0, layoutCount)
            : [...soloPhotos, ...processed].slice(0, layoutCount);

        setSoloPhotos(nextPhotos);
        if (nextPhotos.length === layoutCount) {
          setStatus('Your keepsake is ready! Customize the design or download it.');
        } else {
          setStatus(
            `Added ${nextPhotos.length} of ${layoutCount} photos. Upload ${
              layoutCount - nextPhotos.length
            } more to finish.`,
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
  const partnerName =
    activeSession && myRole
      ? myRole === 'host'
        ? activeSession.guestName
        : activeSession.hostName
      : 'Partner';

  return (
    <main className="mx-auto max-w-[1160px] px-[15px] py-[17px] md:px-[34px] md:pt-[25px] md:pb-[20px]">
      <header className="flex items-center justify-between border-b border-line pb-[17px]">
        <a
          href="#"
          className="flex items-center text-[18px] font-bold tracking-[-0.5px] text-ink no-underline"
        >
          <span className="mr-[7px] text-[23px] leading-none text-accent">✳</span>
          <span>little moments</span>
        </a>
        <span className="font-mono text-[8px] tracking-[1.3px] text-muted uppercase md:text-[10px]">
          A tiny booth for big memories
        </span>
      </header>

      <section className="pt-[24px] pb-[18px] md:pt-[30px] md:pb-[22px]">
        <p className="m-0 mb-[8px] font-mono text-[10px] tracking-[1.3px] text-accent">
          YOUR VERY OWN PHOTO BOOTH
        </p>
        <h1 className="m-0 text-[clamp(40px,5.5vw,60px)] leading-[0.98] font-bold tracking-[-3px] text-ink">
          Make a little{' '}
          <em className="font-serif font-semibold text-accent italic">memory.</em>
        </h1>
        <p className="mt-[12px] mb-0 text-[14px] text-muted">
          Strike a pose solo, or pair with a friend&apos;s Gmail from anywhere.
        </p>
      </section>

      <PairPanel
        authReady={authReady}
        user={user}
        authBusy={authBusy}
        authError={authError}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        incomingInvites={incomingInvites}
        outgoingInvites={outgoingInvites}
        activeSession={activeSession}
        pairStyle={pairStyle}
        onChangePairStyle={handleSelectPairStyle}
        onInviteByEmail={handleInviteByEmail}
        onAcceptInvite={(id) => void handleAcceptInvite(id)}
        onEndSession={(id) => void handleEndSession(id)}
        busy={busy}
      />

      <section className="grid grid-cols-1 items-stretch gap-[14px] lg:grid-cols-[1.12fr_0.88fr] lg:gap-[22px]">
        {/* Camera Side */}
        <div className="flex flex-col rounded-[13px] border border-line bg-surface p-[13px] md:p-[17px]">
          <div className="mb-[12px] flex items-center justify-between font-mono text-[10px] tracking-[1.3px] text-muted">
            <span className="flex items-center">
              <i
                className={`mr-[7px] inline-block h-[7px] w-[7px] rounded-full transition-colors ${
                  cameraReady ? 'bg-live' : 'bg-muted/45'
                }`}
              />
              {isPaired ? 'YOUR CAMERA · PAIRED' : 'CAMERA PREVIEW'}
            </span>
            <span>
              {filledCount} / {layoutCount}
            </span>
          </div>

          <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-[7px] bg-booth-dark">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`h-full w-full object-contain ${activeFilter.className} ${
                cameraReady ? 'block' : 'hidden'
              } ${mirror ? '-scale-x-100' : ''}`}
            />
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

            {!cameraReady && (
              <div className="flex flex-col items-center justify-center gap-[7px] px-6 text-center text-[#e8ded2]">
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
                className="animate-shutter-flash pointer-events-none absolute inset-0 bg-white"
              />
            )}

            <div
              aria-live="polite"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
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

            <div className="pointer-events-none absolute top-[12px] left-[12px] h-[17px] w-[17px] border-t border-l border-white/55" />
            <div className="pointer-events-none absolute top-[12px] right-[12px] h-[17px] w-[17px] border-t border-r border-white/55" />
            <div className="pointer-events-none absolute bottom-[12px] left-[12px] h-[17px] w-[17px] border-b border-l border-white/55" />
            <div className="pointer-events-none absolute right-[12px] bottom-[12px] h-[17px] w-[17px] border-r border-b border-white/55" />
          </div>

          {/* Filters */}
          <div className="pt-[13px]">
            <div className="mb-[8px] flex items-center justify-between">
              <span className="font-mono text-[10px] tracking-[1.3px] text-muted">
                LOOK · {activeFilter.label.toUpperCase()}
              </span>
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

            <div className="mb-[13px] flex gap-[6px] overflow-x-auto pb-1">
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
                disabled={(!cameraReady && !isPaired) || busy}
                className="flex flex-1 cursor-pointer items-center justify-between rounded-[5px] border-0 bg-accent px-[11px] py-[12px] font-sans text-[12px] font-semibold text-white transition-all duration-200 hover:not-disabled:-translate-y-px hover:not-disabled:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 md:px-[15px]"
              >
                <span>
                  {busy
                    ? 'Capturing…'
                    : isPaired
                      ? 'Start duo session'
                      : 'Start photo session'}
                </span>
                <span>↗</span>
              </button>
            </div>

            <p className="mt-[10px] mb-0 text-[10px] leading-[1.5] text-muted">{status}</p>
          </div>
        </div>

        {/* Result Side */}
        <aside className="flex min-h-[460px] flex-col rounded-[13px] border border-line bg-surface p-[13px] lg:min-h-0 md:p-[17px]">
          <div className="flex items-center justify-between">
            <div>
              <p className="m-0 mb-[4px] font-mono text-[10px] tracking-[1.3px] text-accent">
                YOUR KEEPSAKE
              </p>
              <h2 className="m-0 font-serif text-[25px] font-semibold text-ink">
                Photo strip
              </h2>
            </div>
            <span className="rounded-[3px] border border-line px-[8px] py-[6px] font-mono text-[9px] tracking-[1.3px] text-muted">
              0{layoutCount} {layoutCount === 1 ? 'FRAME' : 'FRAMES'}
            </span>
          </div>

          {/* Layout & Design Pickers */}
          <div className="mt-[12px] flex flex-col gap-[9px] border-b border-line pb-[11px]">
            <div className="flex flex-wrap items-center gap-[5px]">
              <span className="mr-1 font-mono text-[9px] tracking-[1.2px] text-muted">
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
                    className={`cursor-pointer rounded-[4px] border px-[8px] py-[4px] font-mono text-[10px] font-medium transition-colors disabled:opacity-45 ${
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

            <div className="flex flex-wrap items-center gap-[7px]">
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
                    className={`h-[20px] w-[20px] cursor-pointer rounded-full border transition-transform hover:scale-110 disabled:opacity-45 ${
                      DESIGN_SWATCH_BG[design.id]
                    } ${selected ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''}`}
                  />
                );
              })}
              <span className="ml-auto font-sans text-[11px] text-muted">
                {DESIGN_MAP[designId].label}
              </span>
            </div>
          </div>

          {/* Strip Preview Mat */}
          <div className="my-[12px] flex min-h-[270px] flex-1 items-center justify-center overflow-hidden rounded-[7px] bg-mat p-[16px]">
            <PhotoStripPreview
              slots={displaySlots}
              filledCount={filledCount}
              layoutCount={layoutCount}
              designId={designId}
              caption={caption}
              showDate={showDate}
              isPaired={isPaired}
              pairStyle={pairStyle}
              myLabel="You"
              partnerLabel={partnerName}
            />
          </div>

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

          <div className="flex gap-[9px]">
            <button
              type="button"
              onClick={handleRetake}
              disabled={filledCount === 0 || busy}
              className="cursor-pointer rounded-[5px] border-0 bg-mat px-[14px] py-[12px] font-sans text-[12px] font-semibold whitespace-nowrap text-ink transition-all duration-200 hover:not-disabled:-translate-y-px hover:not-disabled:bg-mat-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              ↺ Retake
            </button>
            <button
              type="button"
              onClick={() => void handleDownload()}
              disabled={filledCount === 0 || busy || downloading}
              className="flex flex-1 cursor-pointer items-center justify-center rounded-[5px] border-0 bg-accent px-[14px] py-[12px] font-sans text-[12px] font-semibold whitespace-nowrap text-white transition-all duration-200 hover:not-disabled:-translate-y-px hover:not-disabled:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              {downloading ? 'Preparing…' : 'Download strip ↓'}
            </button>
          </div>

          <p className="mt-[9px] mb-0 text-center text-[10px] leading-[1.5] text-muted">
            A little imperfect. A lot memorable.
          </p>
        </aside>
      </section>

      <footer className="mt-[22px] flex justify-between border-t border-line pt-[14px] font-mono text-[8px] tracking-[1.3px] text-muted md:text-[9px]">
        <span>MADE FOR YOUR MOMENTS</span>
        <span>✳ &nbsp; SMILE, YOU&apos;RE HERE</span>
      </footer>
    </main>
  );
}
