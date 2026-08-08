export interface DriveConnectionStatus {
  connected: boolean;
  connectedEmail?: string;
  connectedAt?: string;
}

export interface DrivePushResponse {
  folderId: string;
  folderLink: string;
  uploaded: number;
  failed: number;
  errors: string[];
}
