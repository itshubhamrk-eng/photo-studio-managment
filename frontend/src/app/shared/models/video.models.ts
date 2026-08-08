export interface VideoClip {
  id: number;
  orderId: number;
  fileName: string;
  fileUrl: string;
  durationSeconds?: number;
  fileSize?: number;
  createdAt?: string;
}

export interface MusicTrack {
  id: number;
  trackName: string;
  fileUrl: string;
  durationSeconds?: number;
  active: boolean;
  sortOrder: number;
  createdAt?: string;
}

export type ReelStatus = 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface HighlightReel {
  id: number;
  orderId: number;
  status: ReelStatus;
  targetDurationSeconds: number;
  musicTrackId?: number;
  musicTrackName?: string;
  outputUrl?: string;
  actualDurationSeconds?: number;
  errorMessage?: string;
  createdAt?: string;
  completedAt?: string;
}
