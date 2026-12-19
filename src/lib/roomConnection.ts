import Peer, { type DataConnection, type MediaConnection } from 'peerjs';
import {
  type BoothConfig,
  clampPhotoPosition,
  type FramePurpose,
  type MemberRole,
  type PairFrame,
  type PartnerLook,
  type PhotoPosition,
} from './types';

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PEER_PREFIX = 'little-moments-booth-';
const CHUNK_SIZE = 32000;

export function generateRoomCode(): string {
  let code = '';
  const values = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(values);
    for (let i = 0; i < 6; i += 1) {
      code += ROOM_ALPHABET[values[i] % ROOM_ALPHABET.length];
    }
  } else {
    for (let i = 0; i < 6; i += 1) {
      code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
    }
  }
  return code;
}

export function normalizeRoomCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function buildInviteUrl(code: string): string {
  if (typeof window === 'undefined') return `?room=${code}`;
  const url = new URL(window.location.href);
  url.searchParams.set('room', code);
  return url.toString();
}

export function readRoomCodeFromUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const param = new URLSearchParams(window.location.search).get('room') ?? '';
    return normalizeRoomCode(param);
  } catch {
    return '';
  }
}

export type RoomWireMessage =
  | {
      type: 'hello';
      name: string;
      role: MemberRole;
      cameraReady: boolean;
      config?: BoothConfig;
    }
  | { type: 'camera'; ready: boolean }
  | { type: 'look'; look: PartnerLook }
  | { type: 'config'; config: BoothConfig }
  | { type: 'start-round'; roundId: string; delayMs: number; timerSeconds?: number }
  | { type: 'duo-capture'; captureId: string; timerSeconds: number }
  | { type: 'duo-place'; captureId: string; slotIndex: number }
  | { type: 'duo-retake'; captureId: string }
  | {
      type: 'turn-start';
      roundId: string;
      shotIndex: number;
      role: MemberRole;
      timerSeconds: number;
    }
  | {
      type: 'turn-place';
      captureId: string;
      role: MemberRole;
      slotIndex: number;
      nextRole: MemberRole;
    }
  | { type: 'turn-retake'; captureId: string }
  | { type: 'swap-slots'; fromIndex: number; toIndex: number }
  | { type: 'slot-position'; key: string; position: PhotoPosition }
  | { type: 'clear-slot'; slotIndex: number }
  | { type: 'retake'; roundId: string }
  | {
      type: 'chat';
      id: string;
      sender: string;
      role: MemberRole;
      text: string;
      timestamp: number;
    }
  | { type: 'typing'; isTyping: boolean }
  | {
      type: 'frame-start';
      transferId: string;
      roundId: string;
      shotIndex: number;
      role: MemberRole;
      totalChunks: number;
      purpose?: FramePurpose;
    }
  | { type: 'frame-chunk'; transferId: string; index: number; data: string }
  | { type: 'frame-end'; transferId: string }
  | { type: 'leave' };

interface PendingTransfer {
  roundId: string;
  shotIndex: number;
  role: MemberRole;
  totalChunks: number;
  chunks: string[];
  purpose: FramePurpose;
}

export interface RoomCallbacks {
  onWaiting?: (code: string) => void;
  onConnected?: (partnerName: string, partnerCameraReady: boolean, config?: BoothConfig) => void;
  onPartnerCamera?: (ready: boolean) => void;
  onPartnerLook?: (look: PartnerLook) => void;
  onRemoteStream?: (stream: MediaStream | null) => void;
  onConfig?: (config: BoothConfig) => void;
  onStartRound?: (roundId: string, delayMs: number, timerSeconds?: number) => void;
  onDuoCapture?: (captureId: string, timerSeconds: number) => void;
  onDuoPlace?: (captureId: string, slotIndex: number) => void;
  onDuoRetake?: (captureId: string) => void;
  onTurnStart?: (roundId: string, shotIndex: number, role: MemberRole, timerSeconds: number) => void;
  onTurnPlace?: (captureId: string, role: MemberRole, slotIndex: number, nextRole: MemberRole) => void;
  onTurnRetake?: (captureId: string) => void;
  onSwapSlots?: (fromIndex: number, toIndex: number) => void;
  onSlotPosition?: (key: string, position: PhotoPosition) => void;
  onClearSlot?: (slotIndex: number) => void;
  onRetake?: (roundId: string) => void;
  onChat?: (msg: { id: string; sender: string; role: MemberRole; text: string; timestamp: number }) => void;
  onTyping?: (isTyping: boolean) => void;
  onFrame?: (frame: PairFrame) => void;
  onPartnerLeft?: () => void;
  onError?: (message: string) => void;
}

