import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';
import {
  Asset, AssetAssignment, AssetMaintenance,
  ASSET_CATEGORY_LABELS, ASSET_STATUS_LABELS, ASSET_CONDITION_LABELS, SERVICE_TYPE_LABELS
} from '../../../shared/models/asset.models';

@Component({
  selector: 'app-asset-detail',
  standalone: true,
  imports: [
    CommonModule, CurrencyPipe, DatePipe, RouterLink,
    MatIconModule, MatButtonModule, MatTabsModule
  ],
  template: `
    <div class="page-container">

      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <button mat-icon-button routerLink="/assets"><mat-icon>arrow_back</mat-icon></button>
          <div>
            @if (asset) {
              <div class="asset-code-chip">{{ asset.assetCode }}</div>
              <h1 class="page-title">{{ asset.assetName }}</h1>
              <p class="page-subtitle">{{ categoryLabel(asset.category) }}
                @if (asset.brand) { · {{ asset.brand }} }
                @if (asset.model) { {{ asset.model }} }
              </p>
            } @else {
              <div class="skeleton-line" style="width:200px;height:20px"></div>
            }
          </div>
        </div>
        @if (asset) {
          <div class="header-actions">
            <span class="status-badge" [class]="'status-' + asset.assetStatus.toLowerCase().replace('_','-')">
              {{ statusLabel(asset.assetStatus) }}
            </span>
            <a [routerLink]="['/assets', asset.id, 'edit']" mat-stroked-button>
              <mat-icon>edit</mat-icon> Edit
            </a>
          </div>
        }
      </div>

      @if (!asset && loading) {
        <div class="detail-skeleton">
          @for (s of skeletons; track $index) {
            <div class="skeleton-line" style="height:14px;margin-bottom:12px;width:70%"></div>
          }
        </div>
      }

      @if (asset) {
        <mat-tab-group animationDuration="200ms">

          <!-- Details Tab -->
          <mat-tab label="Details">
            <div class="tab-content">
              <div class="info-grid">

                <div class="info-card">
                  <h3 class="info-card-title">Asset Information</h3>
                  <div class="info-rows">
                    <div class="info-row">
                      <span class="info-label">Asset Code</span>
                      <span class="info-value mono">{{ asset.assetCode }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">Category</span>
                      <span class="info-value">{{ categoryLabel(asset.category) }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">Brand</span>
                      <span class="info-value">{{ asset.brand || '—' }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">Model</span>
                      <span class="info-value">{{ asset.model || '—' }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">Serial Number</span>
                      <span class="info-value mono">{{ asset.serialNumber || '—' }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">Condition</span>
                      <span class="info-value">
                        <span class="condition-badge" [class]="'condition-' + asset.assetCondition.toLowerCase()">
                          {{ conditionLabel(asset.assetCondition) }}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                <div class="info-card">
                  <h3 class="info-card-title">Purchase Details</h3>
                  <div class="info-rows">
                    <div class="info-row">
                      <span class="info-label">Purchase Date</span>
                      <span class="info-value">{{ asset.purchaseDate ? (asset.purchaseDate | date:'mediumDate') : '—' }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">Purchase Price</span>
                      <span class="info-value">{{ asset.purchasePrice ? (asset.purchasePrice | currency:'INR':'symbol':'1.0-0') : '—' }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">Vendor</span>
                      <span class="info-value">{{ asset.vendorName || '—' }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">Warranty Expiry</span>
                      <span class="info-value" [class.text-danger]="isWarrantyExpired(asset.warrantyExpiryDate)">
                        {{ asset.warrantyExpiryDate ? (asset.warrantyExpiryDate | date:'mediumDate') : '—' }}
                        @if (isWarrantyExpired(asset.warrantyExpiryDate)) { <span class="expired-tag">Expired</span> }
                      </span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">Added By</span>
                      <span class="info-value">{{ asset.createdBy || '—' }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">Added On</span>
                      <span class="info-value">{{ asset.createdAt | date:'mediumDate' }}</span>
                    </div>
                  </div>
                </div>

              </div>

              @if (asset.remarks) {
                <div class="remarks-card">
                  <h3 class="info-card-title">Remarks</h3>
                  <p class="remarks-text">{{ asset.remarks }}</p>
                </div>
              }

              <!-- QR Code section -->
              <div class="qr-section">
                <h3 class="info-card-title">QR Code</h3>
                <div class="qr-placeholder">
                  <mat-icon>qr_code_2</mat-icon>
                  <p>QR Code: <strong>{{ asset.qrCodeData }}</strong></p>
                  <p class="qr-hint">Use this code to identify and scan this asset during inventory audits.</p>
                </div>
              </div>

            </div>
          </mat-tab>

          <!-- Assignments Tab -->
          <mat-tab [label]="'Assignments (' + assignments.length + ')'">
            <div class="tab-content">
              <div class="tab-actions">
                @if (asset.assetStatus === 'AVAILABLE') {
                  <a routerLink="/assets/assignments" mat-flat-button color="primary">
                    <mat-icon>assignment_ind</mat-icon> Assign Asset
                  </a>
                }
              </div>
              @if (assignments.length === 0) {
                <div class="empty-tab">
                  <mat-icon>assignment_ind</mat-icon>
                  <p>No assignment history</p>
                </div>
              } @else {
                <div class="assignments-list">
                  @for (a of assignments; track a.id) {
                    <div class="assignment-row">
                      <div class="assignment-info">
                        <div class="assignment-employee">
                          <mat-icon>person</mat-icon>
                          {{ a.employeeName }}
                          <span class="employee-code">{{ a.employeeCode }}</span>
                        </div>
                        <div class="assignment-dates">
                          Assigned: {{ a.assignedDate | date:'mediumDate' }}
                          @if (a.actualReturnDate) { → Returned: {{ a.actualReturnDate | date:'mediumDate' }} }
                        </div>
                      </div>
                      <span class="assgn-status" [class]="'assgn-' + a.assignmentStatus.toLowerCase()">
                        {{ a.assignmentStatus }}
                      </span>
                    </div>
                  }
                </div>
              }
            </div>
          </mat-tab>

          <!-- Maintenance Tab -->
          <mat-tab [label]="'Maintenance (' + maintenanceRecords.length + ')'">
            <div class="tab-content">
              <div class="tab-actions">
                <a routerLink="/assets/maintenance" mat-flat-button color="primary">
                  <mat-icon>build</mat-icon> Log Maintenance
                </a>
              </div>
              @if (maintenanceRecords.length === 0) {
                <div class="empty-tab">
                  <mat-icon>build_circle</mat-icon>
                  <p>No maintenance records</p>
                </div>
              } @else {
                <div class="maintenance-list">
                  @for (m of maintenanceRecords; track m.id) {
                    <div class="maintenance-row">
                      <div class="maintenance-type-icon">
                        <mat-icon>{{ serviceIcon(m.serviceType) }}</mat-icon>
                      </div>
                      <div class="maintenance-info">
                        <div class="maintenance-type">{{ serviceTypeLabel(m.serviceType) }}</div>
                        <div class="maintenance-meta">
                          {{ m.serviceDate | date:'mediumDate' }}
                          @if (m.vendor) { · {{ m.vendor }} }
                        </div>
                        @if (m.notes) { <div class="maintenance-notes">{{ m.notes }}</div> }
                      </div>
                      @if (m.amount) {
                        <div class="maintenance-cost">{{ m.amount | currency:'INR':'symbol':'1.0-0' }}</div>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          </mat-tab>

        </mat-tab-group>
      }

    </div>
  `,
  styles: [`
    .page-container { padding:var(--sp-4); max-width:1000px; margin:0 auto; }
    .page-header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:var(--sp-4); flex-wrap:wrap; gap:var(--sp-3); }
    .header-left { display:flex; align-items:flex-start; gap:var(--sp-2); }
    .asset-code-chip { font-size:10px; font-weight:700; color:var(--brand); background:var(--brand-alpha); border-radius:var(--r-full); padding:3px 8px; display:inline-block; margin-bottom:4px; }
    .page-title { font-size:22px; font-weight:800; color:var(--c-text); margin:0 0 4px; }
    .page-subtitle { font-size:13px; color:var(--c-text-3); margin:0; }
    .header-actions { display:flex; gap:var(--sp-2); align-items:center; }

    .status-badge { font-size:11px; font-weight:700; padding:4px 10px; border-radius:var(--r-full); text-transform:uppercase; letter-spacing:0.4px; }
    .status-available   { background:rgba(16,185,129,0.12); color:#10b981; }
    .status-assigned    { background:rgba(59,130,246,0.12); color:#3b82f6; }
    .status-under-repair{ background:rgba(245,158,11,0.12); color:#f59e0b; }
    .status-lost, .status-damaged { background:rgba(239,68,68,0.12); color:#ef4444; }
    .status-retired     { background:rgba(100,116,139,0.12); color:#64748b; }

    .tab-content { padding:var(--sp-4) 0; }
    .tab-actions { display:flex; justify-content:flex-end; margin-bottom:var(--sp-3); }

    .info-grid { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-3); margin-bottom:var(--sp-3); }
    .info-card { background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); padding:var(--sp-4); }
    .info-card-title { font-size:13px; font-weight:700; color:var(--c-text); margin:0 0 var(--sp-3); padding-bottom:var(--sp-2); border-bottom:1px solid var(--c-border); }
    .info-rows { display:flex; flex-direction:column; gap:10px; }
    .info-row { display:flex; justify-content:space-between; gap:var(--sp-2); }
    .info-label { font-size:12px; color:var(--c-text-3); font-weight:500; }
    .info-value { font-size:13px; font-weight:600; color:var(--c-text); text-align:right; }
    .mono { font-family:monospace; }
    .text-danger { color:var(--danger); }
    .expired-tag { font-size:10px; background:rgba(239,68,68,0.12); color:#ef4444; padding:2px 6px; border-radius:var(--r-full); margin-left:4px; }

    .condition-badge { font-size:11px; font-weight:600; padding:2px 8px; border-radius:var(--r-full); }
    .condition-excellent{ background:rgba(16,185,129,0.1); color:#10b981; }
    .condition-good     { background:rgba(59,130,246,0.1); color:#3b82f6; }
    .condition-average  { background:rgba(245,158,11,0.1); color:#f59e0b; }
    .condition-poor     { background:rgba(239,68,68,0.1); color:#ef4444; }

    .remarks-card { background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); padding:var(--sp-4); margin-bottom:var(--sp-3); }
    .remarks-text { font-size:13px; color:var(--c-text-2); margin:0; white-space:pre-wrap; }

    .qr-section { background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); padding:var(--sp-4); }
    .qr-placeholder { display:flex; flex-direction:column; align-items:center; gap:8px; padding:var(--sp-3); mat-icon { font-size:64px; width:64px; height:64px; color:var(--c-text-3); } p { font-size:13px; color:var(--c-text-2); margin:0; } }
    .qr-hint { font-size:11px; color:var(--c-text-3); }

    .empty-tab { text-align:center; padding:48px 0; mat-icon { font-size:48px; width:48px; height:48px; color:var(--c-text-3); display:block; margin:0 auto var(--sp-2); } p { color:var(--c-text-3); font-size:14px; } }

    .assignments-list { display:flex; flex-direction:column; gap:var(--sp-2); }
    .assignment-row { display:flex; justify-content:space-between; align-items:center; background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-lg); padding:12px 16px; }
    .assignment-employee { display:flex; align-items:center; gap:6px; font-size:14px; font-weight:600; color:var(--c-text); mat-icon { font-size:16px; color:var(--c-text-3); } }
    .employee-code { font-size:11px; color:var(--c-text-3); font-weight:500; }
    .assignment-dates { font-size:12px; color:var(--c-text-3); margin-top:2px; }
    .assgn-status { font-size:10px; font-weight:700; padding:3px 8px; border-radius:var(--r-full); text-transform:uppercase; }
    .assgn-active   { background:rgba(59,130,246,0.12); color:#3b82f6; }
    .assgn-returned { background:rgba(16,185,129,0.12); color:#10b981; }
    .assgn-overdue  { background:rgba(239,68,68,0.12); color:#ef4444; }

    .maintenance-list { display:flex; flex-direction:column; gap:var(--sp-2); }
    .maintenance-row { display:flex; align-items:flex-start; gap:var(--sp-3); background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-lg); padding:12px 16px; }
    .maintenance-type-icon { width:36px; height:36px; border-radius:var(--r-md); background:var(--brand-alpha); display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { font-size:18px; color:var(--brand); } }
    .maintenance-info { flex:1; }
    .maintenance-type { font-size:14px; font-weight:600; color:var(--c-text); }
    .maintenance-meta { font-size:12px; color:var(--c-text-3); margin-top:2px; }
    .maintenance-notes { font-size:12px; color:var(--c-text-2); margin-top:4px; }
    .maintenance-cost { font-size:14px; font-weight:700; color:var(--c-text); white-space:nowrap; }

    @media (max-width:640px) { .info-grid { grid-template-columns:1fr; } }
  `]
})
export class AssetDetailComponent implements OnInit {
  asset: Asset | null = null;
  assignments: AssetAssignment[] = [];
  maintenanceRecords: AssetMaintenance[] = [];
  loading = true;
  skeletons = Array(6).fill(0);

