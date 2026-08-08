import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';
import {
  Asset, AssetCategory, AssetStatus,
  ASSET_CATEGORY_LABELS, ASSET_STATUS_LABELS, ASSET_CONDITION_LABELS
} from '../../../shared/models/asset.models';

@Component({
  selector: 'app-asset-list',
  standalone: true,
  imports: [
    CommonModule, RouterLink, ReactiveFormsModule,
    MatIconModule, MatButtonModule, MatSelectModule, MatFormFieldModule, MatInputModule
  ],
  template: `
    <div class="page-container">

      <!-- Header -->
      <div class="page-header">
        <div>
          <h1 class="page-title">Assets</h1>
          <p class="page-subtitle">{{ totalElements }} total assets</p>
        </div>
        <div class="header-actions">
          <a routerLink="/assets/dashboard" mat-stroked-button>
            <mat-icon>dashboard</mat-icon> Dashboard
          </a>
          <a routerLink="/assets/assignments" mat-stroked-button>
            <mat-icon>assignment_ind</mat-icon> Assignments
          </a>
          <a routerLink="/assets/new" mat-flat-button color="primary">
            <mat-icon>add</mat-icon> Add Asset
          </a>
        </div>
      </div>

      <!-- Filters -->
      <div class="filter-bar">
        <mat-form-field appearance="outline" class="search-field">
          <mat-label>Search assets…</mat-label>
          <mat-icon matPrefix>search</mat-icon>
          <input matInput [formControl]="searchCtrl" placeholder="Name, code, brand…">
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field">
          <mat-label>Category</mat-label>
          <mat-select [formControl]="categoryCtrl">
            <mat-option value="">All Categories</mat-option>
            @for (cat of categories; track cat.value) {
              <mat-option [value]="cat.value">{{ cat.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field">
          <mat-label>Status</mat-label>
          <mat-select [formControl]="statusCtrl">
            <mat-option value="">All Status</mat-option>
            @for (st of statuses; track st.value) {
              <mat-option [value]="st.value">{{ st.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        @if (categoryCtrl.value || statusCtrl.value) {
          <button mat-stroked-button (click)="clearFilters()">
            <mat-icon>clear</mat-icon> Clear
          </button>
        }
      </div>

      <!-- Loading skeletons -->
      @if (loading) {
        <div class="asset-grid">
          @for (s of skeletons; track $index) {
            <div class="asset-card skeleton-card">
              <div class="skeleton-line" style="width:70%;height:14px;margin-bottom:8px"></div>
              <div class="skeleton-line" style="width:40%;height:12px;margin-bottom:16px"></div>
              <div class="skeleton-line" style="width:55%;height:11px"></div>
            </div>
          }
        </div>
      }

      <!-- Empty state -->
      @else if (assets.length === 0) {
        <div class="empty-state">
          <mat-icon class="empty-icon">inventory_2</mat-icon>
          <h3>No assets found</h3>
          <p>Add your first asset to start tracking studio equipment.</p>
          <a routerLink="/assets/new" mat-flat-button color="primary">
            <mat-icon>add</mat-icon> Add Asset
          </a>
        </div>
      }

      <!-- Asset grid -->
      @else {
        <div class="asset-grid">
          @for (asset of assets; track asset.id) {
            <div class="asset-card">
              <div class="asset-card-header">
                <div class="asset-category-badge">{{ categoryLabel(asset.category) }}</div>
                <span class="status-badge" [class]="'status-' + asset.assetStatus.toLowerCase().replace('_','-')">
                  {{ statusLabel(asset.assetStatus) }}
                </span>
              </div>
              <div class="asset-card-body">
                <div class="asset-code">{{ asset.assetCode }}</div>
                <h3 class="asset-name">{{ asset.assetName }}</h3>
                @if (asset.brand) {
                  <p class="asset-brand">{{ asset.brand }}{{ asset.model ? ' · ' + asset.model : '' }}</p>
                }
                <div class="asset-meta">
                  <span class="condition-badge" [class]="'condition-' + asset.assetCondition.toLowerCase()">
                    {{ conditionLabel(asset.assetCondition) }}
                  </span>
                  @if (asset.purchasePrice) {
                    <span class="asset-price">₹{{ asset.purchasePrice | number:'1.0-0' }}</span>
                  }
                </div>
              </div>
              <div class="asset-card-footer">
                <a [routerLink]="['/assets', asset.id]" mat-stroked-button class="btn-sm">
                  <mat-icon>open_in_new</mat-icon> View
                </a>
                <a [routerLink]="['/assets', asset.id, 'edit']" mat-icon-button>
                  <mat-icon>edit</mat-icon>
                </a>
                <button mat-icon-button (click)="confirmDelete(asset)" class="delete-btn">
                  <mat-icon>delete_outline</mat-icon>
                </button>
              </div>
            </div>
          }
        </div>

        <!-- Pagination -->
        @if (totalPages > 1) {
          <div class="pagination-bar">
            <button mat-stroked-button [disabled]="currentPage === 0" (click)="loadPage(currentPage - 1)">
              <mat-icon>chevron_left</mat-icon>
            </button>
            <span class="page-info">Page {{ currentPage + 1 }} of {{ totalPages }}</span>
            <button mat-stroked-button [disabled]="currentPage >= totalPages - 1" (click)="loadPage(currentPage + 1)">
              <mat-icon>chevron_right</mat-icon>
            </button>
          </div>
        }
      }

    </div>
  `,
  styles: [`
    .page-container { padding:var(--sp-4); max-width:1400px; margin:0 auto; }
    .page-header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:var(--sp-4); flex-wrap:wrap; gap:var(--sp-3); }
    .page-title { font-size:22px; font-weight:800; color:var(--c-text); margin:0 0 4px; }
    .page-subtitle { font-size:13px; color:var(--c-text-3); margin:0; }
    .header-actions { display:flex; gap:var(--sp-2); flex-wrap:wrap; }

    .filter-bar { display:flex; gap:var(--sp-2); flex-wrap:wrap; align-items:center; margin-bottom:var(--sp-4); }
    .search-field { flex:1; min-width:220px; max-width:400px; }
    .filter-field { min-width:160px; }

    .asset-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:var(--sp-3); }
    .asset-card { background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); overflow:hidden; display:flex; flex-direction:column; transition:box-shadow var(--t-fast),transform var(--t-fast); &:hover { box-shadow:var(--shadow-md); transform:translateY(-2px); } }
    .asset-card-header { display:flex; justify-content:space-between; align-items:center; padding:12px 14px 0; }
    .asset-category-badge { font-size:10px; font-weight:700; color:var(--brand); background:var(--brand-alpha); border-radius:var(--r-full); padding:3px 8px; text-transform:uppercase; letter-spacing:0.5px; }
    .asset-card-body { padding:10px 14px 12px; flex:1; }
    .asset-code { font-size:11px; font-weight:700; color:var(--c-text-3); letter-spacing:0.5px; margin-bottom:4px; }
    .asset-name { font-size:15px; font-weight:700; color:var(--c-text); margin:0 0 4px; }
    .asset-brand { font-size:12px; color:var(--c-text-2); margin:0 0 10px; }
    .asset-meta { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
    .asset-price { font-size:12px; font-weight:700; color:var(--c-text-2); }
    .asset-card-footer { display:flex; align-items:center; gap:4px; padding:8px 10px; border-top:1px solid var(--c-border); background:var(--c-surface-2); }
    .btn-sm { font-size:12px; height:30px; padding:0 10px; flex:1; }
    .delete-btn:hover { color:var(--danger); }

    .status-badge { font-size:10px; font-weight:700; padding:3px 8px; border-radius:var(--r-full); text-transform:uppercase; letter-spacing:0.4px; }
    .status-available   { background:rgba(16,185,129,0.12); color:#10b981; }
    .status-assigned    { background:rgba(59,130,246,0.12); color:#3b82f6; }
    .status-under-repair{ background:rgba(245,158,11,0.12); color:#f59e0b; }
    .status-lost        { background:rgba(239,68,68,0.12);  color:#ef4444; }
    .status-damaged     { background:rgba(239,68,68,0.12);  color:#ef4444; }
    .status-retired     { background:rgba(100,116,139,0.12);color:#64748b; }

    .condition-badge { font-size:10px; font-weight:600; padding:2px 7px; border-radius:var(--r-full); }
    .condition-excellent{ background:rgba(16,185,129,0.1); color:#10b981; }
    .condition-good     { background:rgba(59,130,246,0.1); color:#3b82f6; }
    .condition-average  { background:rgba(245,158,11,0.1); color:#f59e0b; }
    .condition-poor     { background:rgba(239,68,68,0.1);  color:#ef4444; }

    .empty-state { text-align:center; padding:80px var(--sp-4); .empty-icon { font-size:64px; width:64px; height:64px; color:var(--c-text-3); margin-bottom:var(--sp-3); } h3 { font-size:18px; font-weight:700; color:var(--c-text); margin:0 0 8px; } p { font-size:13px; color:var(--c-text-3); margin:0 0 var(--sp-4); } }
    .pagination-bar { display:flex; align-items:center; justify-content:center; gap:var(--sp-3); margin-top:var(--sp-4); }
    .page-info { font-size:13px; color:var(--c-text-2); font-weight:600; }
  `]
})
export class AssetListComponent implements OnInit {
  assets: Asset[] = [];
  totalElements = 0;
  totalPages = 0;
  currentPage = 0;
  loading = false;
  skeletons = Array(6).fill(0);