const PEER_CONFIG = {
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  },
};

export class BoothRoomClient {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private mediaCall: MediaConnection | null = null;
  private localStream: MediaStream | null = null;
  private partnerPeerId: string | null = null;
  private role: MemberRole = 'host';
  private guestCallTimer: number | null = null;
  private hasSentStreamInActiveCall = false;
  private pending = new Map<string, PendingTransfer>();
  private closed = false;
  private callbacks: RoomCallbacks;

  constructor(callbacks: RoomCallbacks) {
    this.callbacks = callbacks;
  }

  public setCallbacks(callbacks: RoomCallbacks): void {
    this.callbacks = callbacks;
  }

  public hostRoom(
    myName: string,
    myCameraReady: boolean,
    myConfig: BoothConfig,
    retries = 2,
  ): void {
    this.destroy();
    this.closed = false;

    this.role = 'host';
    const code = generateRoomCode();
    const peer = new Peer(`${PEER_PREFIX}${code}`, PEER_CONFIG);
    this.peer = peer;
    this.attachMediaHandler(peer);

    peer.on('open', () => {
      if (this.closed) return;
      this.callbacks.onWaiting?.(code);
    });

    peer.on('connection', (incoming) => {
      if (this.closed) {
        incoming.close();
        return;
      }
      // Allow a single active partner at a time
      if (this.conn && this.conn.open) {
        incoming.close();
        return;
      }
      this.attachConnection(incoming, () => {
        this.sendRaw({
          type: 'hello',
          name: myName,
          role: 'host',
          cameraReady: myCameraReady,
          config: myConfig,
        });
      });
    });

    peer.on('error', (err) => {
      if (this.closed) return;
      if (err.type === 'unavailable-id' && retries > 0) {
        this.hostRoom(myName, myCameraReady, myConfig, retries - 1);
        return;
      }
      this.callbacks.onError?.(this.formatPeerError(err.type));
    });
  }

  public joinRoom(codeRaw: string, myName: string, myCameraReady: boolean): void {
    this.destroy();
    this.closed = false;

    const code = normalizeRoomCode(codeRaw);
    if (code.length !== 6) {
      this.callbacks.onError?.('Please enter a valid 6-character room code.');
      return;
    }

    this.role = 'guest';
    const peer = new Peer(PEER_CONFIG);
    this.peer = peer;
    this.attachMediaHandler(peer);

    peer.on('open', () => {
      if (this.closed) return;
      const conn = peer.connect(`${PEER_PREFIX}${code}`, { reliable: true });
      this.attachConnection(conn, () => {
        this.sendRaw({
          type: 'hello',
          name: myName,
          role: 'guest',
          cameraReady: myCameraReady,
        });
      });
    });

    peer.on('error', (err) => {
      if (this.closed) return;
      this.callbacks.onError?.(this.formatPeerError(err.type));
    });
  }

  private attachMediaHandler(peer: Peer): void {
    peer.on('call', (incomingCall) => {
      if (this.closed) {
        incomingCall.close();
        return;
      }
      // Answer with local stream if camera is active; otherwise receive-only
      const answeringWithStream = Boolean(this.localStream);
      try {
        if (this.localStream) {
          incomingCall.answer(this.localStream);
        } else {
          incomingCall.answer();
        }
      } catch {
        return;
      }
      this.clearGuestCallTimer();
      this.bindMediaCall(incomingCall, answeringWithStream);
    });
  }

  private bindMediaCall(call: MediaConnection, sentLocalStream: boolean): void {
    const previous = this.mediaCall;
    this.mediaCall = call;
    this.hasSentStreamInActiveCall = sentLocalStream;

    if (previous && previous !== call) {
      try {
        previous.close();
      } catch {
        // ignore close errors
      }
    }

    call.on('stream', (remoteStream) => {
      if (this.closed || this.mediaCall !== call) return;
      this.callbacks.onRemoteStream?.(remoteStream);
    });

    call.on('close', () => {
      if (this.closed || this.mediaCall !== call) return;
      this.mediaCall = null;
      this.hasSentStreamInActiveCall = false;
      this.callbacks.onRemoteStream?.(null);
    });

    call.on('error', () => {
      if (this.closed || this.mediaCall !== call) return;
      this.mediaCall = null;
      this.hasSentStreamInActiveCall = false;
      this.callbacks.onRemoteStream?.(null);
    });
  }

