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
export type CornerStyle = 'sharp' | 'rounded';
export type LightMode = 'off' | 'warm' | 'cool' | 'pink';

export interface BoothConfig {
  layoutCount: LayoutCount;
  designId: DesignId;
  pairStyle: PairStyle;
  stickerId: StickerId;
  cropMode: CropMode;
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
  const zoom = Math.max(1, Math.min(2.2, Number(pos.zoom) || 1));
  const offsetX = Math.max(-50, Math.min(50, Number(pos.offsetX) || 0));
  const offsetY = Math.max(-50, Math.min(50, Number(pos.offsetY) || 0));
  return {
    zoom: Number(zoom.toFixed(2)),
    offsetX: Math.round(offsetX),
    offsetY: Math.round(offsetY),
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
