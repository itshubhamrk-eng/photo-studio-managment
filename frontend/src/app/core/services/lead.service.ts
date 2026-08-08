import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
  Lead, LeadSummary, LeadStats, LeadFollowUp, ConvertResponse,
  LeadStatus, LeadSource
} from '../../shared/models/lead.models';

interface ApiResponse<T> { success: boolean; data: T; message: string; }
interface PageResponse<T> { content: T[]; totalElements: number; totalPages: number; number: number; size: number; }

@Injectable({ providedIn: 'root' })
export class LeadService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/leads`;

  getAll(page = 0, size = 20, status?: LeadStatus, source?: LeadSource, search?: string):
      Observable<PageResponse<LeadSummary>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);
    if (status) params = params.set('status', status);
    if (source) params = params.set('source', source);
    if (search) params = params.set('search', search);
    return this.http.get<ApiResponse<PageResponse<LeadSummary>>>(this.base, { params })
      .pipe(map(r => r.data));
  }

  getById(id: number): Observable<Lead> {
    return this.http.get<ApiResponse<Lead>>(`${this.base}/${id}`)
      .pipe(map(r => r.data));
  }

  getStats(): Observable<LeadStats> {
    return this.http.get<ApiResponse<LeadStats>>(`${this.base}/stats`)
      .pipe(map(r => r.data));
  }

  create(req: any): Observable<Lead> {
    return this.http.post<ApiResponse<Lead>>(this.base, req)
      .pipe(map(r => r.data));
  }

  updateStatus(id: number, status: LeadStatus, notes?: string): Observable<Lead> {
    return this.http.patch<ApiResponse<Lead>>(`${this.base}/${id}/status`, { status, notes })
      .pipe(map(r => r.data));
  }

  assign(id: number, assignedToId: number | null): Observable<Lead> {
    return this.http.patch<ApiResponse<Lead>>(`${this.base}/${id}/assign`, { assignedToId })
      .pipe(map(r => r.data));
  }

  addFollowUp(id: number, req: any): Observable<LeadFollowUp> {
    return this.http.post<ApiResponse<LeadFollowUp>>(`${this.base}/${id}/follow-up`, req)
      .pipe(map(r => r.data));
  }

  convertToBooking(id: number): Observable<ConvertResponse> {
    return this.http.post<ApiResponse<ConvertResponse>>(`${this.base}/${id}/convert`, {})
      .pipe(map(r => r.data));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<any>(`${this.base}/${id}`).pipe(map(() => void 0));
  }
}
