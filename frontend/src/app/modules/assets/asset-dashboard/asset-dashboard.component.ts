import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { ApiService } from '../../../core/services/api.service';
import { AssetDashboardStats } from '../../../shared/models/asset.models';

@Component({
  selector: 'app-asset-dashboard',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, RouterLink, MatIconModule, MatButtonModule],
  template: `
    <div class="page-container">

      <!-- Header -->
      <div class="page-header">
        <div>
          <h1 class="page-title">Asset Dashboard</h1>
          <p class="page-subtitle">Overview of all studio equipment and inventory</p>
        </div>
        <div class="header-actions">
          <a routerLink="/assets/new" mat-flat-button color="primary">
            <mat-icon>add</mat-icon> Add Asset
          </a>
        </div>
      </div>

      @if (loading) {
        <div class="kpi-grid">
          @for (s of skeletons; track $index) {
            <div class="kpi-card skeleton-card">
              <div class="skeleton-line" style="width:60%;height:14px;margin-bottom:12px"></div>
              <div class="skeleton-line" style="width:40%;height:28px"></div>
            </div>
          }
        </div>
      } @else if (stats) {
        <!-- KPI Grid -->
        <div class="kpi-grid">

          <div class="kpi-card kpi-brand">
            <div class="kpi-icon"><mat-icon>inventory_2</mat-icon></div>
            <div class="kpi-body">
              <div class="kpi-label">Total Assets</div>
              <div class="kpi-value">{{ stats.totalAssets }}</div>
            </div>
          </div>

          <div class="kpi-card kpi-green">
            <div class="kpi-icon"><mat-icon>check_circle</mat-icon></div>
            <div class="kpi-body">
              <div class="kpi-label">Available</div>
              <div class="kpi-value">{{ stats.availableAssets }}</div>
            </div>
          </div>

          <div class="kpi-card kpi-blue">
            <div class="kpi-icon"><mat-icon>person_pin</mat-icon></div>
            <div class="kpi-body">
              <div class="kpi-label">Assigned</div>
              <div class="kpi-value">{{ stats.assignedAssets }}</div>
            </div>
          </div>

          <div class="kpi-card kpi-orange">
            <div class="kpi-icon"><mat-icon>build</mat-icon></div>
            <div class="kpi-body">
              <div class="kpi-label">Under Repair</div>
              <div class="kpi-value">{{ stats.underRepairAssets }}</div>
            </div>
          </div>

          <div class="kpi-card kpi-red">
            <div class="kpi-icon"><mat-icon>report_problem</mat-icon></div>
            <div class="kpi-body">
              <div class="kpi-label">Lost / Damaged</div>
              <div class="kpi-value">{{ stats.lostAssets + stats.damagedAssets }}</div>
            </div>
          </div>

          <div class="kpi-card kpi-gray">
            <div class="kpi-icon"><mat-icon>archive</mat-icon></div>
            <div class="kpi-body">
              <div class="kpi-label">Retired</div>
              <div class="kpi-value">{{ stats.retiredAssets }}</div>
            </div>
          </div>

          <div class="kpi-card kpi-purple">
            <div class="kpi-icon"><mat-icon>account_balance_wallet</mat-icon></div>
            <div class="kpi-body">
              <div class="kpi-label">Total Asset Value</div>
              <div class="kpi-value">{{ stats.totalAssetValue | currency:'INR':'symbol':'1.0-0' }}</div>
            </div>
          </div>

          <div class="kpi-card" [class.kpi-warn]="stats.warrantyExpiringIn30Days > 0">
            <div class="kpi-icon"><mat-icon>event_busy</mat-icon></div>
            <div class="kpi-body">
              <div class="kpi-label">Warranty Expiring (30d)</div>
              <div class="kpi-value">{{ stats.warrantyExpiringIn30Days }}</div>
            </div>
          </div>

        </div>

        <!-- Quick Actions -->
        <div class="quick-actions-section">
          <h2 class="section-title">Quick Actions</h2>
          <div class="quick-actions-grid">
            <a routerLink="/assets" class="quick-action-card">
              <div class="qa-icon" style="background:linear-gradient(135deg,#6366f1,#8b5cf6)">
                <mat-icon>list</mat-icon>
              </div>
              <span>Asset Register</span>
            </a>
            <a routerLink="/assets/new" class="quick-action-card">
              <div class="qa-icon" style="background:linear-gradient(135deg,#10b981,#059669)">
                <mat-icon>add_box</mat-icon>
              </div>
              <span>Add Asset</span>
            </a>
            <a routerLink="/assets/assignments" class="quick-action-card">
              <div class="qa-icon" style="background:linear-gradient(135deg,#3b82f6,#6366f1)">
                <mat-icon>assignment_ind</mat-icon>
              </div>
              <span>Assignments</span>
            </a>
            <a routerLink="/assets/maintenance" class="quick-action-card">
              <div class="qa-icon" style="background:linear-gradient(135deg,#f59e0b,#f97316)">
                <mat-icon>build_circle</mat-icon>
              </div>
              <span>Maintenance</span>
            </a>
          </div>
        </div>
      }

    </div>
  `,
  styles: [`
    .page-container { padding: var(--sp-4); max-width: 1400px; margin: 0 auto; }
    .page-header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:var(--sp-5); flex-wrap:wrap; gap:var(--sp-3); }
    .page-title { font-size:22px; font-weight:800; color:var(--c-text); margin:0 0 4px; }
    .page-subtitle { font-size:13px; color:var(--c-text-3); margin:0; }
    .header-actions { display:flex; gap:var(--sp-2); align-items:center; }

    .kpi-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:var(--sp-3); margin-bottom:var(--sp-5); }
    .kpi-card { background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); padding:var(--sp-4); display:flex; align-items:center; gap:var(--sp-3); transition:transform var(--t-fast),box-shadow var(--t-fast); &:hover { transform:translateY(-2px); box-shadow:var(--shadow-md); } }
    .kpi-icon { width:44px; height:44px; border-radius:var(--r-lg); display:flex; align-items:center; justify-content:center; flex-shrink:0; background:var(--c-surface-2); mat-icon { font-size:22px; width:22px; height:22px; color:var(--c-text-2); } }
    .kpi-label { font-size:11px; font-weight:600; color:var(--c-text-3); text-transform:uppercase; letter-spacing:0.5px; margin-bottom:4px; }
    .kpi-value { font-size:24px; font-weight:800; color:var(--c-text); line-height:1; }
    .kpi-brand .kpi-icon { background:var(--brand-alpha); mat-icon { color:var(--brand); } }
    .kpi-green .kpi-icon { background:rgba(16,185,129,0.12); mat-icon { color:#10b981; } }
    .kpi-blue .kpi-icon  { background:rgba(59,130,246,0.12); mat-icon { color:#3b82f6; } }
    .kpi-orange .kpi-icon{ background:rgba(245,158,11,0.12); mat-icon { color:#f59e0b; } }
    .kpi-red .kpi-icon   { background:rgba(239,68,68,0.12);  mat-icon { color:#ef4444; } }
    .kpi-gray .kpi-icon  { background:rgba(100,116,139,0.12);mat-icon { color:#64748b; } }
    .kpi-purple .kpi-icon{ background:rgba(168,85,247,0.12); mat-icon { color:#a855f7; } }
    .kpi-warn .kpi-icon  { background:rgba(239,68,68,0.12);  mat-icon { color:#ef4444; } }
    .kpi-warn .kpi-value { color:#ef4444; }
    .skeleton-card { min-height:88px; }

    .section-title { font-size:15px; font-weight:700; color:var(--c-text); margin:0 0 var(--sp-3); }
    .quick-actions-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(160px,1fr)); gap:var(--sp-3); }
    .quick-action-card { display:flex; flex-direction:column; align-items:center; gap:var(--sp-2); background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); padding:var(--sp-4); text-decoration:none; color:var(--c-text); font-size:13px; font-weight:600; transition:all var(--t-fast); &:hover { transform:translateY(-2px); box-shadow:var(--shadow-md); border-color:var(--brand); } }
    .qa-icon { width:48px; height:48px; border-radius:var(--r-lg); display:flex; align-items:center; justify-content:center; mat-icon { font-size:24px; width:24px; height:24px; color:white; } }
  `]
})
export class AssetDashboardComponent implements OnInit {
  stats: AssetDashboardStats | null = null;
  loading = true;
  skeletons = Array(8).fill(0);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getAssetDashboard().subscribe({
      next: s => { this.stats = s; this.loading = false; },
      error: ()  => { this.loading = false; }
    });
  }
}
