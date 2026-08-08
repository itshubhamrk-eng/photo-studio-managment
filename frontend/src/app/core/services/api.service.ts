import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, PageResponse, PageParams } from '../../shared/models/api.models';
import {
  Client, Order, OrderSummary, Payment, Expense, Photo,
  WorkflowStatus, Album, DashboardStats, RevenueChart
} from '../../shared/models/order.models';
import {
  Asset, AssetAssignment, AssetMaintenance, AssetDashboardStats
} from '../../shared/models/asset.models';

@Injectable({ providedIn: 'root' })
export class ApiService {

  private base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // --- Dashboard ---
  getDashboardStats(): Observable<DashboardStats> {
    return this.http.get<ApiResponse<DashboardStats>>(`${this.base}/dashboard/stats`)
      .pipe(map(r => r.data));
  }

  getRevenueChart(year: number): Observable<RevenueChart> {
    return this.http.get<ApiResponse<RevenueChart>>(`${this.base}/dashboard/revenue-chart`, {
      params: { year }
    }).pipe(map(r => r.data));
  }

  getUpcomingEvents(days = 30): Observable<any[]> {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/dashboard/upcoming-events`, {
      params: { days }
    }).pipe(map(r => r.data));
  }

  // --- Clients ---
  getClients(params?: PageParams): Observable<PageResponse<Client>> {
    return this.http.get<ApiResponse<PageResponse<Client>>>(`${this.base}/clients`, {
      params: this.toParams(params)
    }).pipe(map(r => r.data));
  }

  getClient(id: number): Observable<Client> {
    return this.http.get<ApiResponse<Client>>(`${this.base}/clients/${id}`)
      .pipe(map(r => r.data));
  }

  createClient(data: Partial<Client>): Observable<Client> {
    return this.http.post<ApiResponse<Client>>(`${this.base}/clients`, data)
      .pipe(map(r => r.data));
  }

  updateClient(id: number, data: Partial<Client>): Observable<Client> {
    return this.http.put<ApiResponse<Client>>(`${this.base}/clients/${id}`, data)
      .pipe(map(r => r.data));
  }

  deleteClient(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/clients/${id}`)
      .pipe(map(() => undefined));
  }

  // --- Orders ---
  getOrders(filters?: any): Observable<PageResponse<OrderSummary>> {
    return this.http.get<ApiResponse<PageResponse<OrderSummary>>>(`${this.base}/orders`, {
      params: this.toParams(filters)
    }).pipe(map(r => r.data));
  }

  getOrder(id: number): Observable<Order> {
    return this.http.get<ApiResponse<Order>>(`${this.base}/orders/${id}`)
      .pipe(map(r => r.data));
  }

  createOrder(data: Partial<Order>): Observable<Order> {
    return this.http.post<ApiResponse<Order>>(`${this.base}/orders`, data)
      .pipe(map(r => r.data));
  }

  updateOrder(id: number, data: Partial<Order>): Observable<Order> {
    return this.http.put<ApiResponse<Order>>(`${this.base}/orders/${id}`, data)
      .pipe(map(r => r.data));
  }

  deleteOrder(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/orders/${id}`)
      .pipe(map(() => undefined));
  }

  // --- Payments ---
  getPaymentsByOrder(orderId: number): Observable<Payment[]> {
    return this.http.get<ApiResponse<Payment[]>>(`${this.base}/payments/order/${orderId}`)
      .pipe(map(r => r.data));
  }

  getOverduePayments(): Observable<Payment[]> {
    return this.http.get<ApiResponse<Payment[]>>(`${this.base}/payments/overdue`)
      .pipe(map(r => r.data));
  }

  getRecentPayments(size = 50): Observable<Payment[]> {
    return this.http.get<ApiResponse<Payment[]>>(`${this.base}/payments/recent`, {
      params: { size }
    }).pipe(map(r => r.data));
  }

  getUpcomingPayments(days = 7): Observable<Payment[]> {
    return this.http.get<ApiResponse<Payment[]>>(`${this.base}/payments/upcoming`, {
      params: { days }
    }).pipe(map(r => r.data));
  }

  createPayment(data: Partial<Payment>): Observable<Payment> {
    return this.http.post<ApiResponse<Payment>>(`${this.base}/payments`, data)
      .pipe(map(r => r.data));
  }

  updatePayment(id: number, data: Partial<Payment>): Observable<Payment> {
    return this.http.put<ApiResponse<Payment>>(`${this.base}/payments/${id}`, data)
      .pipe(map(r => r.data));
  }

  deletePayment(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/payments/${id}`)
      .pipe(map(() => undefined));
  }

  // --- Expenses ---
  getExpenses(params?: any): Observable<PageResponse<Expense>> {
    return this.http.get<ApiResponse<PageResponse<Expense>>>(`${this.base}/expenses`, {
      params: this.toParams(params)
    }).pipe(map(r => r.data));
  }

  createExpense(data: Partial<Expense>): Observable<Expense> {
    return this.http.post<ApiResponse<Expense>>(`${this.base}/expenses`, data)
      .pipe(map(r => r.data));
  }

  deleteExpense(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/expenses/${id}`)
      .pipe(map(() => undefined));
  }

  // --- Photos ---
  getPhotos(orderId: number, type?: string): Observable<Photo[]> {
    const params: any = {};
    if (type) params['type'] = type;
    return this.http.get<ApiResponse<Photo[]>>(`${this.base}/photos/order/${orderId}`, { params })
      .pipe(map(r => r.data));
  }

  uploadPhotos(orderId: number, type: string, files: File[]): Observable<any> {
    const form = new FormData();
    files.forEach(f => form.append('files', f));
    return this.http.post<ApiResponse<any>>(
      `${this.base}/photos/upload/${orderId}?type=${type}`, form
    ).pipe(map(r => r.data));
  }

  selectPhotos(orderId: number, selectedIds: number[], albumIds: number[]): Observable<void> {
    return this.http.patch<ApiResponse<void>>(`${this.base}/photos/order/${orderId}/select`, {
      selectedPhotoIds: selectedIds,
      albumPhotoIds: albumIds
    }).pipe(map(() => undefined));
  }

  deletePhoto(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/photos/${id}`)
      .pipe(map(() => undefined));
  }

  getPhotoStats(orderId: number): Observable<any> {
    return this.http.get<ApiResponse<any>>(`${this.base}/photos/order/${orderId}/stats`)
      .pipe(map(r => r.data));
  }

  // --- Workflow ---
  getWorkflow(orderId: number): Observable<WorkflowStatus> {
    return this.http.get<ApiResponse<WorkflowStatus>>(`${this.base}/workflow/order/${orderId}`)
      .pipe(map(r => r.data));
  }

  advanceWorkflow(orderId: number, stage: string, note?: string): Observable<WorkflowStatus> {
    return this.http.patch<ApiResponse<WorkflowStatus>>(
      `${this.base}/workflow/order/${orderId}/advance`, { stage, note }
    ).pipe(map(r => r.data));
  }

  // --- Studios (SYSTEM_ADMIN) ---
  getStudios(params?: any): Observable<PageResponse<import('../../../app/shared/models/studio.models').StudioSummary>> {
    return this.http.get<ApiResponse<PageResponse<any>>>(`${this.base}/studios`, {
      params: this.toParams(params)
    }).pipe(map(r => r.data));
  }

  getStudio(id: number): Observable<import('../../../app/shared/models/studio.models').Studio> {
    return this.http.get<ApiResponse<any>>(`${this.base}/studios/${id}`)
      .pipe(map(r => r.data));
  }

  createStudio(data: import('../../../app/shared/models/studio.models').CreateStudioRequest): Observable<import('../../../app/shared/models/studio.models').Studio> {
    return this.http.post<ApiResponse<any>>(`${this.base}/studios`, data)
      .pipe(map(r => r.data));
  }

  updateStudio(id: number, data: import('../../../app/shared/models/studio.models').UpdateStudioRequest): Observable<import('../../../app/shared/models/studio.models').Studio> {
    return this.http.put<ApiResponse<any>>(`${this.base}/studios/${id}`, data)
      .pipe(map(r => r.data));
  }

  updateStudioStatus(id: number, status: string, reason?: string): Observable<import('../../../app/shared/models/studio.models').Studio> {
    return this.http.patch<ApiResponse<any>>(`${this.base}/studios/${id}/status`, { status, reason })
      .pipe(map(r => r.data));
  }

  deleteStudio(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/studios/${id}`)
      .pipe(map(() => undefined));
  }

  // --- Impersonation (SYSTEM_ADMIN only) ---
  impersonateStudio(studioId: number): Observable<import('../../shared/models/auth.models').ImpersonationResponse> {
    return this.http.post<ApiResponse<import('../../shared/models/auth.models').ImpersonationResponse>>(
      `${this.base}/system-admin/impersonate/${studioId}`, {}
    ).pipe(map(r => r.data));
  }

  exitImpersonation(auditId: number): Observable<void> {
    return this.http.post<ApiResponse<void>>(
      `${this.base}/system-admin/exit-impersonation`, null,
      { params: { auditId: String(auditId) } }
    ).pipe(map(() => undefined));
  }

  // --- System Admin ---
  getPlatformStats(): Observable<import('../../../app/shared/models/studio.models').PlatformStats> {
    return this.http.get<ApiResponse<any>>(`${this.base}/system-admin/dashboard`)
      .pipe(map(r => r.data));
  }

  getStudioStats(studioId: number): Observable<any> {
    return this.http.get<ApiResponse<any>>(`${this.base}/system-admin/studios/${studioId}/stats`)
      .pipe(map(r => r.data));
  }

  // --- Employees ---
  getEmployees(params?: any): Observable<PageResponse<import('../../../app/shared/models/studio.models').Employee>> {
    return this.http.get<ApiResponse<PageResponse<any>>>(`${this.base}/employees`, {
      params: this.toParams(params)
    }).pipe(map(r => r.data));
  }

  getEmployee(id: number): Observable<import('../../../app/shared/models/studio.models').Employee> {
    return this.http.get<ApiResponse<any>>(`${this.base}/employees/${id}`)
      .pipe(map(r => r.data));
  }

  createEmployee(data: import('../../../app/shared/models/studio.models').CreateEmployeeRequest): Observable<import('../../../app/shared/models/studio.models').Employee> {
    return this.http.post<ApiResponse<any>>(`${this.base}/employees`, data)
      .pipe(map(r => r.data));
  }

  updateEmployee(id: number, data: import('../../../app/shared/models/studio.models').UpdateEmployeeRequest): Observable<import('../../../app/shared/models/studio.models').Employee> {
    return this.http.put<ApiResponse<any>>(`${this.base}/employees/${id}`, data)
      .pipe(map(r => r.data));
  }

  deleteEmployee(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/employees/${id}`)
      .pipe(map(() => undefined));
  }

  // --- Assets ---
  getAssetDashboard(): Observable<AssetDashboardStats> {
    return this.http.get<ApiResponse<AssetDashboardStats>>(`${this.base}/assets/dashboard`)
      .pipe(map(r => r.data));
  }

  getAssets(params?: any): Observable<PageResponse<Asset>> {
    return this.http.get<ApiResponse<PageResponse<Asset>>>(`${this.base}/assets`, {
      params: this.toParams(params)
    }).pipe(map(r => r.data));
  }

  getAsset(id: number): Observable<Asset> {
    return this.http.get<ApiResponse<Asset>>(`${this.base}/assets/${id}`)
      .pipe(map(r => r.data));
  }

  createAsset(data: Partial<Asset>): Observable<Asset> {
    return this.http.post<ApiResponse<Asset>>(`${this.base}/assets`, data)
      .pipe(map(r => r.data));
  }

  updateAsset(id: number, data: Partial<Asset>): Observable<Asset> {
    return this.http.put<ApiResponse<Asset>>(`${this.base}/assets/${id}`, data)
      .pipe(map(r => r.data));
  }

  deleteAsset(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/assets/${id}`)
      .pipe(map(() => undefined));
  }

  // --- Asset Assignments ---
  getAssetAssignments(params?: any): Observable<PageResponse<AssetAssignment>> {
    const p: any = { ...params };
    const assetId = p.assetId;
    const employeeId = p.employeeId;
    delete p.assetId;
    delete p.employeeId;
    if (assetId) {
      return this.http.get<ApiResponse<PageResponse<AssetAssignment>>>(
        `${this.base}/asset-assignments/asset/${assetId}`, { params: this.toParams(p) }
      ).pipe(map(r => r.data));
    }
    if (employeeId) {
      return this.http.get<ApiResponse<PageResponse<AssetAssignment>>>(
        `${this.base}/asset-assignments/employee/${employeeId}`, { params: this.toParams(p) }
      ).pipe(map(r => r.data));
    }
    return this.http.get<ApiResponse<PageResponse<AssetAssignment>>>(
      `${this.base}/asset-assignments`, { params: this.toParams(p) }
    ).pipe(map(r => r.data));
  }

  assignAsset(data: any): Observable<AssetAssignment> {
    return this.http.post<ApiResponse<AssetAssignment>>(`${this.base}/asset-assignments`, data)
      .pipe(map(r => r.data));
  }

  returnAsset(id: number, data: any): Observable<AssetAssignment> {
    return this.http.patch<ApiResponse<AssetAssignment>>(
      `${this.base}/asset-assignments/${id}/return`, data
    ).pipe(map(r => r.data));
  }

  // --- Asset Maintenance ---
  getAssetMaintenance(params?: any): Observable<PageResponse<AssetMaintenance>> {
    const p: any = { ...params };
    const assetId = p.assetId;
    delete p.assetId;
    if (assetId) {
      return this.http.get<ApiResponse<PageResponse<AssetMaintenance>>>(
        `${this.base}/asset-maintenance/asset/${assetId}`, { params: this.toParams(p) }
      ).pipe(map(r => r.data));
    }
    return this.http.get<ApiResponse<PageResponse<AssetMaintenance>>>(
      `${this.base}/asset-maintenance`, { params: this.toParams(p) }
    ).pipe(map(r => r.data));
  }

  createAssetMaintenance(data: any): Observable<AssetMaintenance> {
    return this.http.post<ApiResponse<AssetMaintenance>>(`${this.base}/asset-maintenance`, data)
      .pipe(map(r => r.data));
  }

  deleteAssetMaintenance(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/asset-maintenance/${id}`)
      .pipe(map(() => undefined));
  }

  private toParams(obj?: Record<string, any>): HttpParams {
    let params = new HttpParams();
    if (!obj) return params;
    Object.entries(obj).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        params = params.set(k, String(v));
      }
    });
    return params;
  }
}
