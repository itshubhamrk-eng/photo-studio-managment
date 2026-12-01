export type SelectionStatus = 'OPEN' | 'SUBMITTED';

/** Studio-side view of an order's client-selection session. */
export interface SelectionSession {
  id: number;
  orderId: number;
  orderNumber: string;
  clientName: string;
  clientMobile?: string;
  accessKey: string;
  pin: string;
  maxSelection?: number | null;
  active: boolean;
  status: SelectionStatus;
  submittedAt?: string | null;
  createdAt?: string;
  previewCount: number;
  selectedCount: number;
}

export interface SelectionSettings {
  maxSelection?: number | null;
  active?: boolean;
}

export interface SelectedPhoto {
  id: number;
  fileName: string;
  folder?: string | null;
  previewUrl: string;
  selectionOrder?: number;
  clientComment?: string | null;
}

// - Client (public) side -

export interface SelectionPublicInfo {
  studioName: string;
  eventLabel: string;
  active: boolean;
}

export interface ClientPhoto {
  id: number;
  fileName: string;
  folder?: string | null;
  previewUrl: string;
  selected: boolean;
  comment?: string | null;
}

export interface ClientGallery {
  studioName: string;
  clientName: string;
  eventLabel: string;
  maxSelection?: number | null;
  status: SelectionStatus;
  submittedAt?: string | null;
  selectedCount: number;
  folders: string[];
  photos: ClientPhoto[];
}

export interface ToggleResult {
  photoId: number;
  selected: boolean;
  selectedCount: number;
}
