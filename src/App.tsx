import {
  type ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { PairPanel } from './components/PairPanel';
import { PhotoStripPreview } from './components/PhotoStripPreview';
import {
  BoothRoomClient,
  readRoomCodeFromUrl,
} from './lib/roomConnection';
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
import {
  type BoothConfig,
  type DesignId,
  type LayoutCount,
  makeSafeId,
  type MemberRole,
  type PairStyle,
  type RoomState,
  sanitizeCaption,
  sanitizeDisplayName,
} from './lib/types';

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

const NAME_STORAGE_KEY = 'little-moments-nickname';

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export default function App() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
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

  // Room pairing state (works on any free static host — no login required!)
  const [initialJoinCode] = useState(() => readRoomCodeFromUrl());
  const [roomState, setRoomState] = useState<RoomState>('idle');
  const [roomCode, setRoomCode] = useState('');
  const [roomError, setRoomError] = useState('');
  const [myRole, setMyRole] = useState<MemberRole>('host');
  const [myName, setMyName] = useState(() => {
    try {
      return window.localStorage.getItem(NAME_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [partnerName, setPartnerName] = useState('Friend');
  const [partnerCameraReady, setPartnerCameraReady] = useState(false);

  // Paired frame stores
  const [pairRoundId, setPairRoundId] = useState('');
  const [hostPairPhotos, setHostPairPhotos] = useState<Record<number, string>>({});
  const [guestPairPhotos, setGuestPairPhotos] = useState<Record<number, string>>({});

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
    'Your photos stay private between devices. Create a room code above to pair with a friend.',
  );

  const isPaired = roomState === 'connected';

  // Keep refs synchronized for async capture loops and WebRTC callbacks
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

  const handleChangeMyName = useCallback((value: string) => {
    setMyName(value);
    try {
      window.localStorage.setItem(NAME_STORAGE_KEY, value);
    } catch {
      // ignore storage errors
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

  const applyRemoteConfig = useCallback((cfg: BoothConfig) => {
    setLayoutCount(cfg.layoutCount);
    setDesignId(cfg.designId);
    setPairStyle(cfg.pairStyle);
    setCaption(sanitizeCaption(cfg.caption));
    setShowDate(Boolean(cfg.showDate));
  }, []);

  // Run synchronized paired capture loop
  const executePairedRound = useCallback(
    async (roundId: string, initialDelayMs: number) => {
      const token = sessionTokenRef.current + 1;
      sessionTokenRef.current = token;

      const totalShots = layoutCountRef.current;
      const role = myRoleRef.current;
      const style = pairStyleRef.current;

      setPairRoundId(roundId);
      activeRoundRef.current = roundId;
      setHostPairPhotos({});
      setGuestPairPhotos({});
      setBusy(true);
      setStatus(`Paired shoot starting! ${totalShots} synchronized shots.`);

      try {
        for (let shot = 0; shot < totalShots; shot += 1) {
          if (sessionTokenRef.current !== token) return;

          const myTurn =
            style === 'duo' ||
            (style === 'alternate' &&
              ((role === 'host' && shot % 2 === 0) ||
                (role === 'guest' && shot % 2 === 1)));

          setStatus(
            style === 'duo'
              ? `Shot ${shot + 1} of ${totalShots} — pose together!`
              : myTurn
                ? `Shot ${shot + 1} of ${totalShots} — your turn!`
                : `Shot ${shot + 1} of ${totalShots} — partner's turn…`,
          );

          const totalWait = shot === 0 ? Math.max(1500, initialDelayMs) : 2550;
          const stepMs = Math.max(300, Math.min(850, totalWait / 3));

          for (let n = 3; n >= 1; n -= 1) {
            if (sessionTokenRef.current !== token) return;
            setCountdownText(String(n));
            setCountdownTick((t) => t + 1);
            await wait(stepMs);
          }

          if (sessionTokenRef.current !== token) return;
          setCountdownText('✳');
          setCountdownTick((t) => t + 1);

          if (
            myTurn &&
            cameraReadyRef.current &&
            videoRef.current &&
            captureCanvasRef.current &&
            syncCanvasRef.current
          ) {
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

            if (role === 'host') {
              setHostPairPhotos((prev) => ({ ...prev, [shot]: highRes }));
            } else {
              setGuestPairPhotos((prev) => ({ ...prev, [shot]: highRes }));
            }

            roomClientRef.current?.sendFrame(roundId, shot, role, syncJpeg);
          } else if (myTurn && !cameraReadyRef.current) {
            setStatus('Enable your camera so your side joins the strip!');
          }

          await wait(240);
          if (sessionTokenRef.current !== token) return;
          setCountdownText('');

          if (shot < totalShots - 1) {
            await wait(650);
          }
        }

        if (sessionTokenRef.current === token) {
          setStatus('Duo strip complete! Customize the design or download your keepsake.');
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
        setPartnerName(name);
        setPartnerCameraReady(partnerCam);
        setRoomState('connected');
        setRoomError('');
        if (remoteConfig) {
          applyRemoteConfig(remoteConfig);
        }
        setStatus(`Paired with ${name}! Turn on your cameras and start a duo session.`);
      },
      onPartnerCamera: (ready) => {
        setPartnerCameraReady(ready);
      },
      onConfig: (cfg) => {
        applyRemoteConfig(cfg);
      },
      onStartRound: (roundId, delayMs) => {
        void executePairedRound(roundId, delayMs);
      },
      onRetake: (roundId) => {
        sessionTokenRef.current += 1;
        setBusy(false);
        setCountdownText('');
        setPairRoundId(roundId);
        activeRoundRef.current = roundId;
        setHostPairPhotos({});
        setGuestPairPhotos({});
        setStatus('Cleared! Start a new duo session whenever you are both ready.');
      },
      onFrame: (frame) => {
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
        setCountdownText('');
        setRoomState('idle');
        setRoomCode('');
        setPartnerCameraReady(false);
        setHostPairPhotos({});
        setGuestPairPhotos({});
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
  }, [applyRemoteConfig, executePairedRound]);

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
    setCountdownText('');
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
      sanitizeDisplayName(myName),
      cameraReadyRef.current,
      currentConfig,
    );
  }, [currentConfig, myName]);

  const handleJoinRoom = useCallback(
    (code: string) => {
      setRoomError('');
      setMyRole('guest');
      myRoleRef.current = 'guest';
      setRoomCode(code);
      setRoomState('joining');
      roomClientRef.current?.joinRoom(
        code,
        sanitizeDisplayName(myName),
        cameraReadyRef.current,
      );
    },
    [myName],
  );

  const handleLeaveRoom = useCallback(() => {
    sessionTokenRef.current += 1;
    setBusy(false);
    setCountdownText('');
    roomClientRef.current?.leave();
    setRoomState('idle');
    setRoomCode('');
    setRoomError('');
    setPartnerCameraReady(false);
    setHostPairPhotos({});
    setGuestPairPhotos({});
    setStatus('Left the room. You can still take solo photos or start a new room.');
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
      if (!isPaired && soloPhotos.length > count) {
        setSoloPhotos((prev) => prev.slice(0, count));
      }
      broadcastConfig({ layoutCount: count });
    },
    [broadcastConfig, isPaired, soloPhotos.length],
  );

  const handleSelectDesign = useCallback(
    (nextDesign: DesignId) => {
      setDesignId(nextDesign);
      broadcastConfig({ designId: nextDesign });
    },
    [broadcastConfig],
  );

  const handleSelectPairStyle = useCallback(
    (nextStyle: PairStyle) => {
      setPairStyle(nextStyle);
      broadcastConfig({ pairStyle: nextStyle });
    },
    [broadcastConfig],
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
      roomClientRef.current?.sendCameraReady(true);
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

    if (isPaired) {
      const roundId = makeSafeId('rnd');
      roomClientRef.current?.sendStartRound(roundId, 2400);
      void executePairedRound(roundId, 2400);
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
  }, [busy, cameraReady, executePairedRound, isPaired, layoutCount, runSoloCountdown]);

  // Build normalized slots for preview & download
  const { displaySlots, filledCount } = useMemo(() => {
    if (!isPaired) {
      const slots: StripSlot[] = Array.from({ length: layoutCount }).map((_, idx) => ({
        left: soloPhotos[idx] ?? null,
      }));
      return { displaySlots: slots, filledCount: Math.min(soloPhotos.length, layoutCount) };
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
        const src = i % 2 === 0 ? hostPairPhotos[i] ?? null : guestPairPhotos[i] ?? null;
        if (src) count += 1;
        slots.push({ left: src });
      }
    }

    return { displaySlots: slots, filledCount: count };
  }, [isPaired, layoutCount, soloPhotos, hostPairPhotos, guestPairPhotos, pairStyle]);

  const handleRetake = useCallback(() => {
    if (busy) return;
    sessionTokenRef.current += 1;
    setCountdownText('');

    if (isPaired) {
      const nextRoundId = makeSafeId('rnd');
      setPairRoundId(nextRoundId);
      activeRoundRef.current = nextRoundId;
      setHostPairPhotos({});
      setGuestPairPhotos({});
      roomClientRef.current?.sendRetake(nextRoundId);
      setStatus('Cleared! Start a new duo session whenever you are both ready.');
      return;
    }

    setSoloPhotos([]);
    setStatus(
      cameraReady
        ? 'Ready when you are. Start a new photo session!'
        : 'Enable your camera or upload photos to create a new keepsake.',
    );
  }, [busy, cameraReady, isPaired]);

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
        setStatus('Leave the duo room to upload solo photos from your device.');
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
          Strike a pose solo, or share a room code to snap together from anywhere.
        </p>
      </section>

      <PairPanel
        roomState={roomState}
        roomCode={roomCode}
        initialJoinCode={initialJoinCode}
        myName={myName}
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
