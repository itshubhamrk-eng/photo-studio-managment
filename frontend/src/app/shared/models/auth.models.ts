export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  roles?: string[];
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  userId: number;
  username: string;
  email: string;
  fullName: string;
  roles: string[];
  /* Multi-tenant context — null for SYSTEM_ADMIN */
  studioId?: number;
  studioName?: string;
  isSystemAdmin?: boolean;
  isStudioAdmin?: boolean;
  /* Subscription context — populated for studio users on login */
  subscriptionStatus?: string;
  subscriptionPlan?: string;
  subscriptionExpiry?: string;
  subscriptionDaysLeft?: number;
  showTrialBanner?: boolean;
  showExpiryWarning?: boolean;
  subscriptionBlocked?: boolean;
}

export interface ImpersonationResponse {
  impersonationToken: string;
  auditId: number;
  studioId: number;
  studioName: string;
  studioAdminUsername: string;
  studioAdminFullName: string;
  studioAdminEmail: string;
  studioAdminUserId: number;
  loginTime: string;
  subscriptionStatus?: string;
  subscriptionPlan?: string;
  subscriptionExpiry?: string;
  subscriptionDaysLeft?: number;
  showTrialBanner?: boolean;
  showExpiryWarning?: boolean;
  subscriptionBlocked?: boolean;
}

export interface ImpersonationSession extends ImpersonationResponse {
  originalSession: AuthResponse;
}

export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  phone?: string;
  profilePicture?: string;
  enabled: boolean;
  roles: string[];
}
