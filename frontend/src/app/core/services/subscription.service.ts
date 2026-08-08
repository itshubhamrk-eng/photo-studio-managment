import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../shared/models/api.models';
import {
  AdminSubscriptionStats,
  AssignPlanRequest,
  PlanRequest,
  StudioSubscription,
  SubscriptionPlan,
  SubscriptionStatusInfo,
  UsageInfo
} from '../../shared/models/subscription.models';

@Injectable({ providedIn: 'root' })
export class SubscriptionService {

  private readonly plansUrl    = `${environment.apiUrl}/subscription-plans`;
  private readonly subsUrl     = `${environment.apiUrl}/subscriptions`;

  constructor(private http: HttpClient) {}

  // ── Plans (System Admin + read for all) ──────────────────────────────────

  getActivePlans(): Observable<ApiResponse<SubscriptionPlan[]>> {
    return this.http.get<ApiResponse<SubscriptionPlan[]>>(`${this.plansUrl}/active`);
  }

  getAllPlans(): Observable<ApiResponse<SubscriptionPlan[]>> {
    return this.http.get<ApiResponse<SubscriptionPlan[]>>(this.plansUrl);
  }

  createPlan(req: PlanRequest): Observable<ApiResponse<SubscriptionPlan>> {
    return this.http.post<ApiResponse<SubscriptionPlan>>(this.plansUrl, req);
  }

  updatePlan(planId: number, req: PlanRequest): Observable<ApiResponse<SubscriptionPlan>> {
    return this.http.put<ApiResponse<SubscriptionPlan>>(`${this.plansUrl}/${planId}`, req);
  }

  deletePlan(planId: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.plansUrl}/${planId}`);
  }

  // ── Studio Admin: own subscription ───────────────────────────────────────

  getMyStatus(): Observable<ApiResponse<SubscriptionStatusInfo>> {
    return this.http.get<ApiResponse<SubscriptionStatusInfo>>(`${this.subsUrl}/status`);
  }

  getMyUsage(): Observable<ApiResponse<UsageInfo>> {
    return this.http.get<ApiResponse<UsageInfo>>(`${this.subsUrl}/usage`);
  }

  getMyBillingHistory(): Observable<ApiResponse<StudioSubscription[]>> {
    return this.http.get<ApiResponse<StudioSubscription[]>>(`${this.subsUrl}/history`);
  }

  selectPlan(planId: number, transactionReference?: string): Observable<ApiResponse<StudioSubscription>> {
    return this.http.post<ApiResponse<StudioSubscription>>(`${this.subsUrl}/select`,
      { planId, transactionReference });
  }

  // ── System Admin operations ───────────────────────────────────────────────

  getAdminStats(): Observable<ApiResponse<AdminSubscriptionStats>> {
    return this.http.get<ApiResponse<AdminSubscriptionStats>>(`${this.subsUrl}/admin/stats`);
  }

  getAllActiveSubscriptions(): Observable<ApiResponse<StudioSubscription[]>> {
    return this.http.get<ApiResponse<StudioSubscription[]>>(`${this.subsUrl}/admin/all`);
  }

  assignPlan(req: AssignPlanRequest): Observable<ApiResponse<StudioSubscription>> {
    return this.http.post<ApiResponse<StudioSubscription>>(`${this.subsUrl}/admin/assign`, req);
  }

  extendSubscription(subscriptionId: number, days: number, adminNotes?: string): Observable<ApiResponse<StudioSubscription>> {
    return this.http.put<ApiResponse<StudioSubscription>>(
      `${this.subsUrl}/admin/${subscriptionId}/extend`,
      { days, adminNotes }
    );
  }

  suspendSubscription(subscriptionId: number, reason?: string): Observable<ApiResponse<StudioSubscription>> {
    const params = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    return this.http.put<ApiResponse<StudioSubscription>>(
      `${this.subsUrl}/admin/${subscriptionId}/suspend${params}`, {}
    );
  }

  reactivateSubscription(subscriptionId: number): Observable<ApiResponse<StudioSubscription>> {
    return this.http.put<ApiResponse<StudioSubscription>>(
      `${this.subsUrl}/admin/${subscriptionId}/reactivate`, {}
    );
  }

  getStatusForStudio(studioId: number): Observable<ApiResponse<SubscriptionStatusInfo>> {
    return this.http.get<ApiResponse<SubscriptionStatusInfo>>(`${this.subsUrl}/studio/${studioId}/status`);
  }

  getHistoryForStudio(studioId: number): Observable<ApiResponse<StudioSubscription[]>> {
    return this.http.get<ApiResponse<StudioSubscription[]>>(`${this.subsUrl}/studio/${studioId}/history`);
  }
}
