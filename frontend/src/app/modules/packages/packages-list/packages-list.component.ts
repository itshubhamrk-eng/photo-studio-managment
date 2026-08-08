import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';
import { PhotographyPackage } from '../../../shared/models/package.models';
import { EventType } from '../../../shared/models/order.models';
import { HumanizePipe } from '../../../shared/pipes/humanize.pipe';

@Component({
  selector: 'app-packages-list',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, FormsModule, MatIconModule, HumanizePipe],
  template: `
    <div class="page-wrapper">

      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">Packages</h1>
          <p class="page-subtitle">{{ totalElements }} photography packages for this studio</p>
        </div>
        <button class="btn-primary" (click)="openNew()">
          <mat-icon>add_box</mat-icon> Add Package
        </button>
      </div>

      <div class="toolbar animate-fade-up">
        <div class="search-wrap">
          <mat-icon class="search-ic">search</mat-icon>
          <input class="search-input" [formControl]="searchCtrl" placeholder="Search packages by name…">
        </div>
        @if (searchCtrl.value) {
          <button class="btn-ghost btn-sm" (click)="searchCtrl.setValue('')">
            <mat-icon>close</mat-icon> Clear
          </button>
        }
      </div>

      @if (loading) {
        <div class="pkg-grid animate-fade-up">
          @for (s of skeletons; track s) {
            <div class="card pkg-card">
              <div class="row-skeleton" style="width:36px;height:36px;border-radius:var(--r-md);margin-bottom:10px"></div>
              <div class="row-skeleton" style="width:70%;height:16px;margin-bottom:8px"></div>
              <div class="row-skeleton" style="width:40%;height:12px;margin-bottom:16px"></div>
              <div class="row-skeleton" style="width:100%;height:12px"></div>
            </div>
          }
        </div>
      }

      @else if (packages.length === 0) {
        <div class="empty-state animate-fade-up">
          <div class="empty-icon"><mat-icon>card_giftcard</mat-icon></div>
          <h3>No packages found</h3>
          <p>{{ searchCtrl.value ? 'Try a different search term.' : 'Create your first photography package to speed up order booking.' }}</p>
          @if (!searchCtrl.value) {
            <button class="btn-primary" style="margin-top:12px" (click)="openNew()">
              <mat-icon>add_box</mat-icon> Add Package
            </button>
          }
        </div>
      }

      @else {
        <div class="pkg-grid animate-fade-up">
          @for (p of packages; track p.id) {
            <div class="card card-3d pkg-card" [style.--pkg-c1]="color(p).c1" [style.--pkg-c2]="color(p).c2" [style.--pkg-tint]="color(p).tint">
              <div class="pkg-accent"></div>
              <div class="pkg-card-top">
                <div class="pkg-icon">
                  <mat-icon>{{ icon(p) }}</mat-icon>
                </div>
                <button class="badge" [class.badge-green]="p.active" [class.badge-gray]="!p.active"
                        (click)="toggleActive(p)" [title]="p.active ? 'Deactivate' : 'Activate'">
                  {{ p.active ? 'Active' : 'Inactive' }}
                </button>
              </div>

              <a [routerLink]="[p.id, 'edit']" class="pkg-name">{{ p.name }}</a>
              <div class="pkg-sub-row">
                <span class="pkg-chip">{{ p.eventType ? (p.eventType | humanize) : 'Any event' }}</span>
                @if (p.durationLabel) { <span class="pkg-sub">{{ p.durationLabel }}</span> }
              </div>

              @if (p.description) {
                <p class="pkg-desc">{{ p.description }}</p>
              }

              @if (p.deliverables) {
                <div class="pkg-deliverables">
                  <mat-icon>inventory_2</mat-icon>
                  <span>{{ p.deliverables }}</span>
                </div>
              }

              <div class="pkg-price-row">
                <div class="pkg-price-box price">
                  <div class="pkg-price-label">Price</div>
                  <div class="pkg-price">₹{{ p.price | number }}</div>
                </div>
                <div class="pkg-price-box advance">
                  <div class="pkg-price-label">Advance</div>
                  <div class="pkg-price">{{ p.advanceAmount ? '₹' + (p.advanceAmount | number) : '—' }}</div>
                </div>
              </div>

              <div class="pkg-card-actions">
                <a [routerLink]="[p.id, 'edit']" class="icon-action" title="Edit">
                  <mat-icon>edit</mat-icon>
                </a>
                <button class="icon-action danger" (click)="delete(p)" title="Delete">
                  <mat-icon>delete_outline</mat-icon>
                </button>
              </div>
            </div>
          }
        </div>

        @if (totalPages > 1) {
          <div class="table-footer">
            <span class="pg-info">
              Showing {{ page * pageSize + 1 }}–{{ min((page + 1) * pageSize, totalElements) }} of {{ totalElements }}
            </span>
            <div class="pagination">
              <button class="pg-btn" (click)="onPage(page - 1)" [disabled]="page === 0">
                <mat-icon>chevron_left</mat-icon>
              </button>
              @for (p of pageRange; track p) {
                <button class="pg-btn" [class.active]="p === page" (click)="onPage(p)">{{ p + 1 }}</button>
              }
              <button class="pg-btn" (click)="onPage(page + 1)" [disabled]="page === totalPages - 1">
                <mat-icon>chevron_right</mat-icon>
              </button>
            </div>
          </div>
        }
      }

    </div>

    <!-- New Package Modal -->
    @if (showNewForm) {
      <div class="modal-overlay" (click)="showNewForm=false">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Add New Package</h3>
            <button class="icon-action" (click)="showNewForm=false"><mat-icon>close</mat-icon></button>
          </div>
          <div class="modal-body">
            <div class="form-row">
              <div class="form-group">
                <label>Package Name *</label>
                <input class="form-control" [(ngModel)]="newPackage.name" placeholder="e.g. Premium Wedding">
              </div>
              <div class="form-group">
                <label>Event Type</label>
                <select class="form-control" [(ngModel)]="newPackage.eventType">
                  <option [ngValue]="null">Any</option>
                  @for (t of eventTypes; track t) {
                    <option [ngValue]="t">{{ t | humanize }}</option>
                  }
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Price (₹) *</label>
                <input class="form-control" [(ngModel)]="newPackage.price" type="number" min="0" placeholder="Amount">
              </div>
              <div class="form-group">
                <label>Suggested Advance (₹)</label>
                <input class="form-control" [(ngModel)]="newPackage.advanceAmount" type="number" min="0" placeholder="Amount">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Duration</label>
                <input class="form-control" [(ngModel)]="newPackage.durationLabel" placeholder="e.g. Full Day, 8 Hours">
              </div>
              <div class="form-group">
                <label>Status</label>
                <select class="form-control" [(ngModel)]="newPackage.active">
                  <option [ngValue]="true">Active</option>
                  <option [ngValue]="false">Inactive</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label>Deliverables</label>
              <textarea class="form-control" rows="3" [(ngModel)]="newPackage.deliverables"
                placeholder="e.g. 500 edited photos, 1 premium album, USB delivery"></textarea>
            </div>
            <div class="form-group">
              <label>Description</label>
              <textarea class="form-control" rows="3" [(ngModel)]="newPackage.description" placeholder="Notes about this package..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn-secondary" (click)="showNewForm=false">Cancel</button>
            <button class="btn-primary" (click)="createPackage()" [disabled]="saving || !newPackage.name || !newPackage.price">
              {{ saving ? 'Saving…' : 'Create Package' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .toolbar { display: flex; align-items: center; gap: 10px; margin-bottom: var(--sp-3); }
    .search-wrap { position: relative; flex: 1; max-width: 400px; }
    .search-ic { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); font-size: 18px; color: var(--c-text-3); pointer-events: none; }
    .search-input { width: 100%; padding: 8px 12px 8px 38px; background: var(--c-surface); border: 1.5px solid var(--c-border); border-radius: var(--r-lg); font-size: 13px; color: var(--c-text); outline: none; font-family: 'Plus Jakarta Sans', sans-serif; box-sizing: border-box; transition: border-color var(--t-fast); &:focus { border-color: var(--brand); box-shadow: 0 0 0 3px var(--brand-alpha); } }

    .pkg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: var(--sp-3); margin-bottom: var(--sp-3); }
    .pkg-card { display: flex; flex-direction: column; padding: var(--card-pad); position: relative; overflow: hidden; }

    .pkg-accent { position: absolute; top: 0; left: 0; right: 0; height: 5px; background: linear-gradient(90deg, var(--pkg-c1, #6366f1), var(--pkg-c2, #8b5cf6)); }

    .pkg-card-top { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 12px; margin-top: 4px; }
    .pkg-icon { width: 38px; height: 38px; border-radius: var(--r-md); display: flex; align-items: center; justify-content: center; color: white; background: linear-gradient(135deg, var(--pkg-c1, #6366f1), var(--pkg-c2, #8b5cf6)); box-shadow: 0 4px 10px -2px var(--pkg-c1, #6366f1); flex-shrink: 0; mat-icon { font-size: 19px; width: 19px; height: 19px; } }

    .pkg-name { font-weight: 700; font-size: 15px; color: var(--c-text); text-decoration: none; &:hover { color: var(--brand); text-decoration: underline; } }
    .pkg-sub-row { display: flex; align-items: center; gap: 8px; margin-top: 6px; flex-wrap: wrap; }
    .pkg-chip { font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 100px; color: var(--pkg-c2, #6366f1); background: var(--pkg-tint, rgba(99,102,241,0.12)); }
    .pkg-sub { font-size: 12.5px; color: var(--c-text-3); }

    .pkg-desc { font-size: 12.5px; color: var(--c-text-2); line-height: 1.5; margin: 10px 0 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

    .pkg-deliverables { display: flex; align-items: flex-start; gap: 6px; font-size: 12px; color: var(--pkg-c2, var(--c-text-3)); margin-top: 8px; mat-icon { font-size: 15px; width: 15px; height: 15px; flex-shrink: 0; margin-top: 1px; } span { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; color: var(--c-text-3); } }

    .pkg-price-row { display: flex; gap: 10px; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--c-border); }
    .pkg-price-box { flex: 1; border-radius: var(--r-md); padding: 8px 10px; &.price { background: rgba(16,185,129,0.10); } &.advance { background: rgba(59,130,246,0.10); } }
    .pkg-price-label { font-size: 10.5px; font-weight: 700; color: var(--c-text-3); text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 2px; }
    .pkg-price-box.price .pkg-price { color: #059669; }
    .pkg-price-box.advance .pkg-price { color: #2563eb; }
    .pkg-price { font-family: monospace; font-size: 14px; font-weight: 700; color: var(--c-text); }

    .pkg-card-actions { display: flex; gap: 4px; justify-content: flex-end; margin-top: 14px; }

    .badge { cursor: pointer; border: none; }
    .badge-gray { background: var(--c-surface-2); color: var(--c-text-3); }

    .icon-action { width: 30px; height: 30px; border-radius: var(--r-md); background: transparent; border: none; display: flex; align-items: center; justify-content: center; cursor: pointer; color: var(--c-text-3); text-decoration: none; transition: all var(--t-fast); mat-icon { font-size: 16px; width: 16px; height: 16px; } &:hover { background: var(--c-surface-2); color: var(--brand); } &.danger:hover { background: rgba(239,68,68,0.08); color: var(--danger); } }

    .row-skeleton { border-radius: 4px; background: var(--c-border); animation: shimmer 1.5s infinite; }
    @keyframes shimmer { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }

    .table-footer { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border: 1px solid var(--c-border); border-radius: var(--card-radius); background: var(--c-surface-2); }
    .pg-info { font-size: 12.5px; color: var(--c-text-2); }
    .pagination { display: flex; gap: 4px; }
    .pg-btn { min-width: 32px; height: 32px; border-radius: var(--r-md); border: 1px solid var(--c-border); background: var(--c-surface); cursor: pointer; font-size: 13px; font-weight: 600; color: var(--c-text-2); display: flex; align-items: center; justify-content: center; padding: 0 6px; transition: all var(--t-fast); mat-icon { font-size: 18px; } &:hover:not(:disabled) { border-color: var(--brand); color: var(--brand); background: var(--brand-alpha); } &.active { background: var(--brand); color: white; border-color: var(--brand); } &:disabled { opacity: 0.3; cursor: not-allowed; } }

    /* New Package Modal */
    .modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:1000; display:flex; align-items:center; justify-content:center; padding:var(--sp-4); }
    .modal-panel { background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); width:100%; max-width:620px; max-height:90vh; overflow-y:auto; }
    .modal-header { display:flex; align-items:center; justify-content:space-between; padding:var(--sp-3) var(--sp-4); border-bottom:1px solid var(--c-border); h3 { font-size:16px; font-weight:700; margin:0; } }
    .modal-body { padding:var(--sp-4); display:flex; flex-direction:column; gap:var(--sp-3); }
    .modal-footer { display:flex; justify-content:flex-end; gap:var(--sp-2); padding:var(--sp-3) var(--sp-4); border-top:1px solid var(--c-border); }
    .form-row { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-3); }
    .form-group { display:flex; flex-direction:column; gap:6px; label { font-size:12px; font-weight:700; color:var(--c-text-2); text-transform:uppercase; letter-spacing:0.5px; } }
    .form-control { padding:9px 12px; border:1px solid var(--c-border); border-radius:var(--r-md); background:var(--c-surface-2); color:var(--c-text); font-size:13px; outline:none; width:100%; box-sizing:border-box; transition:border-color var(--t-fast); &:focus { border-color:var(--brand); } }
    textarea.form-control { resize:vertical; }
    @media (max-width: 600px) {
      .form-row { grid-template-columns: 1fr; }
    }
  `]
})
export class PackagesListComponent implements OnInit {
  packages: PhotographyPackage[] = [];
  totalElements = 0;
  totalPages = 1;
  page = 0;
  pageSize = 20;
  loading = true;
  skeletons = Array(8).fill(0);
  searchCtrl = new FormControl('');

