import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../../core/services/api.service';
import { AuthService } from '../../../../core/services/auth.service';
import { StudioSummary, StudioStatus } from '../../../../shared/models/studio.models';
import { ImpersonationSession } from '../../../../shared/models/auth.models';

@Component({
  selector: 'app-studios-list',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="page-wrapper">

      <!-- Header -->
      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">Studios</h1>
          <p class="page-subtitle">{{ totalElements }} registered studios</p>
        </div>
        <a routerLink="/system-admin/studios/new" class="btn-primary">
          <mat-icon>add</mat-icon> Create Studio
        </a>
      </div>

      <!-- Filters -->
      <div class="filter-bar animate-fade-up">
        <div class="search-wrap">
          <mat-icon class="search-ic">search</mat-icon>
          <input aria-label="Search studios" class="search-input" [formControl]="searchCtrl" placeholder="Search studios…">
        </div>

        @for (f of statusFilters; track f.value) {
          <button class="filter-chip" [class.active]="activeFilter === f.value"
            (click)="setFilter(f.value)">
            {{ f.label }}
          </button>
        }
      </div>

      <!-- Loading -->
      @if (loading) {
        <div class="grid-3 stagger-children">
          @for (s of [1,2,3,4,5,6]; track s) {
            <div class="card" style="padding:var(--card-pad)">
              <div class="skeleton" style="height:48px;width:48px;border-radius:var(--r-lg);margin-bottom:16px"></div>
              <div class="skeleton" style="height:16px;width:60%;margin-bottom:8px"></div>
              <div class="skeleton" style="height:12px;width:40%"></div>
            </div>
          }
        </div>
      }

      <!-- Empty -->
      @else if (studios.length === 0) {
        <div class="empty-state animate-fade-up">
          <div class="empty-icon"><mat-icon>business</mat-icon></div>
          <h3>No studios yet</h3>
          <p>Create the first studio to get started.</p>
          <a routerLink="/system-admin/studios/new" class="btn-primary" style="margin-top:12px">
            <mat-icon>add</mat-icon> Create Studio
          </a>
        </div>
      }

      <!-- Grid -->
      @else {
        <div class="grid-3 stagger-children">
          @for (s of studios; track s.id) {
            <div class="studio-card animate-fade-up">
              <!-- Status accent -->
              <div class="sc-strip" [class]="'strip-' + s.status.toLowerCase()"></div>
              <div class="sc-body">
                <div class="sc-top">
                  <div class="sc-avatar">
                    {{ s.studioName.charAt(0).toUpperCase() }}
                  </div>
                  <div class="sc-info">
                    <div class="sc-name truncate">{{ s.studioName }}</div>
                    <div class="sc-owner">{{ s.ownerName }}</div>
                  </div>
                  <span class="badge" [class]="statusBadge(s.status)">
                    {{ s.status | titlecase }}
                  </span>
                </div>

                <div class="sc-meta">
                  <div class="sc-meta-row">
                    <mat-icon>email</mat-icon> {{ s.email }}
                  </div>
                  <div class="sc-meta-row">
                    <mat-icon>location_on</mat-icon> {{ s.city || '—' }}
                  </div>
                  <div class="sc-meta-row">
                    <mat-icon>workspace_premium</mat-icon> {{ s.subscriptionPlan | titlecase }}
                  </div>
                </div>

                <div class="sc-stats">
                  <div class="sc-stat">
                    <span class="sc-stat-val">{{ s.totalOrders }}</span>
                    <span class="sc-stat-lbl">Orders</span>
                  </div>
                  <div class="sc-stat">
                    <span class="sc-stat-val">{{ s.totalEmployees }}</span>
                    <span class="sc-stat-lbl">Employees</span>
                  </div>
                  <div class="sc-stat">
                    <span class="sc-stat-val">{{ s.createdAt | date:'MMM y' }}</span>
                    <span class="sc-stat-lbl">Since</span>
                  </div>
                </div>

                <div class="sc-actions">
                  <a [routerLink]="['/system-admin/studios', s.id]" class="btn-ghost btn-sm">
                    <mat-icon>open_in_new</mat-icon> View
                  </a>
                  <a [routerLink]="['/system-admin/studios', s.id, 'edit']" class="btn-secondary btn-sm">
                    <mat-icon>edit</mat-icon> Edit
                  </a>
                  <button class="btn-sm"
                    [class]="s.status === 'ACTIVE' ? 'btn-danger' : 'btn-primary'"
                    (click)="toggleStatus(s)">
                    <mat-icon>{{ s.status === 'ACTIVE' ? 'block' : 'check_circle' }}</mat-icon>
                    {{ s.status === 'ACTIVE' ? 'Suspend' : 'Activate' }}
                  </button>
                  <button class="btn-sm btn-impersonate"
                    [disabled]="s.status !== 'ACTIVE' || impersonatingId === s.id"
                    (click)="loginAsStudio(s)"
                    title="Login as this studio's admin">
                    <mat-icon>manage_accounts</mat-icon>
                    {{ impersonatingId === s.id ? 'Logging in…' : 'Login As Studio' }}
                  </button>
                </div>
              </div>
            </div>
          }
        </div>

        @if (totalPages > 1) {
          <div class="pagination">
            <button class="pg-btn" (click)="onPage(page-1)" [disabled]="page===0" aria-label="Previous">
              <mat-icon>chevron_left</mat-icon>
            </button>
            @for (p of pageRange; track p) {
              <button class="pg-btn" [class.active]="p===page" (click)="onPage(p)">{{ p+1 }}</button>
            }
            <button class="pg-btn" (click)="onPage(page+1)" [disabled]="page===totalPages-1" aria-label="Next">
              <mat-icon>chevron_right</mat-icon>
            </button>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    /* Studio card */
    .studio-card { background: var(--c-surface); border: 1px solid var(--c-border); border-radius: var(--card-radius); overflow: hidden; display: flex; flex-direction: column; transition: all var(--t-base); &:hover { box-shadow: var(--shadow-lg); transform: translateY(-3px); border-color: var(--c-border-2); } }
    .sc-strip { height: 4px; flex-shrink: 0; }
    .strip-active    { background: var(--grad-green); }
    .strip-suspended { background: var(--grad-rose); }
    .strip-inactive  { background: linear-gradient(135deg,#64748b,#94a3b8); }
    .sc-body { padding: var(--card-pad); display: flex; flex-direction: column; gap: var(--sp-2); flex: 1; }
    .sc-top  { display: flex; align-items: center; gap: 10px; }
    .sc-avatar { width: 44px; height: 44px; border-radius: var(--r-lg); background: var(--grad-brand); color: white; font-size: 18px; font-weight: 800; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .sc-info { flex: 1; min-width: 0; }
    .sc-name  { font-size: 15px; font-weight: 700; color: var(--c-text); }
    .sc-owner { font-size: 12px; color: var(--c-text-2); margin-top: 1px; }
    .sc-meta  { display: flex; flex-direction: column; gap: 5px; }
    .sc-meta-row { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--c-text-2); mat-icon { font-size: 14px; width: 14px; height: 14px; color: var(--c-text-3); flex-shrink: 0; } }
    .sc-stats { display: flex; gap: 0; padding: 12px 0; border-top: 1px solid var(--c-border); border-bottom: 1px solid var(--c-border); }
    .sc-stat  { flex: 1; text-align: center; }
    .sc-stat-val { display: block; font-size: 16px; font-weight: 800; color: var(--c-text); letter-spacing: -0.3px; }
    .sc-stat-lbl { display: block; font-size: 10px; color: var(--c-text-3); font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px; }
    .sc-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: auto; }
    .btn-impersonate { background: linear-gradient(135deg,#f59e0b,#f97316); color: white; border: none; border-radius: var(--r-lg); padding: 6px 12px; font-family: 'Plus Jakarta Sans',sans-serif; font-size: 12px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 4px; transition: all var(--t-fast); mat-icon { font-size: 15px; } &:hover:not(:disabled) { opacity: 0.85; transform: translateY(-1px); } &:disabled { opacity: 0.4; cursor: not-allowed; } }
  `]
})
export class StudiosListComponent implements OnInit {
  studios: StudioSummary[] = [];
  totalElements = 0; totalPages = 1; page = 0;
  loading = true;
  activeFilter: StudioStatus | '' = '';
  searchCtrl = new FormControl('');
  impersonatingId: number | null = null;

  statusFilters = [
    { value: '' as const,         label: 'All' },
    { value: 'ACTIVE' as const,   label: 'Active' },
    { value: 'SUSPENDED' as const,label: 'Suspended' },
    { value: 'INACTIVE' as const, label: 'Inactive' }
  ];

  constructor(
    private api: ApiService,
    private auth: AuthService,
    private router: Router,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.load();
    this.searchCtrl.valueChanges.pipe(debounceTime(400), distinctUntilChanged())
      .subscribe(() => { this.page = 0; this.load(); });
  }

  load() {
    this.loading = true;
    this.api.getStudios({
      page: this.page, size: 12,
      search: this.searchCtrl.value || undefined,
      status: this.activeFilter || undefined
    }).subscribe(r => {
      this.studios = r.content;
      this.totalElements = r.totalElements;
      this.totalPages = r.totalPages;
      this.loading = false;
    });
  }

  setFilter(f: StudioStatus | '') { this.activeFilter = f; this.page = 0; this.load(); }
  onPage(p: number) { this.page = p; this.load(); }
  get pageRange() { return Array.from({ length: Math.min(this.totalPages, 5) }, (_, i) => i); }

  toggleStatus(s: StudioSummary) {
    const next: StudioStatus = s.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const msg = next === 'SUSPENDED'
      ? `Suspend "${s.studioName}"? All users will be locked out.`
      : `Activate "${s.studioName}"?`;
    if (!confirm(msg)) return;
    this.api.updateStudioStatus(s.id, next).subscribe(() => {
      this.toastr.success(`Studio ${next === 'ACTIVE' ? 'activated' : 'suspended'}`);
      this.load();
    });
  }

  loginAsStudio(studio: StudioSummary): void {
    if (this.impersonatingId) return;
    this.impersonatingId = studio.id;

    this.api.impersonateStudio(studio.id).subscribe({
      next: (resp) => {
        const session: ImpersonationSession = {
          ...resp,
          originalSession: this.auth.currentUser()!
        };
        this.auth.startImpersonation(session);
        this.toastr.warning(`Logged in as ${studio.studioName}`, 'Impersonation Active');
        this.router.navigate(['/dashboard']);
        this.impersonatingId = null;
      },
      error: () => { this.impersonatingId = null; }
    });
  }

  statusBadge(status: StudioStatus): string {
    return { ACTIVE: 'badge badge-green', SUSPENDED: 'badge badge-red', INACTIVE: 'badge badge-gray' }[status] ?? 'badge';
  }
}