  private callPartnerWithLocalStream(): void {
    if (
      this.closed ||
      !this.peer ||
      !this.partnerPeerId ||
      !this.localStream ||
      !this.conn?.open
    ) {
      return;
    }
    try {
      const call = this.peer.call(this.partnerPeerId, this.localStream);
      if (call) {
        this.bindMediaCall(call, true);
      }
    } catch {
      // ignore transient media errors; DataChannel pairing continues working
    }
  }

  private clearGuestCallTimer(): void {
    if (this.guestCallTimer !== null) {
      window.clearTimeout(this.guestCallTimer);
      this.guestCallTimer = null;
    }
  }

  private attachConnection(conn: DataConnection, onOpen: () => void): void {
    this.conn = conn;
    this.partnerPeerId = conn.peer;
    this.pending.clear();

    conn.on('open', () => {
      if (this.closed) return;
      onOpen();
    });

    conn.on('data', (payload) => {
      if (this.closed) return;
      this.handleIncoming(payload as RoomWireMessage);
    });

    conn.on('close', () => {
      if (this.closed) return;
      this.clearGuestCallTimer();
      this.conn = null;
      this.partnerPeerId = null;
      this.pending.clear();
      this.closeMediaCall();
      this.callbacks.onPartnerLeft?.();
    });

    conn.on('error', () => {
      if (this.closed) return;
      this.callbacks.onError?.('Connection to your partner had an issue. Try reconnecting.');
    });
  }

