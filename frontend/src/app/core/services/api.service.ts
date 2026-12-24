import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, PageResponse, PageParams } from '../../shared/models/api.models';
import {
  Client, Order, OrderSummary, Payment, Expense, Photo,
  WorkflowStatus, WorkflowStage, WorkflowTaskList, TeamMember, Album, AlbumStats, DashboardStats, RevenueChart
} from '../../shared/models/order.models';
import {
  Asset, AssetAssignment, AssetMaintenance, AssetDashboardStats
} from '../../shared/models/asset.models';
import { PhotographyPackage } from '../../shared/models/package.models';
import {
  AttendanceRecord, AttendanceRosterEntry, AttendanceStats, MarkAttendanceRequest
} from '../../shared/models/attendance.models';
import { DriveConnectionStatus, DrivePushResponse } from '../../shared/models/drive.models';
import { Invoice, GenerateInvoiceRequest } from '../../shared/models/invoice.models';
import { VideoClip, MusicTrack, HighlightReel } from '../../shared/models/video.models';
import { SelectedPhoto, SelectionSession, SelectionSettings } from '../../shared/models/photo-selection.models';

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

  // --- Packages ---
  getPackages(params?: any): Observable<PageResponse<PhotographyPackage>> {
    return this.http.get<ApiResponse<PageResponse<PhotographyPackage>>>(`${this.base}/packages`, {
      params: this.toParams(params)
    }).pipe(map(r => r.data));
  }

  getActivePackages(): Observable<PhotographyPackage[]> {
    return this.http.get<ApiResponse<PhotographyPackage[]>>(`${this.base}/packages/active`)
      .pipe(map(r => r.data));
  }

  getPackage(id: number): Observable<PhotographyPackage> {
    return this.http.get<ApiResponse<PhotographyPackage>>(`${this.base}/packages/${id}`)
      .pipe(map(r => r.data));
  }

  createPackage(data: Partial<PhotographyPackage>): Observable<PhotographyPackage> {
    return this.http.post<ApiResponse<PhotographyPackage>>(`${this.base}/packages`, data)
      .pipe(map(r => r.data));
  }

  updatePackage(id: number, data: Partial<PhotographyPackage>): Observable<PhotographyPackage> {
    return this.http.put<ApiResponse<PhotographyPackage>>(`${this.base}/packages/${id}`, data)
      .pipe(map(r => r.data));
  }

  deletePackage(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/packages/${id}`)
      .pipe(map(() => undefined));
  }

  // --- Albums ---
  getAlbums(params?: any): Observable<PageResponse<Album>> {
    return this.http.get<ApiResponse<PageResponse<Album>>>(`${this.base}/albums`, {
      params: this.toParams(params)
    }).pipe(map(r => r.data));
  }

  getAlbumStats(): Observable<AlbumStats> {
    return this.http.get<ApiResponse<AlbumStats>>(`${this.base}/albums/stats`)
      .pipe(map(r => r.data));
  }

  getAlbum(id: number): Observable<Album> {
    return this.http.get<ApiResponse<Album>>(`${this.base}/albums/${id}`)
      .pipe(map(r => r.data));
  }

  updateAlbum(id: number, data: Partial<Album>): Observable<Album> {
    return this.http.put<ApiResponse<Album>>(`${this.base}/albums/${id}`, data)
      .pipe(map(r => r.data));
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

  uploadPhotos(orderId: number, type: string, files: File[], folder?: string | null): Observable<any> {
    const form = new FormData();
    files.forEach(f => form.append('files', f));
    let params = new HttpParams().set('type', type);
    if (folder && folder.trim()) params = params.set('folder', folder.trim());
    return this.http.post<ApiResponse<any>>(
      `${this.base}/photos/upload/${orderId}`, form, { params }
    ).pipe(map(r => r.data));
  }

  // --- Client photo selection (studio side) ---
  getSelectionSession(orderId: number): Observable<SelectionSession | null> {
    return this.http.get<ApiResponse<SelectionSession | null>>(`${this.base}/photo-selection/order/${orderId}`)
      .pipe(map(r => r.data ?? null));
  }

  createSelectionSession(orderId: number, settings: SelectionSettings): Observable<SelectionSession> {
    return this.http.post<ApiResponse<SelectionSession>>(`${this.base}/photo-selection/order/${orderId}`, settings)
      .pipe(map(r => r.data));
  }

  updateSelectionSettings(orderId: number, settings: SelectionSettings): Observable<SelectionSession> {
    return this.http.put<ApiResponse<SelectionSession>>(`${this.base}/photo-selection/order/${orderId}`, settings)
      .pipe(map(r => r.data));
  }

  regenerateSelectionPin(orderId: number): Observable<SelectionSession> {
    return this.http.post<ApiResponse<SelectionSession>>(`${this.base}/photo-selection/order/${orderId}/regenerate-pin`, {})
      .pipe(map(r => r.data));
  }

  unlockSelection(orderId: number): Observable<SelectionSession> {
    return this.http.post<ApiResponse<SelectionSession>>(`${this.base}/photo-selection/order/${orderId}/unlock`, {})
      .pipe(map(r => r.data));
  }

  getSelectedPhotos(orderId: number): Observable<SelectedPhoto[]> {
    return this.http.get<ApiResponse<SelectedPhoto[]>>(`${this.base}/photo-selection/order/${orderId}/selected`)
      .pipe(map(r => r.data));
  }

  getSelectionDownloadLink(orderId: number): Observable<string> {
    return this.http.post<ApiResponse<{ url: string }>>(`${this.base}/photo-selection/order/${orderId}/download-link`, {})
      .pipe(map(r => r.data.url));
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

  // --- Video clips (highlight reel source footage) ---
  getVideoClips(orderId: number): Observable<VideoClip[]> {
    return this.http.get<ApiResponse<VideoClip[]>>(`${this.base}/video-clips/order/${orderId}`)
      .pipe(map(r => r.data));
  }

  uploadVideoClips(orderId: number, files: File[]): Observable<any> {
    const form = new FormData();
    files.forEach(f => form.append('files', f));
    return this.http.post<ApiResponse<any>>(`${this.base}/video-clips/upload/${orderId}`, form)
      .pipe(map(r => r.data));
  }

  deleteVideoClip(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/video-clips/${id}`)
      .pipe(map(() => undefined));
  }

  // --- Music library (reusable background tracks for highlight reels) ---
  getMusicTracks(): Observable<MusicTrack[]> {
    return this.http.get<ApiResponse<MusicTrack[]>>(`${this.base}/music-tracks`)
      .pipe(map(r => r.data));
  }

  getActiveMusicTracks(): Observable<MusicTrack[]> {
    return this.http.get<ApiResponse<MusicTrack[]>>(`${this.base}/music-tracks/active`)
      .pipe(map(r => r.data));
  }

  uploadMusicTrack(trackName: string, file: File): Observable<MusicTrack> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<ApiResponse<MusicTrack>>(
      `${this.base}/music-tracks?trackName=${encodeURIComponent(trackName)}`, form
    ).pipe(map(r => r.data));
  }

  deleteMusicTrack(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/music-tracks/${id}`)
      .pipe(map(() => undefined));
  }

  // --- AI highlight reels ---
  generateHighlightReel(orderId: number, targetDurationSeconds: number, musicTrackId?: number): Observable<HighlightReel> {
    return this.http.post<ApiResponse<HighlightReel>>(`${this.base}/highlight-reels/generate/${orderId}`, {
      targetDurationSeconds, musicTrackId
    }).pipe(map(r => r.data));
  }

  getHighlightReels(orderId: number): Observable<HighlightReel[]> {
    return this.http.get<ApiResponse<HighlightReel[]>>(`${this.base}/highlight-reels/order/${orderId}`)
      .pipe(map(r => r.data));
  }

  getHighlightReel(id: number): Observable<HighlightReel> {
    return this.http.get<ApiResponse<HighlightReel>>(`${this.base}/highlight-reels/${id}`)
      .pipe(map(r => r.data));
  }

  deleteHighlightReel(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/highlight-reels/${id}`)
      .pipe(map(() => undefined));
  }

  bulkDeletePhotos(photoIds: number[]): Observable<{ deleted: number }> {
    return this.http.request<ApiResponse<{ deleted: number }>>('delete', `${this.base}/photos/bulk`, {
      body: { photoIds }
    }).pipe(map((r: any) => r.data));
  }

  reanalyzePhotos(orderId: number): Observable<any> {
    return this.http.post<ApiResponse<any>>(`${this.base}/photos/order/${orderId}/analyze`, {})
      .pipe(map(r => r.data));
  }

  // --- Workflow ---
  getWorkflow(orderId: number): Observable<WorkflowStatus> {
    return this.http.get<ApiResponse<WorkflowStatus>>(`${this.base}/workflow/order/${orderId}`)
      .pipe(map(r => r.data));
  }

  /** Open work: whole studio for managers unless mine is set, own work for other staff. */
  getWorkflowTasks(mine = false): Observable<WorkflowTaskList> {
    return this.http.get<ApiResponse<WorkflowTaskList>>(`${this.base}/workflow/tasks`, { params: { mine } })
      .pipe(map(r => r.data));
  }

  getWorkflowTeam(): Observable<TeamMember[]> {
    return this.http.get<ApiResponse<TeamMember[]>>(`${this.base}/workflow/team`).pipe(map(r => r.data));
  }

  advanceWorkflow(orderId: number, body: {
    stage: WorkflowStage; note?: string; backupConfirmed?: boolean; override?: boolean;
  }): Observable<WorkflowStatus> {
    return this.http.patch<ApiResponse<WorkflowStatus>>(`${this.base}/workflow/order/${orderId}/advance`, body)
      .pipe(map(r => r.data));
  }

  moveWorkflowBack(orderId: number, stage: WorkflowStage, note: string): Observable<WorkflowStatus> {
    return this.http.patch<ApiResponse<WorkflowStatus>>(
      `${this.base}/workflow/order/${orderId}/move-back`, { stage, note }
    ).pipe(map(r => r.data));
  }

  confirmBooking(orderId: number, body: { note?: string; override?: boolean }): Observable<WorkflowStatus> {
    return this.http.post<ApiResponse<WorkflowStatus>>(`${this.base}/workflow/order/${orderId}/confirm`, body)
      .pipe(map(r => r.data));
  }

  confirmBackup(orderId: number): Observable<WorkflowStatus> {
    return this.http.post<ApiResponse<WorkflowStatus>>(`${this.base}/workflow/order/${orderId}/backup`, {})
      .pipe(map(r => r.data));
  }

  updateWorkflowPlan(orderId: number, body: {
    ownerId?: number; dueDate?: string; albumIncluded?: boolean;
  }): Observable<WorkflowStatus> {
    return this.http.patch<ApiResponse<WorkflowStatus>>(`${this.base}/workflow/order/${orderId}/plan`, body)
      .pipe(map(r => r.data));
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

  // --- Attendance ---
  getAttendanceRoster(date: string): Observable<AttendanceRosterEntry[]> {
    return this.http.get<ApiResponse<AttendanceRosterEntry[]>>(`${this.base}/attendance/roster`, {
      params: { date }
    }).pipe(map(r => r.data));
  }

  getAttendanceStats(date: string): Observable<AttendanceStats> {
    return this.http.get<ApiResponse<AttendanceStats>>(`${this.base}/attendance/stats`, {
      params: { date }
    }).pipe(map(r => r.data));
  }

  markAttendance(data: MarkAttendanceRequest): Observable<AttendanceRecord> {
    return this.http.post<ApiResponse<AttendanceRecord>>(`${this.base}/attendance/mark`, data)
      .pipe(map(r => r.data));
  }

  getEmployeeAttendance(employeeId: number, year: number, month: number): Observable<AttendanceRecord[]> {
    return this.http.get<ApiResponse<AttendanceRecord[]>>(`${this.base}/attendance/employee/${employeeId}`, {
      params: { year, month }
    }).pipe(map(r => r.data));
  }

  getMyAttendance(year: number, month: number): Observable<AttendanceRecord[]> {
    return this.http.get<ApiResponse<AttendanceRecord[]>>(`${this.base}/attendance/my`, {
      params: { year, month }
    }).pipe(map(r => r.data));
  }

  deleteAttendance(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/attendance/${id}`)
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

  // --- Google Drive Integration ---
  getGoogleDriveConnectUrl(): Observable<{ url: string }> {
    return this.http.get<ApiResponse<{ url: string }>>(`${this.base}/integrations/google-drive/connect`)
      .pipe(map(r => r.data));
  }

  getGoogleDriveStatus(): Observable<DriveConnectionStatus> {
    return this.http.get<ApiResponse<DriveConnectionStatus>>(`${this.base}/integrations/google-drive/status`)
      .pipe(map(r => r.data));
  }

  disconnectGoogleDrive(): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/integrations/google-drive/disconnect`)
      .pipe(map(() => undefined));
  }

  pushOrderToDrive(orderId: number): Observable<DrivePushResponse> {
    return this.http.post<ApiResponse<DrivePushResponse>>(`${this.base}/photos/order/${orderId}/push-to-drive`, {})
      .pipe(map(r => r.data));
  }

  // --- Invoices ---
  getInvoiceByOrder(orderId: number): Observable<Invoice> {
    return this.http.get<ApiResponse<Invoice>>(`${this.base}/invoices/order/${orderId}`)
      .pipe(map(r => r.data));
  }

  generateInvoice(orderId: number, request?: GenerateInvoiceRequest): Observable<Invoice> {
    return this.http.post<ApiResponse<Invoice>>(`${this.base}/invoices/order/${orderId}/generate`, request || {})
      .pipe(map(r => r.data));
  }

  downloadInvoicePdf(orderId: number): Observable<Blob> {
    return this.http.get(`${this.base}/invoices/order/${orderId}/pdf`, { responseType: 'blob' });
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