  searchCtrl   = new FormControl('');
  categoryCtrl = new FormControl<AssetCategory | ''>('');
  statusCtrl   = new FormControl<AssetStatus | ''>('');

  categories = Object.entries(ASSET_CATEGORY_LABELS).map(([value, label]) => ({ value, label }));
  statuses   = Object.entries(ASSET_STATUS_LABELS).map(([value, label]) => ({ value, label }));

  constructor(private api: ApiService, private toastr: ToastrService) {}

  ngOnInit() {
    this.load();

    this.searchCtrl.valueChanges.pipe(
      debounceTime(400),
      distinctUntilChanged()
    ).subscribe(() => this.load(0));

    this.categoryCtrl.valueChanges.subscribe(() => this.load(0));
    this.statusCtrl.valueChanges.subscribe(() => this.load(0));
  }

  load(page = this.currentPage) {
    this.loading = true;
    const params: any = { page, size: 20 };
    if (this.searchCtrl.value)   params['search']   = this.searchCtrl.value;
    if (this.categoryCtrl.value) params['category'] = this.categoryCtrl.value;
    if (this.statusCtrl.value)   params['status']   = this.statusCtrl.value;

    this.api.getAssets(params).subscribe({
      next: res => {
        this.assets        = res.content;
        this.totalElements = res.totalElements;
        this.totalPages    = res.totalPages;
        this.currentPage   = res.page;
        this.loading       = false;
      },
      error: () => { this.loading = false; }
    });
  }

  loadPage(page: number) { this.load(page); }

  clearFilters() {
    this.categoryCtrl.setValue('');
    this.statusCtrl.setValue('');
  }

  confirmDelete(asset: Asset) {
    if (!confirm(`Delete "${asset.assetName}"? This cannot be undone.`)) return;
    this.api.deleteAsset(asset.id).subscribe({
      next: () => { this.toastr.success('Asset deleted'); this.load(); },
      error: err => this.toastr.error(err.error?.message || 'Failed to delete')
    });
  }

  categoryLabel(c: AssetCategory)  { return ASSET_CATEGORY_LABELS[c] ?? c; }
  statusLabel(s: AssetStatus)       { return ASSET_STATUS_LABELS[s] ?? s; }
  conditionLabel(c: any)            { return ASSET_CONDITION_LABELS[c as keyof typeof ASSET_CONDITION_LABELS] ?? c; }
}