  private handleIncoming(msg: RoomWireMessage): void {
    if (!msg || typeof msg !== 'object' || !('type' in msg)) return;

    if (msg.type === 'hello') {
      const partnerCamReady = Boolean(msg.cameraReady);
      this.callbacks.onConnected?.(msg.name || 'Friend', partnerCamReady, msg.config);
      // Glare-free live video call initiation:
      // Host initiates right away if local camera is on; guest waits briefly if host already has camera on.
      if (this.localStream) {
        if (this.role === 'host' || !partnerCamReady) {
          this.callPartnerWithLocalStream();
        } else {
          this.clearGuestCallTimer();
          this.guestCallTimer = window.setTimeout(() => {
            this.guestCallTimer = null;
            if (!this.closed && this.localStream && !this.hasSentStreamInActiveCall) {
              this.callPartnerWithLocalStream();
            }
          }, 850);
        }
      }
      return;
    }
    if (msg.type === 'camera') {
      const ready = Boolean(msg.ready);
      this.callbacks.onPartnerCamera?.(ready);
      if (!ready) {
        this.callbacks.onRemoteStream?.(null);
      }
      return;
    }
    if (msg.type === 'look') {
      if (msg.look && typeof msg.look === 'object') {
        this.callbacks.onPartnerLook?.({
          filter: String(msg.look.filter || 'normal'),
          mirror: Boolean(msg.look.mirror),
          brightnessBoost: Math.max(-20, Math.min(45, Number(msg.look.brightnessBoost) || 0)),
        });
      }
      return;
    }
    if (msg.type === 'config') {
      this.callbacks.onConfig?.(msg.config);
      return;
    }
    if (msg.type === 'start-round') {
      this.callbacks.onStartRound?.(
        msg.roundId,
        Math.max(1200, Math.min(11000, msg.delayMs)),
        msg.timerSeconds,
      );
      return;
    }
    if (msg.type === 'duo-capture') {
      const timerSeconds = Math.max(3, Math.min(10, Number(msg.timerSeconds) || 3));
      this.callbacks.onDuoCapture?.(String(msg.captureId || ''), timerSeconds);
      return;
    }
    if (msg.type === 'duo-place') {
      const slotIndex = Math.max(0, Math.min(15, Number(msg.slotIndex) || 0));
      this.callbacks.onDuoPlace?.(String(msg.captureId || ''), slotIndex);
      return;
    }
    if (msg.type === 'duo-retake') {
      this.callbacks.onDuoRetake?.(String(msg.captureId || ''));
      return;
    }
    if (msg.type === 'turn-start') {
      const shotIndex = Math.max(0, Math.min(15, Number(msg.shotIndex) || 0));
      const role: MemberRole = msg.role === 'guest' ? 'guest' : 'host';
      const timerSeconds = Math.max(3, Math.min(10, Number(msg.timerSeconds) || 3));
      this.callbacks.onTurnStart?.(msg.roundId, shotIndex, role, timerSeconds);
      return;
    }
    if (msg.type === 'turn-place') {
      const role: MemberRole = msg.role === 'guest' ? 'guest' : 'host';
      const nextRole: MemberRole = msg.nextRole === 'guest' ? 'guest' : 'host';
      const slotIndex = Math.max(0, Math.min(15, Number(msg.slotIndex) || 0));
      this.callbacks.onTurnPlace?.(String(msg.captureId || ''), role, slotIndex, nextRole);
      return;
    }
    if (msg.type === 'turn-retake') {
      this.callbacks.onTurnRetake?.(String(msg.captureId || ''));
      return;
    }
    if (msg.type === 'swap-slots') {
      const fromIndex = Math.max(0, Math.min(15, Number(msg.fromIndex) || 0));
      const toIndex = Math.max(0, Math.min(15, Number(msg.toIndex) || 0));
      if (fromIndex !== toIndex) {
        this.callbacks.onSwapSlots?.(fromIndex, toIndex);
      }
      return;
    }
    if (msg.type === 'slot-position') {
      const key = String(msg.key || '').slice(0, 12);
      if (key && msg.position) {
        this.callbacks.onSlotPosition?.(key, clampPhotoPosition(msg.position));
      }
      return;
    }
    if (msg.type === 'clear-slot') {
      const slotIndex = Math.max(0, Math.min(15, Number(msg.slotIndex) || 0));
      this.callbacks.onClearSlot?.(slotIndex);
      return;
    }
    if (msg.type === 'retake') {
      this.callbacks.onRetake?.(msg.roundId);
      return;
    }
    if (msg.type === 'chat') {
      const text = String(msg.text ?? '').trim().slice(0, 400);
      if (!text) return;
      this.callbacks.onChat?.({
        id: String(msg.id || `${Date.now()}`),
        sender: String(msg.sender || 'Friend').slice(0, 32),
        role: msg.role === 'host' ? 'host' : 'guest',
        text,
        timestamp: Number(msg.timestamp || Date.now()),
      });
      return;
    }
    if (msg.type === 'typing') {
      this.callbacks.onTyping?.(Boolean(msg.isTyping));
      return;
    }
    if (msg.type === 'frame-start') {
      if (msg.totalChunks > 80) return; // safety cap
      const purpose: FramePurpose =
        msg.purpose === 'pending-duo' || msg.purpose === 'pending-turn' ? msg.purpose : 'placed';
      this.pending.set(msg.transferId, {
        roundId: msg.roundId,
        shotIndex: msg.shotIndex,
        role: msg.role,
        totalChunks: msg.totalChunks,
        chunks: new Array<string>(msg.totalChunks).fill(''),
        purpose,
      });
      return;
    }
    if (msg.type === 'frame-chunk') {
      const transfer = this.pending.get(msg.transferId);
      if (!transfer || msg.index < 0 || msg.index >= transfer.totalChunks) return;
      transfer.chunks[msg.index] = msg.data;
      return;
    }
    if (msg.type === 'frame-end') {
      const transfer = this.pending.get(msg.transferId);
      this.pending.delete(msg.transferId);
      if (!transfer) return;
      const imageData = transfer.chunks.join('');
      if (imageData.startsWith('data:image/jpeg;base64,')) {
        this.callbacks.onFrame?.({
          roundId: transfer.roundId,
          shotIndex: transfer.shotIndex,
          role: transfer.role,
          imageData,
          purpose: transfer.purpose,
        });
      }
      return;
    }
    if (msg.type === 'leave') {
      this.callbacks.onPartnerLeft?.();
    }
  }

  public setLocalStream(stream: MediaStream | null): void {
    this.localStream = stream;
    if (!stream) {
      this.hasSentStreamInActiveCall = false;
      return;
    }
    // Whenever camera turns on or switches (front/back), start a fresh call carrying the new track
    if (this.conn?.open && this.partnerPeerId) {
      this.callPartnerWithLocalStream();
    }
  }

  public sendCameraReady(ready: boolean): void {
    this.sendRaw({ type: 'camera', ready });
  }

  public sendLook(look: PartnerLook): void {
    this.sendRaw({ type: 'look', look });
  }

  public sendConfig(config: BoothConfig): void {
    this.sendRaw({ type: 'config', config });
  }

  public sendStartRound(roundId: string, delayMs = 2400, timerSeconds = 3): void {
    this.sendRaw({ type: 'start-round', roundId, delayMs, timerSeconds });
  }

