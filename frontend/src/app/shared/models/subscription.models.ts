export interface SubscriptionPlan {
  planId: number;
  planName: string;
  planKey: string;
  price: number;
  durationDays: number | null;
  maxEmployees: number | null;
  maxOrders: number | null;
  maxStorageGb: number | null;
  activeStatus: boolean;
  trial: boolean;
  highlight: boolean;
  features: string[];
  sortOrder: number;
  createdAt?: string;
}

export interface StudioSubscription {
  subscriptionId: number;
  studioId: number;
  studioName: string;
  plan: SubscriptionPlan;
  startDate: string;
  endDate: string;
  status: SubscriptionStatus;
  paymentStatus: PaymentStatus;
  amount: number;
  transactionReference?: string;
  adminNotes?: string;
  daysRemaining: number;
  createdAt: string;
}

export type SubscriptionStatus = 'ACTIVE' | 'TRIAL' | 'EXPIRED' | 'SUSPENDED' | 'CANCELLED' | 'NONE';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface SubscriptionStatusInfo {
  status: SubscriptionStatus;
  planName: string | null;
  expiryDate: string | null;
  daysRemaining: number;
  showTrialBanner: boolean;
  showExpiryWarning: boolean;
  accessBlocked: boolean;
}

export interface UsageInfo {
  employeeCount: number;
  maxEmployees: number | null;
  orderCount: number;
  maxOrders: number | null;
  storageUsedGb: number;
  maxStorageGb: number | null;
  employeeLimitReached: boolean;
  orderLimitReached: boolean;
  storageLimitReached: boolean;
}

export interface AdminSubscriptionStats {
  activeSubscriptions: number;
  trialSubscriptions: number;
  expiredSubscriptions: number;
  suspendedSubscriptions: number;
  monthlyRevenue: number;
  expiringSoon: StudioSubscription[];
}

export interface AssignPlanRequest {
  studioId: number;
  planId: number;
  startDate: string;
  endDate: string;
  amount: number;
  paymentStatus: string;
  transactionReference?: string;
  adminNotes?: string;
}

export interface PlanRequest {
  planName: string;
  planKey: string;
  price: number;
  durationDays: number | null;
  maxEmployees: number | null;
  maxOrders: number | null;
  maxStorageGb: number | null;
  trial: boolean;
  highlight: boolean;
  activeStatus: boolean;
  featuresText: string;
  sortOrder: number;
}
