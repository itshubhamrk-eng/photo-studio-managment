export type EventType = 'WEDDING' | 'ENGAGEMENT' | 'PRE_WEDDING' | 'BIRTHDAY' | 'MATERNITY' | 'CORPORATE' | 'PORTRAIT' | 'OTHER';

export type OrderStatus = 'INQUIRY' | 'CONFIRMED' | 'SHOOT_COMPLETED' | 'SELECTION_PENDING'
  | 'EDITING' | 'ALBUM_DESIGNING' | 'PRINTING' | 'DELIVERED' | 'CANCELLED';

export type PaymentMode = 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'CARD' | 'CHEQUE' | 'ONLINE';
export type PaymentStatus = 'PENDING' | 'PAID' | 'OVERDUE' | 'PARTIAL' | 'CANCELLED';

export type ExpenseCategory = 'TRAVEL' | 'FOOD' | 'PRINTING' | 'EDITING' | 'EQUIPMENT'
  | 'SALARY' | 'MARKETING' | 'FUEL' | 'STUDIO_RENT' | 'UTILITIES' | 'SOFTWARE' | 'OTHER';

export type PhotoType = 'RAW' | 'PREVIEW' | 'SELECTED' | 'EDITED' | 'ALBUM' | 'THUMBNAIL';

export type WorkflowStage = 'BOOKING_CONFIRMED' | 'SHOOT_COMPLETED' | 'PHOTOS_COPIED'
  | 'UPLOADED_FOR_SELECTION' | 'CLIENT_SELECTED_PHOTOS' | 'SENT_FOR_EDITING'
  | 'EDITING_COMPLETED' | 'ALBUM_DESIGNING' | 'PRINTING' | 'DELIVERED';

export interface Client {
  id: number;
  name: string;
  mobile: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  notes?: string;
  totalOrders?: number;
  createdAt?: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  client: Client;
  eventType: EventType;
  eventDate: string;
  location?: string;
  venue?: string;
  packageName?: string;
  totalAmount?: number;
  advanceAmount?: number;
  pendingAmount?: number;
  status: OrderStatus;
  notes?: string;
  photographers?: any[];
  createdAt?: string;
  driveFolderId?: string;
  driveFolderLink?: string;
  drivePushedAt?: string;
}

export interface OrderSummary {
  id: number;
  orderNumber: string;
  clientName: string;
  clientMobile: string;
  eventType: EventType;
  eventDate: string;
  location?: string;
  totalAmount?: number;
  pendingAmount?: number;
  status: OrderStatus;
}

export interface Payment {
  id: number;
  orderId: number;
  orderNumber: string;
  clientName: string;
  amount: number;
  paymentDate?: string;
  dueDate?: string;
  paymentMode?: PaymentMode;
  status: PaymentStatus;
  transactionId?: string;
  receiptNumber?: string;
  notes?: string;
  createdAt?: string;
}

export interface Expense {
  id: number;
  orderId?: number;
  orderNumber?: string;
  category: ExpenseCategory;
  amount: number;
  expenseDate: string;
  notes?: string;
  receiptPath?: string;
  createdAt?: string;
}

export interface Photo {
  id: number;
  orderId: number;
  fileName: string;
  folder?: string | null;
  filePath: string;
  previewUrl?: string;
  watermarkedUrl?: string;
  photoType: PhotoType;
  fileSize?: number;
  selectedByClient: boolean;
  markedForAlbum: boolean;
  selectionOrder?: number;
  clientComment?: string;
  createdAt?: string;
  sharpnessScore?: number;
  blurry?: boolean;
  duplicateGroupId?: number;
  suggestedRemoval?: boolean;
}

/** The next piece of work on a booking: what, who, by when, and what needs attention. */
export interface WorkflowTask {
  orderId: number;
  orderNumber: string;
  orderStatus: OrderStatus;
  clientName: string;
  eventType: EventType;
  eventDate: string;
  currentStage: WorkflowStage;
  currentStageLabel: string;
  /** Missing once delivered. */
  task?: string;
  nextStage?: WorkflowStage;
  ownerId?: number;
  ownerName?: string;
  dueDate?: string;
  daysLate: number;
  warnings: string[];
  deliveredAt?: string;
}

export interface WorkflowTaskList {
  wholeStudio: boolean;
  open: WorkflowTask[];
  delivered: WorkflowTask[];
}

export interface TeamMember {
  id: number;
  name: string;
  role?: string;
}

export interface WorkflowStatus extends WorkflowTask {
  id: number;
  currentStep: number;
  shootCompletedAt?: string;
  photosCopiedAt?: string;
  uploadedForSelectionAt?: string;
  clientSelectedAt?: string;
  sentForEditingAt?: string;
  editingCompletedAt?: string;
  albumDesigningAt?: string;
  printingAt?: string;
  assignedEditorName?: string;
  albumIncluded: boolean;
  backupConfirmedAt?: string;
  backupConfirmedBy?: string;
  /** Money is only sent to roles that may see finance. */
  totalAmount?: number;
  paidAmount?: number;
  balanceAmount?: number;
  notes?: WorkflowNote[];
}

export interface WorkflowNote {
  id: number;
  stage: WorkflowStage;
  note: string;
  createdBy: string;
  createdAt: string;
}

export interface Album {
  id: number;
  orderId: number;
  orderNumber?: string;
  clientName?: string;
  eventType?: EventType;
  eventDate?: string;
  albumSize?: string;
  totalSheets?: number;
  totalPhotos?: number;
  printingCost?: number;
  vendorName?: string;
  vendorContact?: string;
  status: string;
  sentForPrintingDate?: string;
  expectedDeliveryDate?: string;
  actualDeliveryDate?: string;
  trackingNumber?: string;
  notes?: string;
  albumType?: string;
}

export interface AlbumStats {
  designing: number;
  sentForPrinting: number;
  readyToDeliver: number;
  delivered: number;
}

export interface DashboardStats {
  totalClients: number;
  totalOrders: number;
  activeOrders: number;
  monthlyRevenue: number;
  monthlyExpenses: number;
  monthlyProfit: number;
  pendingPayments: number;
  upcomingEvents: number;
  pendingDeliveries: number;
  activeEditing: number;
  selectionPending: number;
  // Studio Admin enhanced fields
  todayShoots?: number;
  albumsInProgress?: number;
  confirmedBookings?: number;
  shootCompleted?: number;
  editingInProgress?: number;
  albumDesigning?: number;
  printing?: number;
  delivered?: number;
  totalEmployees?: number;
  photographers?: number;
  videographers?: number;
  editors?: number;
  albumDesigners?: number;
  freelancers?: number;
  // Employee fields
  assignedProjects?: number;
  pendingTasks?: number;
  upcomingDeadlines?: number;
}

export interface RevenueChart {
  months: string[];
  revenue: number[];
  expenses: number[];
  profit: number[];
}