  public sendDuoCapture(captureId: string, timerSeconds: number): void {
    this.sendRaw({ type: 'duo-capture', captureId, timerSeconds });
  }

  public sendDuoPlace(captureId: string, slotIndex: number): void {
    this.sendRaw({ type: 'duo-place', captureId, slotIndex });
  }

  public sendDuoRetake(captureId: string): void {
    this.sendRaw({ type: 'duo-retake', captureId });
  }

  public sendTurnStart(
    roundId: string,
    shotIndex: number,
    role: MemberRole,
    timerSeconds: number,
  ): void {
    this.sendRaw({ type: 'turn-start', roundId, shotIndex, role, timerSeconds });
  }

  public sendTurnPlace(
    captureId: string,
    role: MemberRole,
    slotIndex: number,
    nextRole: MemberRole,
  ): void {
    this.sendRaw({ type: 'turn-place', captureId, role, slotIndex, nextRole });
  }

  public sendTurnRetake(captureId: string): void {
    this.sendRaw({ type: 'turn-retake', captureId });
  }

  public sendSwapSlots(fromIndex: number, toIndex: number): void {
    this.sendRaw({ type: 'swap-slots', fromIndex, toIndex });
  }

  public sendSlotPosition(key: string, position: PhotoPosition): void {
    this.sendRaw({ type: 'slot-position', key, position: clampPhotoPosition(position) });
  }

  public sendClearSlot(slotIndex: number): void {
    this.sendRaw({ type: 'clear-slot', slotIndex });
  }

  public sendRetake(roundId: string): void {
    this.sendRaw({ type: 'retake', roundId });
  }

  public sendChat(msg: {
    id: string;
    sender: string;
    role: MemberRole;
    text: string;
    timestamp: number;
  }): void {
    this.sendRaw({ type: 'chat', ...msg });
  }

  public sendTyping(isTyping: boolean): void {
    this.sendRaw({ type: 'typing', isTyping });
  }

  public sendFrame(
    roundId: string,
    shotIndex: number,
    role: MemberRole,
    imageData: string,
    purpose: FramePurpose = 'placed',
  ): void {
    if (!this.conn || !this.conn.open) return;
    const transferId = `${roundId}_${shotIndex}_${role}_${Math.random().toString(36).slice(2, 7)}`;
    const totalChunks = Math.ceil(imageData.length / CHUNK_SIZE);

    this.sendRaw({
      type: 'frame-start',
      transferId,
      roundId,
      shotIndex,
      role,
      totalChunks,
      purpose,
    });

    for (let i = 0; i < totalChunks; i += 1) {
      this.sendRaw({
        type: 'frame-chunk',
        transferId,
        index: i,
        data: imageData.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE),
      });
    }

    this.sendRaw({ type: 'frame-end', transferId });
  }

  public leave(): void {
    if (this.conn && this.conn.open) {
      this.sendRaw({ type: 'leave' });
    }
    this.destroy();
  }

  private closeMediaCall(): void {
    const call = this.mediaCall;
    this.mediaCall = null;
    this.hasSentStreamInActiveCall = false;
    try {
      call?.close();
    } catch {
      // ignore close errors
    }
    this.callbacks.onRemoteStream?.(null);
  }

  public destroy(): void {
    this.closed = true;
    this.clearGuestCallTimer();
    this.pending.clear();
    this.partnerPeerId = null;
    this.localStream = null;
    const call = this.mediaCall;
    this.mediaCall = null;
    this.hasSentStreamInActiveCall = false;
    try {
      call?.close();
    } catch {
      // ignore close errors
    }
    try {
      this.conn?.close();
    } catch {
      // ignore close errors
    }
    this.conn = null;
    try {
      this.peer?.destroy();
    } catch {
      // ignore destroy errors
    }
    this.peer = null;
  }

  private sendRaw(msg: RoomWireMessage): void {
    if (this.conn && this.conn.open) {
      try {
        this.conn.send(msg);
      } catch {
        // ignore transient send errors
      }
    }
  }

  private formatPeerError(type: string): string {
    if (type === 'peer-unavailable') {
      return 'Room not found. Make sure your friend created the room and kept the tab open.';
    }
    if (type === 'network' || type === 'server-error' || type === 'socket-error') {
      return 'Could not reach the pairing service. Check your internet connection and try again.';
    }
    if (type === 'browser-incompatible') {
      return 'This browser does not support live peer-to-peer pairing. Try Chrome, Safari, Edge, or Firefox.';
    }
    return 'Pairing connection failed. Please try creating or joining the room again.';
  }
}
