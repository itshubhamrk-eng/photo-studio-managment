import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../shared/models/api.models';
import { AuthResponse, ImpersonationSession, LoginRequest, RegisterRequest } from '../../shared/models/auth.models';

const TOKEN_KEY         = 'studio_token';
const REFRESH_KEY       = 'studio_refresh';
const USER_KEY          = 'studio_user';
const IMPERSONATION_KEY = 'studio_impersonation';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly apiUrl = `${environment.apiUrl}/auth`;
  currentUser  = signal<AuthResponse | null>(this.getStoredUser());
  impersonation = signal<ImpersonationSession | null>(this.getStoredImpersonation());

  constructor(private http: HttpClient, private router: Router) {}

  login(request: LoginRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.apiUrl}/login`, request).pipe(
      tap(res => res.success && this.storeSession(res.data))
    );
  }

  register(request: RegisterRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.apiUrl}/register`, request).pipe(
      tap(res => res.success && this.storeSession(res.data))
    );
  }

  refreshToken(): Observable<ApiResponse<AuthResponse>> {
    const refresh = this.getRefreshToken();
    return this.http.post<ApiResponse<AuthResponse>>(`${this.apiUrl}/refresh`, { refreshToken: refresh }).pipe(
      tap(res => res.success && this.storeSession(res.data))
    );
  }

  forgotPassword(email: string): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.apiUrl}/forgot-password`, { email });
  }

  resetPassword(token: string, newPassword: string): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.apiUrl}/reset-password`, { token, newPassword });
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(IMPERSONATION_KEY);
    this.currentUser.set(null);
    this.impersonation.set(null);
    this.router.navigate(['/auth/login']);
  }

  // ── Impersonation ─────────────────────────────────────────────────────────

  startImpersonation(session: ImpersonationSession): void {
    localStorage.setItem(IMPERSONATION_KEY, JSON.stringify(session));
    this.impersonation.set(session);

    // Swap active token to the impersonation token so all HTTP requests use it
    localStorage.setItem(TOKEN_KEY, session.impersonationToken);

    // Update currentUser to reflect studio context (UI signals will update automatically)
    const asStudioAdmin: AuthResponse = {
      ...session.originalSession,
      accessToken: session.impersonationToken,
      studioId:    session.studioId,
      studioName:  session.studioName,
      username:    session.studioAdminUsername,
      fullName:    session.studioAdminFullName,
      email:       session.studioAdminEmail,
      userId:      session.studioAdminUserId,
      roles:       ['ROLE_STUDIO_ADMIN'],
      isSystemAdmin: false,
      isStudioAdmin: true,
      subscriptionStatus:    session.subscriptionStatus,
      subscriptionPlan:      session.subscriptionPlan,
      subscriptionExpiry:    session.subscriptionExpiry,
      subscriptionDaysLeft:  session.subscriptionDaysLeft,
      showTrialBanner:       session.showTrialBanner,
      showExpiryWarning:     session.showExpiryWarning,
      subscriptionBlocked:   session.subscriptionBlocked
    };
    localStorage.setItem(USER_KEY, JSON.stringify(asStudioAdmin));
    this.currentUser.set(asStudioAdmin);
  }

  exitImpersonation(): void {
    const session = this.impersonation();
    if (!session) return;

    // Restore original system admin session before making the exit API call
    this.storeSession(session.originalSession);
    localStorage.removeItem(IMPERSONATION_KEY);
    this.impersonation.set(null);
  }

  isImpersonating(): boolean {
    return this.impersonation() !== null;
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  }

  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token) return false;
    try {
      const decoded: any = jwtDecode(token);
      return decoded.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }

  hasRole(role: string): boolean {
    return this.currentUser()?.roles?.includes(role) ?? false;
  }

  hasAnyRole(roles: string[]): boolean {
    return roles.some(r => this.hasRole(r));
  }

  isSystemAdmin(): boolean { return this.hasRole('ROLE_SYSTEM_ADMIN'); }
  isStudioAdmin(): boolean { return this.hasRole('ROLE_STUDIO_ADMIN') || this.hasRole('ROLE_ADMIN'); }
  isAdmin():       boolean { return this.hasRole('ROLE_ADMIN') || this.isStudioAdmin(); }
  isManager():     boolean { return this.hasRole('ROLE_MANAGER'); }
  isPhotographer():boolean { return this.hasRole('ROLE_PHOTOGRAPHER'); }
  isVideographer():boolean { return this.hasRole('ROLE_VIDEOGRAPHER'); }
  isEditor():      boolean { return this.hasRole('ROLE_EDITOR'); }
  isAlbumDesigner():boolean{ return this.hasRole('ROLE_ALBUM_DESIGNER'); }
  isAccountant():  boolean { return this.hasRole('ROLE_ACCOUNTANT'); }
  isFreelancer():  boolean { return this.hasRole('ROLE_FREELANCER'); }
  /** Same roles the API lets see payments, expenses, invoices and revenue. */
  canSeeFinance(): boolean {
    return this.hasAnyRole(['ROLE_SYSTEM_ADMIN', 'ROLE_STUDIO_ADMIN', 'ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_ACCOUNTANT']);
  }
  isClient():      boolean { return this.hasRole('ROLE_CLIENT'); }

  get studioId(): number | undefined { return this.currentUser()?.studioId; }
  get studioName(): string | undefined { return this.currentUser()?.studioName; }

  private storeSession(data: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, data.accessToken);
    localStorage.setItem(REFRESH_KEY, data.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(data));
    this.currentUser.set(data);
  }

  private getStoredUser(): AuthResponse | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  private getStoredImpersonation(): ImpersonationSession | null {
    try {
      const raw = localStorage.getItem(IMPERSONATION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }
}
