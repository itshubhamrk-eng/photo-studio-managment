export type TicketCategory =
  | 'TECHNICAL_ISSUE' | 'BUG_REPORT' | 'FEATURE_REQUEST'
  | 'SUBSCRIPTION_ISSUE' | 'PAYMENT_ISSUE' | 'LOGIN_PROBLEM'
  | 'DATA_ISSUE' | 'PHOTO_UPLOAD_ISSUE' | 'PERFORMANCE_ISSUE' | 'GENERAL_INQUIRY';

export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type TicketStatus =
  | 'NEW' | 'OPEN' | 'IN_PROGRESS' | 'WAITING_FOR_CUSTOMER'
  | 'RESOLVED' | 'CLOSED' | 'REOPENED';

export interface TicketSummary {
  id: number;
  ticketNumber: string;
  studioId: number;
  studioName: string;
  createdByName: string;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  assignedToName: string | null;
  replyCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TicketAttachment {
  id: number;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  contentType: string;
  image: boolean;
  video: boolean;
  uploadedAt: string;
}

export interface TicketReply {
  id: number;
  repliedById: number;
  repliedByName: string;
  repliedByUsername: string;
  systemAdmin: boolean;
  message: string;
  internal: boolean;
  createdAt: string;
  attachments?: TicketAttachment[];
}

export interface TicketDetail extends TicketSummary {
  createdById: number;
  createdByUsername: string;
  description: string;
  assignedToId: number | null;
  firstResponseAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  replies: TicketReply[];
  replyCount: number;
}

export interface TicketStats {
  total: number;
  newCount: number;
  openCount: number;
  inProgressCount: number;
  waitingCount: number;
  resolvedCount: number;
  closedCount: number;
  criticalCount: number;
  highCount: number;
}

export interface CreateTicketRequest {
  subject: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
}

export interface UpdateStatusRequest {
  status: TicketStatus;
}

export interface AssignTicketRequest {
  assignedToId: number | null;
}

export interface ReplyRequest {
  message: string;
  internal: boolean;
}

export const CATEGORY_LABELS: Record<TicketCategory, string> = {
  TECHNICAL_ISSUE:   'Technical Issue',
  BUG_REPORT:        'Bug Report',
  FEATURE_REQUEST:   'Feature Request',
  SUBSCRIPTION_ISSUE:'Subscription Issue',
  PAYMENT_ISSUE:     'Payment Issue',
  LOGIN_PROBLEM:     'Login Problem',
  DATA_ISSUE:        'Data Issue',
  PHOTO_UPLOAD_ISSUE:'Photo Upload Issue',
  PERFORMANCE_ISSUE: 'Performance Issue',
  GENERAL_INQUIRY:   'General Inquiry',
};

export const PRIORITY_COLORS: Record<TicketPriority, string> = {
  LOW:      '#10b981',
  MEDIUM:   '#f59e0b',
  HIGH:     '#f97316',
  CRITICAL: '#ef4444',
};

export const STATUS_COLORS: Record<TicketStatus, string> = {
  NEW:                 '#6366f1',
  OPEN:                '#3b82f6',
  IN_PROGRESS:         '#f59e0b',
  WAITING_FOR_CUSTOMER:'#a855f7',
  RESOLVED:            '#10b981',
  CLOSED:              '#64748b',
  REOPENED:            '#ef4444',
};
