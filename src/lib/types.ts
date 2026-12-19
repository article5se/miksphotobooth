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
export type MemberRole = 'host' | 'guest';

export interface BoothConfig {
  layoutCount: LayoutCount;
  designId: DesignId;
  pairStyle: PairStyle;
  caption: string;
  showDate: boolean;
}

export interface PairFrame {
  roundId: string;
  shotIndex: number;
  role: MemberRole;
  imageData: string;
}

export type RoomState = 'idle' | 'creating' | 'waiting' | 'joining' | 'connected';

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
