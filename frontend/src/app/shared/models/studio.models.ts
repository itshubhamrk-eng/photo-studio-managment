/* ── Studio ─────────────────────────────────────────────────── */

export type StudioStatus       = 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
export type SubscriptionPlan   = 'FREE' | 'BASIC' | 'PROFESSIONAL' | 'ENTERPRISE';
export type EmployeeRole       = 'MANAGER' | 'PHOTOGRAPHER' | 'VIDEOGRAPHER' | 'EDITOR' | 'ALBUM_DESIGNER' | 'ACCOUNTANT' | 'FREELANCER';
export type EmployeeStatus     = 'ACTIVE' | 'INACTIVE';

export interface Studio {
  id: number;
  studioName: string;
  ownerName: string;
  email: string;
  mobile: string;
  address?: string;
  city?: string;
  state?: string;
  logoPath?: string;
  gstNumber?: string;
  panNumber?: string;
  status: StudioStatus;
  subscriptionPlan: SubscriptionPlan;
  storageLimitGb: number;
  storageUsedGb: number;
  totalEmployees: number;
  totalOrders: number;
  createdAt?: string;
  adminUsername?: string;  // shown only on create response
  adminPassword?: string;  // shown only on create response
}

export interface StudioSummary {
  id: number;
  studioName: string;
  ownerName: string;
  email: string;
  mobile: string;
  city?: string;
  status: StudioStatus;
  subscriptionPlan: SubscriptionPlan;
  totalEmployees: number;
  totalOrders: number;
  createdAt?: string;
}

export interface CreateStudioRequest {
  studioName: string;
  ownerName: string;
  email: string;
  mobile: string;
  address?: string;
  city?: string;
  state?: string;
  subscriptionPlan?: SubscriptionPlan;
  storageLimitGb?: number;
  adminUsername: string;
  adminPassword: string;
}

export interface UpdateStudioRequest {
  studioName?: string;
  ownerName?: string;
  email?: string;
  mobile?: string;
  address?: string;
  city?: string;
  state?: string;
  gstNumber?: string;
  panNumber?: string;
  status?: StudioStatus;
  subscriptionPlan?: SubscriptionPlan;
  storageLimitGb?: number;
}

/* ── Employee ───────────────────────────────────────────────── */

export interface Employee {
  id: number;
  studioId: number;
  studioName: string;
  employeeCode: string;
  name: string;
  mobile: string;
  email: string;
  role: EmployeeRole;
  profilePhoto?: string;
  joiningDate?: string;
  salary?: number;
  status: EmployeeStatus;
  notes?: string;
  userId?: number;
  username?: string;
  createdAt?: string;
}

export interface CreateEmployeeRequest {
  name: string;
  mobile: string;
  email: string;
  role: EmployeeRole;
  joiningDate?: string;
  salary?: number;
  notes?: string;
  username?: string;
  password?: string;
}

export interface UpdateEmployeeRequest {
  name?: string;
  mobile?: string;
  email?: string;
  role?: EmployeeRole;
  joiningDate?: string;
  salary?: number;
  notes?: string;
  status?: EmployeeStatus;
}

/* ── System Admin Platform Stats ───────────────────────────── */
export interface PlatformStats {
  totalStudios: number;
  activeStudios: number;
  suspendedStudios: number;
  inactiveStudios: number;
  trialStudios: number;
  totalOrders: number;
  activeOrders: number;
  totalEmployees: number;
  totalUsers: number;
  activeUsers: number;
  monthlyRevenue: number;
  totalStorageUsedGb: number;
  storageLimitGb: number;
  expiringSubscriptions: number;
  studioGrowthMonths?: string[];
  studioGrowthCounts?: number[];
  revenueMonths?: string[];
  revenueTrend?: number[];
}
