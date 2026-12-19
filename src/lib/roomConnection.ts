import Peer, { type DataConnection } from 'peerjs';
import type { BoothConfig, MemberRole, PairFrame } from './types';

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
  | { type: 'config'; config: BoothConfig }
  | { type: 'start-round'; roundId: string; delayMs: number; timerSeconds?: number }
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
}

export interface RoomCallbacks {
  onWaiting?: (code: string) => void;
  onConnected?: (partnerName: string, partnerCameraReady: boolean, config?: BoothConfig) => void;
  onPartnerCamera?: (ready: boolean) => void;
  onConfig?: (config: BoothConfig) => void;
  onStartRound?: (roundId: string, delayMs: number, timerSeconds?: number) => void;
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

    const code = generateRoomCode();
    const peer = new Peer(`${PEER_PREFIX}${code}`, PEER_CONFIG);
    this.peer = peer;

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

    const peer = new Peer(PEER_CONFIG);
    this.peer = peer;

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

  private attachConnection(conn: DataConnection, onOpen: () => void): void {
    this.conn = conn;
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
      this.conn = null;
      this.pending.clear();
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
      this.callbacks.onConnected?.(msg.name || 'Friend', Boolean(msg.cameraReady), msg.config);
      return;
    }
    if (msg.type === 'camera') {
      this.callbacks.onPartnerCamera?.(Boolean(msg.ready));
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
      this.pending.set(msg.transferId, {
        roundId: msg.roundId,
        shotIndex: msg.shotIndex,
        role: msg.role,
        totalChunks: msg.totalChunks,
        chunks: new Array<string>(msg.totalChunks).fill(''),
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
        });
      }
      return;
    }
    if (msg.type === 'leave') {
      this.callbacks.onPartnerLeft?.();
    }
  }

  public sendCameraReady(ready: boolean): void {
    this.sendRaw({ type: 'camera', ready });
  }

  public sendConfig(config: BoothConfig): void {
    this.sendRaw({ type: 'config', config });
  }

  public sendStartRound(roundId: string, delayMs = 2400, timerSeconds = 3): void {
    this.sendRaw({ type: 'start-round', roundId, delayMs, timerSeconds });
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

  public sendFrame(roundId: string, shotIndex: number, role: MemberRole, imageData: string): void {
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

  public destroy(): void {
    this.closed = true;
    this.pending.clear();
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
