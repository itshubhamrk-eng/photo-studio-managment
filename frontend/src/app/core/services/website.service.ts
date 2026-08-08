import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { WebsiteConfig, PublicWebsite } from '../../shared/models/lead.models';

interface ApiResponse<T> { success: boolean; data: T; message: string; }

@Injectable({ providedIn: 'root' })
export class WebsiteService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/website`;
  private publicBase = `${environment.apiUrl}/public/website`;

  get(): Observable<WebsiteConfig> {
    return this.http.get<ApiResponse<WebsiteConfig>>(this.base)
      .pipe(map(r => r.data));
  }

  save(req: Partial<WebsiteConfig>): Observable<WebsiteConfig> {
    return this.http.post<ApiResponse<WebsiteConfig>>(this.base, req)
      .pipe(map(r => r.data));
  }

  getPublic(slug: string): Observable<PublicWebsite> {
    return this.http.get<ApiResponse<PublicWebsite>>(`${this.publicBase}/${slug}`)
      .pipe(map(r => r.data));
  }

  submitInquiry(slug: string, req: any): Observable<any> {
    return this.http.post<ApiResponse<any>>(`${this.publicBase}/${slug}/inquiry`, req)
      .pipe(map(r => r.data));
  }
}
