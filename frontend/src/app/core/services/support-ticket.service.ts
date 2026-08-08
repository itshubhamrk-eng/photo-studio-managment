import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
  TicketSummary, TicketDetail, TicketStats, TicketReply, TicketAttachment,
  CreateTicketRequest, UpdateStatusRequest, AssignTicketRequest, ReplyRequest,
  TicketCategory, TicketPriority, TicketStatus
} from '../../shared/models/ticket.models';

interface ApiResponse<T> { success: boolean; message?: string; data: T; }
interface PageResponse<T> { content: T[]; totalElements: number; totalPages: number; number: number; size: number; }

@Injectable({ providedIn: 'root' })
export class SupportTicketService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/support-tickets`;

  getAll(params: {
    page?: number; size?: number;
    status?: TicketStatus | null; priority?: TicketPriority | null;
    category?: TicketCategory | null; studioId?: number | null;
  } = {}): Observable<PageResponse<TicketSummary>> {
    let p = new HttpParams()
      .set('page',  (params.page  ?? 0).toString())
      .set('size',  (params.size  ?? 20).toString());
    if (params.status)   p = p.set('status',   params.status);
    if (params.priority) p = p.set('priority', params.priority);
    if (params.category) p = p.set('category', params.category);
    if (params.studioId) p = p.set('studioId', params.studioId.toString());
    return this.http.get<ApiResponse<PageResponse<TicketSummary>>>(this.base, { params: p })
      .pipe(map(r => r.data));
  }

  getStats(): Observable<TicketStats> {
    return this.http.get<ApiResponse<TicketStats>>(`${this.base}/stats`)
      .pipe(map(r => r.data));
  }

  getById(id: number): Observable<TicketDetail> {
    return this.http.get<ApiResponse<TicketDetail>>(`${this.base}/${id}`)
      .pipe(map(r => r.data));
  }

  create(req: CreateTicketRequest): Observable<TicketDetail> {
    return this.http.post<ApiResponse<TicketDetail>>(this.base, req)
      .pipe(map(r => r.data));
  }

  updateStatus(id: number, req: UpdateStatusRequest): Observable<TicketDetail> {
    return this.http.put<ApiResponse<TicketDetail>>(`${this.base}/${id}/status`, req)
      .pipe(map(r => r.data));
  }

  assign(id: number, req: AssignTicketRequest): Observable<TicketDetail> {
    return this.http.put<ApiResponse<TicketDetail>>(`${this.base}/${id}/assign`, req)
      .pipe(map(r => r.data));
  }

  addReply(id: number, req: ReplyRequest): Observable<TicketReply> {
    return this.http.post<ApiResponse<TicketReply>>(`${this.base}/${id}/replies`, req)
      .pipe(map(r => r.data));
  }

  close(id: number): Observable<TicketDetail> {
    return this.http.post<ApiResponse<TicketDetail>>(`${this.base}/${id}/close`, {})
      .pipe(map(r => r.data));
  }

  reopen(id: number): Observable<TicketDetail> {
    return this.http.post<ApiResponse<TicketDetail>>(`${this.base}/${id}/reopen`, {})
      .pipe(map(r => r.data));
  }

  uploadAttachment(ticketId: number, replyId: number, file: File): Observable<TicketAttachment> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<ApiResponse<TicketAttachment>>(
      `${this.base}/${ticketId}/attachments?replyId=${replyId}`, form
    ).pipe(map(r => r.data));
  }
}