  constructor(
    private api: ApiService,
    private route: ActivatedRoute,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.route.params.subscribe(p => {
      const id = +p['id'];
      this.api.getAsset(id).subscribe({
        next: a => { this.asset = a; this.loading = false; },
        error: () => { this.loading = false; this.toastr.error('Asset not found'); }
      });
      this.api.getAssetAssignments({ assetId: id }).subscribe({ next: r => this.assignments = r.content });
      this.api.getAssetMaintenance({ assetId: id }).subscribe({ next: r => this.maintenanceRecords = r.content });
    });
  }

  categoryLabel(c: any)  { return ASSET_CATEGORY_LABELS[c as keyof typeof ASSET_CATEGORY_LABELS] ?? c; }
  statusLabel(s: any)     { return ASSET_STATUS_LABELS[s as keyof typeof ASSET_STATUS_LABELS] ?? s; }
  conditionLabel(c: any)  { return ASSET_CONDITION_LABELS[c as keyof typeof ASSET_CONDITION_LABELS] ?? c; }
  serviceTypeLabel(t: any){ return SERVICE_TYPE_LABELS[t as keyof typeof SERVICE_TYPE_LABELS] ?? t; }

  isWarrantyExpired(date: string): boolean {
    return date ? new Date(date) < new Date() : false;
  }

  serviceIcon(type: string): string {
    const icons: Record<string, string> = {
      CLEANING: 'cleaning_services', REPAIR: 'build', REPLACEMENT: 'swap_horiz', UPGRADE: 'upgrade'
    };
    return icons[type] ?? 'build';
  }
}
