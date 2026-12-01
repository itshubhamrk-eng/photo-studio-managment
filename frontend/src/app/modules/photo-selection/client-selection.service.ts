import { Injectable } from '@angular/core';
import { HttpBackend, HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../shared/models/api.models';
import {
  ClientGallery, SelectionPublicInfo, ToggleResult
} from '../../shared/models/photo-selection.models';

/**
 * API client for the public photo-selection page. Built on HttpBackend so the app's
 * interceptors (staff Bearer token, staff-oriented error toasts, global loading bar)
 * never run for clients — the page shows its own friendly messages instead.
 */
@Injectable({ providedIn: 'root' })
export class ClientSelectionService {
  private http: HttpClient;
  private base = `${environment.apiUrl}/public/selection`;

  constructor(backend: HttpBackend) {
    this.http = new HttpClient(backend);
  }

  // Token is kept per link so one device can hold selections for several events.
  getToken(key: string): string | null {
    try { return localStorage.getItem(this.tokenKey(key)); } catch { return null; }
  }

  setToken(key: string, token: string): void {
    try { localStorage.setItem(this.tokenKey(key), token); } catch { /* private mode: token lives in memory only */ }
  }

  clearToken(key: string): void {
    try { localStorage.removeItem(this.tokenKey(key)); } catch { /* ignore */ }
  }

  info(key: string): Observable<SelectionPublicInfo> {
    return this.http.get<ApiResponse<SelectionPublicInfo>>(`${this.base}/${enc(key)}`).pipe(map(r => r.data));
  }

  verify(key: string, pin: string): Observable<string> {
    return this.http.post<ApiResponse<{ token: string }>>(`${this.base}/${enc(key)}/verify`, { pin })
      .pipe(map(r => r.data.token));
  }

  gallery(key: string, token: string): Observable<ClientGallery> {
    return this.http.get<ApiResponse<ClientGallery>>(`${this.base}/${enc(key)}/gallery`, { headers: hdr(token) })
      .pipe(map(r => r.data));
  }

  toggle(key: string, token: string, photoId: number, selected: boolean): Observable<ToggleResult> {
    return this.http.put<ApiResponse<ToggleResult>>(
      `${this.base}/${enc(key)}/photos/${photoId}/select`, { selected }, { headers: hdr(token) }
    ).pipe(map(r => r.data));
  }

  comment(key: string, token: string, photoId: number, comment: string): Observable<void> {
    return this.http.put<ApiResponse<void>>(
      `${this.base}/${enc(key)}/photos/${photoId}/comment`, { comment }, { headers: hdr(token) }
    ).pipe(map(() => undefined));
  }

  submit(key: string, token: string): Observable<ClientGallery> {
    return this.http.post<ApiResponse<ClientGallery>>(`${this.base}/${enc(key)}/submit`, {}, { headers: hdr(token) })
      .pipe(map(r => r.data));
  }

  private tokenKey(key: string): string { return `photo_selection_${key}`; }
}

function enc(s: string): string { return encodeURIComponent(s); }

function hdr(token: string): HttpHeaders { return new HttpHeaders({ 'X-Selection-Token': token }); }