  showNewForm = false;
  saving = false;
  newPackage: any = { active: true };
  eventTypes: EventType[] = ['WEDDING', 'ENGAGEMENT', 'PRE_WEDDING', 'BIRTHDAY', 'MATERNITY', 'CORPORATE', 'PORTRAIT', 'OTHER'];

  constructor(private api: ApiService, private toastr: ToastrService) {}

  ngOnInit() {
    this.load();
    this.searchCtrl.valueChanges.pipe(debounceTime(400), distinctUntilChanged())
      .subscribe(() => { this.page = 0; this.load(); });
  }

  load() {
    this.loading = true;
    this.api.getPackages({ page: this.page, size: this.pageSize, search: this.searchCtrl.value || '' })
      .subscribe(r => {
        this.packages = r.content;
        this.totalElements = r.totalElements;
        this.totalPages = r.totalPages;
        this.loading = false;
      });
  }

  onPage(p: number) { this.page = p; this.load(); }
  get pageRange() { return Array.from({ length: Math.min(this.totalPages, 5) }, (_, i) => i); }
  min(a: number, b: number) { return Math.min(a, b); }

  private palette: Record<string, { c1: string; c2: string; tint: string; icon: string }> = {
    WEDDING:     { c1: '#ec4899', c2: '#f43f5e', tint: 'rgba(236,72,153,0.12)', icon: 'favorite' },
    ENGAGEMENT:  { c1: '#a855f7', c2: '#d946ef', tint: 'rgba(168,85,247,0.12)', icon: 'diamond' },
    PRE_WEDDING: { c1: '#f472b6', c2: '#c026d3', tint: 'rgba(244,114,182,0.12)', icon: 'camera' },
    BIRTHDAY:    { c1: '#f59e0b', c2: '#f97316', tint: 'rgba(245,158,11,0.14)', icon: 'cake' },
    MATERNITY:   { c1: '#14b8a6', c2: '#06b6d4', tint: 'rgba(20,184,166,0.12)', icon: 'child_care' },
    CORPORATE:   { c1: '#3b82f6', c2: '#2563eb', tint: 'rgba(59,130,246,0.12)', icon: 'business_center' },
    PORTRAIT:    { c1: '#6366f1', c2: '#8b5cf6', tint: 'rgba(99,102,241,0.12)', icon: 'portrait' },
    OTHER:       { c1: '#64748b', c2: '#94a3b8', tint: 'rgba(100,116,139,0.12)', icon: 'photo_camera' },
  };
  private anyColor = { c1: '#0d9488', c2: '#0ea5e9', tint: 'rgba(13,148,136,0.12)', icon: 'card_giftcard' };

  color(p: PhotographyPackage) {
    return p.eventType ? (this.palette[p.eventType] ?? this.anyColor) : this.anyColor;
  }
  icon(p: PhotographyPackage) {
    return this.color(p).icon;
  }

  toggleActive(p: PhotographyPackage) {
    this.api.updatePackage(p.id, { active: !p.active }).subscribe(() => {
      this.toastr.success(`Package ${p.active ? 'deactivated' : 'activated'}`);
      this.load();
    });
  }

  delete(p: PhotographyPackage) {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    this.api.deletePackage(p.id).subscribe(() => {
      this.toastr.success('Package deleted');
      this.load();
    });
  }

  openNew() {
    this.newPackage = { active: true };
    this.showNewForm = true;
  }

  createPackage() {
    if (!this.newPackage.name || !this.newPackage.price) return;
    this.saving = true;
    this.api.createPackage(this.newPackage).subscribe({
      next: () => {
        this.toastr.success('Package created successfully');
        this.showNewForm = false;
        this.saving = false;
        this.page = 0;
        this.load();
      },
      error: () => { this.saving = false; }
    });
  }
}
