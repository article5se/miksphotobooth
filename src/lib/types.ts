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
  | 'mist'
  | 'checkered'
  | 'midnight'
  | 'matcha'
  | 'strawberry'
  | 'newsprint'
  | 'instant';

export type StickerId = 'none' | 'sparkles' | 'hearts' | 'stars' | 'film' | 'ribbon';
export type TimerSeconds = 3 | 5 | 10;
export type PairStyle = 'duo' | 'alternate';
export type MemberRole = 'host' | 'guest';
export type CropMode = 'contain' | 'crop';
export type Orientation = 'landscape' | 'portrait';
export type CornerStyle = 'sharp' | 'rounded';
export type LightMode = 'off' | 'warm' | 'cool' | 'pink';

export const ADMIN_EMAIL = 'mikodelimamempin@gmail.com';
export const ADMIN_DISPLAY_NAME = 'Admin:Miks';
export const ADMIN_COLOR = '#dc2626';

export interface BoothConfig {
  layoutCount: LayoutCount;
  designId: DesignId;
  pairStyle: PairStyle;
  stickerId: StickerId;
  cropMode: CropMode;
  orientation?: Orientation;
  cornerStyle: CornerStyle;
  caption: string;
  showDate: boolean;
}

export type FramePurpose = 'placed' | 'pending-duo' | 'pending-turn';

export interface PairFrame {
  roundId: string;
  shotIndex: number;
  role: MemberRole;
  imageData: string;
  purpose?: FramePurpose;
}

export interface PartnerLook {
  filter: string;
  mirror: boolean;
  brightnessBoost: number;
}

export interface PhotoPosition {
  zoom: number;
  offsetX: number;
  offsetY: number;
}

export const DEFAULT_PHOTO_POSITION: PhotoPosition = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
};

export function clampPhotoPosition(pos: Partial<PhotoPosition>): PhotoPosition {
  const zoom = Math.max(1, Math.min(2.6, Number(pos.zoom) || 1));
  const offsetX = Math.max(-60, Math.min(60, Number(pos.offsetX) || 0));
  const offsetY = Math.max(-60, Math.min(60, Number(pos.offsetY) || 0));
  return {
    zoom: Number(zoom.toFixed(2)),
    offsetX: Number(offsetX.toFixed(1)),
    offsetY: Number(offsetY.toFixed(1)),
  };
}

export type RoomState = 'idle' | 'creating' | 'waiting' | 'joining' | 'connected';

export interface ChatMessage {
  id: string;
  sender: string;
  role: MemberRole;
  text: string;
  timestamp: number;
  mine: boolean;
}

export interface UserAccount {
  id: string;
  username: string;
  displayName: string;
  avatarColor: string;
  createdAt: number;
}

export interface SavedStrip {
  id: string;
  createdAt: number;
  caption: string;
  layoutCount: LayoutCount;
  designId: DesignId;
  stickerId: StickerId;
  isPaired: boolean;
  thumbnail: string;
}

export function makeSafeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${randomPart}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function sanitizeCaption(caption: string): string {
  return caption.slice(0, 40);
}

export function sanitizeDisplayName(name: string): string {
  return name.trim().slice(0, 32) || 'Friend';
}

export function normalizeIdentityText(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f\u200B-\u200F\uFEFF]/g, '')
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/[1l|!]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/[4@]/g, 'a')
    .replace(/5/g, 's')
    .replace(/[^a-z]/g, '');
}

export function isReservedAdminName(raw: string): boolean {
  const cleaned = normalizeIdentityText(raw);
  if (!cleaned) return false;
  if (cleaned === 'admin' || cleaned === 'miks' || cleaned === 'owner' || cleaned === 'moderator') {
    return true;
  }
  if (cleaned.includes('admin') || cleaned.includes('admln')) {
    return true;
  }
  if (cleaned.includes('mik') && (cleaned.includes('owner') || cleaned.includes('mod') || cleaned.includes('staff'))) {
    return true;
  }
  return false;
}

export type BroadcastSeverity = 'info' | 'important' | 'event';

export interface HallAnnouncement {
  id: string;
  title: string;
  message: string;
  severity: BroadcastSeverity;
  active: boolean;
  authorUid: string;
  authorName: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface HallSettings {
  chatOpen: boolean;
  updatedByUid: string;
  updatedAtMs: number;
}

export interface HallChatMessage {
  id: string;
  authorUid: string;
  senderName: string;
  senderColor: string;
  isAdmin: boolean;
  text: string;
  imageData: string;
  visibility: 'public';
  createdAtMs: number;
}

