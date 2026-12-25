import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { SubscriptionService } from '../../core/services/subscription.service';
import { AuthService } from '../../core/services/auth.service';
import { SubscriptionStatusInfo, UsageInfo } from '../../shared/models/subscription.models';

@Component({
  selector: 'app-subscription-widget',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule],
  template: `
    <div class="sub-widget" [class.widget-warn]="isExpiring" [class.widget-danger]="isBlocked">

      <div class="widget-header">
        <div class="widget-icon">
          <mat-icon>{{ isBlocked ? 'block' : 'verified' }}</mat-icon>
        </div>
        <div class="widget-title-group">
          <div class="widget-title">Subscription</div>
          @if (statusInfo) {
            <div class="widget-badge" [class]="'badge-' + (statusInfo.status | lowercase)">
              {{ statusInfo.status }}
            </div>
          }
        </div>
        <a routerLink="/subscription" class="widget-link" aria-label="Open">
          <mat-icon>open_in_new</mat-icon>
        </a>
      </div>

      @if (!statusInfo) {
        <div class="widget-skeleton">
          <div class="skeleton" style="height:14px;width:60%;border-radius:6px;margin-bottom:8px"></div>
          <div class="skeleton" style="height:10px;width:40%;border-radius:6px"></div>
        </div>
      } @else {
        <div class="widget-plan">{{ statusInfo.planName ?? 'No active plan' }}</div>

        @if (statusInfo.expiryDate) {
          <div class="widget-expiry" [class.text-danger]="isBlocked" [class.text-warn]="isExpiring && !isBlocked">
            <mat-icon>{{ isBlocked ? 'error' : 'schedule' }}</mat-icon>
            @if (isBlocked) {
              Expired · Please renew
            } @else {
              {{ statusInfo.daysRemaining }} days remaining
            }
          </div>
        }

        @if (usage) {
          <div class="widget-usage">

            <div class="usage-row">
              <span class="usage-key"><mat-icon>group</mat-icon> Employees</span>
              <span class="usage-pct">{{ usage.employeeCount }}/{{ usage.maxEmployees ?? '∞' }}</span>
            </div>
            <div class="mini-bar">
              <div class="mini-fill" [style.width]="pct(usage.employeeCount, usage.maxEmployees)+'%'"
                   [class.fill-danger]="usage.employeeLimitReached"></div>
            </div>

            <div class="usage-row" style="margin-top:8px">
              <span class="usage-key"><mat-icon>camera_alt</mat-icon> Orders</span>
              <span class="usage-pct">{{ usage.orderCount }}/{{ usage.maxOrders ?? '∞' }}</span>
            </div>
            <div class="mini-bar">
              <div class="mini-fill" [style.width]="pct(usage.orderCount, usage.maxOrders)+'%'"
                   [class.fill-danger]="usage.orderLimitReached"></div>
            </div>

            <div class="usage-row" style="margin-top:8px">
              <span class="usage-key"><mat-icon>storage</mat-icon> Storage</span>
              <span class="usage-pct">{{ usage.storageUsedGb | number:'1.1-1' }} / {{ usage.maxStorageGb ?? '∞' }} GB</span>
            </div>
            <div class="mini-bar">
              <div class="mini-fill" [style.width]="pct(usage.storageUsedGb, usage.maxStorageGb)+'%'"
                   [class.fill-danger]="usage.storageLimitReached"></div>
            </div>

          </div>
        }

        <div class="widget-actions">
          <a routerLink="/subscription" [queryParams]="{tab:'Upgrade'}" class="btn-primary btn-sm">
            <mat-icon>upgrade</mat-icon> Upgrade
          </a>
          <a routerLink="/subscription" class="btn-ghost btn-sm">View Details</a>
        </div>
      }
    </div>
  `,
  styles: [`
    .sub-widget { background:var(--c-surface);border:1px solid var(--c-border);border-radius:var(--r-2xl);padding:var(--card-pad);display:flex;flex-direction:column;gap:var(--sp-2); }
    .widget-warn { border-color:var(--warning); }
    .widget-danger { border-color:var(--danger); }

    .widget-header { display:flex;align-items:center;gap:var(--sp-2); }
    .widget-icon { width:36px;height:36px;background:var(--c-surface-2);border-radius:var(--r-lg);display:flex;align-items:center;justify-content:center; mat-icon{font-size:18px;color:var(--brand-text);} }
    .widget-title-group { flex:1; }
    .widget-title { font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:var(--c-text-3); }
    .widget-badge { display:inline-block;padding:1px 8px;border-radius:999px;font-size:10px;font-weight:700;margin-top:2px; }
    .badge-active { background:rgba(16,185,129,.15);color:var(--success-text); }
    .badge-trial { background:rgba(99,102,241,.15);color:var(--brand-text); }
    .badge-expired { background:rgba(239,68,68,.15);color:var(--danger-text); }
    .badge-suspended,.badge-cancelled,.badge-none { background:var(--c-surface-2);color:var(--c-text-3); }
    .widget-link { display:flex;align-items:center;color:var(--c-text-3);transition:color var(--t-fast); &:hover{color:var(--brand-text);} mat-icon{font-size:16px;} }

    .widget-plan { font-size:20px;font-weight:900;color:var(--c-text); }
    .widget-expiry { display:flex;align-items:center;gap:4px;font-size:12px;font-weight:600; mat-icon{font-size:14px;} }
    .text-danger { color:var(--danger-text); }
    .text-warn { color:var(--warning-text); }

    .widget-usage { display:flex;flex-direction:column;gap:4px;padding:var(--sp-2) 0;border-top:1px solid var(--c-border);border-bottom:1px solid var(--c-border); }
    .usage-row { display:flex;align-items:center;justify-content:space-between; }
    .usage-key { display:flex;align-items:center;gap:4px;font-size:11px;color:var(--c-text-3); mat-icon{font-size:13px;} }
    .usage-pct { font-size:11px;font-weight:700;color:var(--c-text-2); }
    .mini-bar { height:4px;background:var(--c-surface-2);border-radius:999px;overflow:hidden;margin-top:2px; }
    .mini-fill { height:100%;background:var(--brand);border-radius:999px;transition:width .5s ease; }
    .fill-danger { background:var(--danger); }

    .widget-skeleton { display:flex;flex-direction:column;gap:6px; }
    .widget-actions { display:flex;gap:var(--sp-2); }
  `]
})
export class SubscriptionWidgetComponent implements OnInit {

  statusInfo: SubscriptionStatusInfo | null = null;
  usage: UsageInfo | null = null;

  get isExpiring(): boolean {
    return (this.statusInfo?.showExpiryWarning || this.statusInfo?.showTrialBanner) ?? false;
  }
  get isBlocked(): boolean {
    return this.statusInfo?.accessBlocked ?? false;
  }

  constructor(private subsService: SubscriptionService, private auth: AuthService) {}

  ngOnInit(): void {
    if (!this.auth.isStudioAdmin()) return;
    this.subsService.getMyStatus().subscribe({
      next: res => {
        if (res.success) {
          this.statusInfo = res.data;
          if (!res.data.accessBlocked) this.loadUsage();
        }
      }
    });
  }

  private loadUsage(): void {
    this.subsService.getMyUsage().subscribe({
      next: res => { if (res.success) this.usage = res.data; }
    });
  }

  pct(used: number, max: number | null): number {
    if (!max) return 0;
    return Math.min(100, Math.round((used / max) * 100));
  }
}
