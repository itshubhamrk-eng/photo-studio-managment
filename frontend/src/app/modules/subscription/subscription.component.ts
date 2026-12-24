import { HumanizePipe } from '../../shared/pipes/humanize.pipe';
import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ToastrService } from 'ngx-toastr';
import { SubscriptionService } from '../../core/services/subscription.service';
import { AuthService } from '../../core/services/auth.service';
import {
  SubscriptionPlan,
  SubscriptionStatusInfo,
  StudioSubscription,
  UsageInfo
} from '../../shared/models/subscription.models';

@Component({
  selector: 'app-subscription',
  standalone: true,
  imports: [HumanizePipe, CommonModule, DatePipe, RouterLink, MatIconModule],
  template: `
    <div class="page-wrapper">

      <!-- Header -->
      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">Subscription</h1>
          <p class="page-subtitle">Manage your plan, usage and billing</p>
        </div>
      </div>

      <!-- Blocked banner (expired / suspended) -->
      @if (statusInfo?.accessBlocked) {
        <div class="blocked-banner animate-fade-up">
          <mat-icon>block</mat-icon>
          <div>
            <strong>
              @if (statusInfo?.status === 'SUSPENDED') {
                Your account has been suspended. Please contact support.
              } @else {
                Your subscription has expired. Please renew your plan to continue.
              }
            </strong>
            <p>Only this page, billing history and plan upgrade are accessible.</p>
          </div>
          <a routerLink="/support-center" class="btn-secondary btn-sm"><mat-icon>headset_mic</mat-icon> Contact Support</a>
        </div>
      }

      <!-- Trial banner -->
      @if (statusInfo?.showTrialBanner && !statusInfo?.accessBlocked) {
        <div class="trial-banner animate-fade-up">
          <mat-icon>science</mat-icon>
          <span>Your <strong>Free Trial</strong> {{ expiryText }}. Upgrade to keep using every feature.</span>
          <button class="btn-primary btn-sm" (click)="activeTab = 'Upgrade'">
            <mat-icon>upgrade</mat-icon> Upgrade Plan
          </button>
        </div>
      }

      <!-- Expiry warning banner -->
      @if (statusInfo?.showExpiryWarning && !statusInfo?.showTrialBanner && !statusInfo?.accessBlocked) {
        <div class="warn-banner animate-fade-up">
          <mat-icon>schedule</mat-icon>
          <span>Your <strong>{{ statusInfo?.planName }}</strong> plan {{ expiryText }}.</span>
          <button class="btn-primary btn-sm" (click)="activeTab = 'Upgrade'">
            <mat-icon>refresh</mat-icon> Renew Now
          </button>
        </div>
      }

      <!-- Tabs -->
      <div class="tab-row animate-fade-up">
        @for (t of tabs; track t) {
          <button class="tab-btn" [class.active]="activeTab === t" (click)="activeTab = t">{{ t }}</button>
        }
      </div>

      <!-- ── MY PLAN TAB ───────────────────────────────────────── -->
      @if (activeTab === 'My Plan') {
        <div class="tab-content animate-fade-up">

          @if (loading) {
            <div class="skeleton-grid">
              <div class="skeleton card" style="height:200px"></div>
              <div class="skeleton card" style="height:200px"></div>
              <div class="skeleton card" style="height:200px"></div>
            </div>
          } @else {

          <!-- Current plan card -->
          <div class="current-plan-card" [class.plan-blocked]="statusInfo?.accessBlocked">
            <div class="cp-left">
              <div class="cp-badge" [class]="'badge-' + (statusInfo?.status | lowercase)">
                {{ statusInfo?.status ?? 'No Plan' }}
              </div>
              <div class="cp-name">{{ statusInfo?.planName ?? 'No active plan' }}</div>
              @if (statusInfo?.expiryDate) {
                <div class="cp-expiry">
                  {{ (statusInfo?.daysRemaining ?? 1) > 0 ? 'Expires' : 'Expired' }} {{ statusInfo?.expiryDate | date:'d MMM y' }}
                  @if (!statusInfo?.accessBlocked && (statusInfo?.daysRemaining ?? 0) > 0) {
                    · <span [class.text-danger]="(statusInfo?.daysRemaining ?? 99) <= 7">
                        {{ statusInfo?.daysRemaining }} days remaining
                      </span>
                  }
                </div>
              }
            </div>
            <div class="cp-actions">
              <button class="btn-secondary btn-sm" (click)="activeTab = 'Upgrade'">
                <mat-icon>upgrade</mat-icon> Upgrade Plan
              </button>
              @if (!statusInfo?.accessBlocked) {
                <button class="btn-ghost btn-sm" (click)="activeTab = 'Upgrade'">
                  <mat-icon>refresh</mat-icon> Renew
                </button>
              }
            </div>
          </div>

          <!-- Usage grid -->
          @if (usage && !statusInfo?.accessBlocked) {
            <div class="section-heading" style="margin-top:var(--sp-4)">
              <span class="sh-label">Usage</span>
              <div class="sh-line"></div>
            </div>
            <div class="usage-grid">

              <div class="usage-card" [class.usage-danger]="usage.employeeLimitReached">
                <div class="usage-icon"><mat-icon>group</mat-icon></div>
                <div class="usage-label">Employees</div>
                <div class="usage-bar-wrap">
                  <div class="usage-bar">
                    <div class="usage-fill"
                      [style.width]="usagePct(usage.employeeCount, usage.maxEmployees) + '%'"
                      [class.fill-danger]="usage.employeeLimitReached">
                    </div>
                  </div>
                </div>
                <div class="usage-val">
                  {{ usage.employeeCount }} / {{ usage.maxEmployees ?? '∞' }}
                </div>
                @if (usage.employeeLimitReached) {
                  <div class="usage-warn">Limit reached — <button type="button" class="link-btn" (click)="activeTab='Upgrade'">Upgrade</button></div>
                }
              </div>

              <div class="usage-card" [class.usage-danger]="usage.orderLimitReached">
                <div class="usage-icon"><mat-icon>camera_alt</mat-icon></div>
                <div class="usage-label">Orders</div>
                <div class="usage-bar-wrap">
                  <div class="usage-bar">
                    <div class="usage-fill"
                      [style.width]="usagePct(usage.orderCount, usage.maxOrders) + '%'"
                      [class.fill-danger]="usage.orderLimitReached">
                    </div>
                  </div>
                </div>
                <div class="usage-val">
                  {{ usage.orderCount }} / {{ usage.maxOrders ?? '∞' }}
                </div>
                @if (usage.orderLimitReached) {
                  <div class="usage-warn">Limit reached — <button type="button" class="link-btn" (click)="activeTab='Upgrade'">Upgrade</button></div>
                }
              </div>

              <div class="usage-card" [class.usage-danger]="usage.storageLimitReached">
                <div class="usage-icon"><mat-icon>storage</mat-icon></div>
                <div class="usage-label">Storage</div>
                <div class="usage-bar-wrap">
                  <div class="usage-bar">
                    <div class="usage-fill"
                      [style.width]="usagePct(usage.storageUsedGb, usage.maxStorageGb) + '%'"
                      [class.fill-danger]="usage.storageLimitReached">
                    </div>
                  </div>
                </div>
                <div class="usage-val">
                  {{ usage.storageUsedGb | number:'1.1-1' }} GB / {{ usage.maxStorageGb ?? '∞' }} GB
                </div>
                @if (usage.storageLimitReached) {
                  <div class="usage-warn">Limit reached — <button type="button" class="link-btn" (click)="activeTab='Upgrade'">Upgrade</button></div>
                }
              </div>

            </div>
          }

          }
        </div>
      }

      <!-- ── UPGRADE TAB ────────────────────────────────────────── -->
      @if (activeTab === 'Upgrade') {
        <div class="tab-content animate-fade-up">
          @if (plansLoading) {
            <div class="plans-grid">
              @for (i of [1,2,3,4]; track i) {
                <div class="skeleton card" style="height:380px"></div>
              }
            </div>
          } @else {
            <p class="plans-intro">Choose the plan that fits your studio. All plans include core features.</p>
            <div class="plans-grid">
              @for (plan of availablePlans; track plan.planId) {
                <div class="plan-card" [class.plan-highlight]="plan.highlight"
                     [class.plan-current]="statusInfo?.planName === plan.planName">
                  @if (plan.highlight) {
                    <div class="plan-badge">Most Popular</div>
                  }
                  @if (statusInfo?.planName === plan.planName) {
                    <div class="plan-badge plan-badge-current">Current Plan</div>
                  }
                  <div class="plan-header">
                    <div class="plan-name">{{ plan.planName }}</div>
                    <div class="plan-price">
                      @if (plan.price === 0) {
                        <span class="plan-amount">Free</span>
                      } @else {
                        <span class="plan-currency">₹</span>
                        <span class="plan-amount">{{ plan.price | number }}</span>
                        <span class="plan-period">/mo</span>
                      }
                    </div>
                  </div>
                  <div class="plan-meta">
                    <span class="plan-chip">
                      <mat-icon>storage</mat-icon>
                      {{ plan.maxStorageGb ? plan.maxStorageGb + ' GB' : 'Unlimited' }}
                    </span>
                    <span class="plan-chip">
                      <mat-icon>group</mat-icon>
                      {{ plan.maxEmployees ? 'Up to ' + plan.maxEmployees : 'Unlimited' }}
                    </span>
                    <span class="plan-chip">
                      <mat-icon>camera_alt</mat-icon>
                      {{ plan.maxOrders ? plan.maxOrders + ' orders' : 'Unlimited' }}
                    </span>
                  </div>
                  <ul class="plan-features">
                    @for (f of plan.features; track f) {
                      <li><mat-icon>check_circle</mat-icon>{{ f }}</li>
                    }
                  </ul>
                  <div class="plan-cta">
                    @if (statusInfo?.planName === plan.planName) {
                      <button class="btn-ghost btn-sm" disabled>Current Plan</button>
                    } @else {
                      <button class="btn-primary btn-sm" (click)="requestUpgrade(plan)" [disabled]="activating">
                        <mat-icon>{{ activating ? 'hourglass_empty' : 'upgrade' }}</mat-icon>
                        {{ activating ? 'Activating…' : 'Select Plan' }}
                      </button>
                    }
                  </div>
                </div>
              }
            </div>
            <p class="contact-note">
              <mat-icon>info</mat-icon>
              Paid plans are activated immediately with payment status <strong>Pending</strong>.
              Contact support to confirm your payment and get full access.
            </p>
          }
        </div>
      }

      <!-- ── BILLING HISTORY TAB ───────────────────────────────── -->
      @if (activeTab === 'Billing History') {
        <div class="tab-content animate-fade-up">
          @if (historyLoading) {
            <div class="skeleton card" style="height:300px"></div>
          } @else if (!billingHistory.length) {
            <div class="empty-state">
              <mat-icon>receipt_long</mat-icon>
              <h3>No billing history</h3>
              <p>Your subscription transactions will appear here.</p>
            </div>
          } @else {
            <div class="card" style="padding:0;overflow:hidden">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Plan</th><th>Start</th><th>End</th><th>Status</th>
                    <th>Payment</th><th>Amount</th><th>Reference</th>
                  </tr>
                </thead>
                <tbody>
                  @for (sub of billingHistory; track sub.subscriptionId) {
                    <tr>
                      <td><strong>{{ sub.plan.planName }}</strong></td>
                      <td>{{ sub.startDate | date:'d MMM y' }}</td>
                      <td>{{ sub.endDate | date:'d MMM y' }}</td>
                      <td>
                        <span class="badge" [class]="'status-' + sub.status.toLowerCase()">
                          {{ sub.status | humanize }}
                        </span>
                      </td>
                      <td>
                        <span class="badge" [class]="sub.paymentStatus === 'PAID' ? 'status-active' : 'status-pending'">
                          {{ sub.paymentStatus | humanize }}
                        </span>
                      </td>
                      <td>₹{{ sub.amount | number }}</td>
                      <td class="text-muted">{{ sub.transactionReference ?? '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

    </div>
  `,
  styles: [`
    .link-btn { background:none; border:none; padding:0; font:inherit; color:inherit; text-decoration:underline; cursor:pointer; }
    .page-header { display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:var(--sp-2);margin-bottom:var(--sp-4); }

    /* Banners */
    .blocked-banner,.trial-banner,.warn-banner { display:flex;align-items:center;gap:var(--sp-2);padding:var(--sp-2) var(--sp-3);border-radius:var(--r-xl);margin-bottom:var(--sp-3);flex-wrap:wrap; > span{min-width:180px;} }
    .blocked-banner { background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.3);color:var(--danger-text); mat-icon{color:var(--danger-text);} div{flex:1;} p{font-size:12px;margin:2px 0 0;opacity:.8;} }
    .trial-banner { background:rgba(99,102,241,.1);border:1px solid rgba(99,102,241,.25);color:var(--brand-text); > mat-icon{color:var(--brand-text);} span{flex:1;font-size:13px;} }
    .warn-banner { background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.3);color:var(--warning-text); > mat-icon{color:var(--warning-text);} span{flex:1;font-size:13px;} }

    /* Tabs */
    .tab-row { display:flex;gap:4px;border-bottom:1px solid var(--c-border);margin-bottom:var(--sp-3); }
    .tab-btn { padding:8px 16px;border:none;background:none;font-family:'Plus Jakarta Sans',sans-serif;font-size:13px;font-weight:600;color:var(--c-text-2);cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px;transition:all var(--t-fast); &:hover{color:var(--c-text);} &.active{color:var(--brand-text);border-bottom-color:var(--brand);} }
    .tab-content { }

    /* Current plan */
    .current-plan-card { background:var(--c-surface);border:1px solid var(--c-border);border-radius:var(--r-2xl);padding:var(--sp-3) var(--card-pad);display:flex;align-items:center;justify-content:space-between;gap:var(--sp-3);flex-wrap:wrap; }
    .plan-blocked { border-color:var(--danger);background:rgba(239,68,68,.04); }
    .cp-badge { display:inline-flex;align-items:center;padding:3px 12px;border-radius:999px;font-size:11px;font-weight:700;margin-bottom:8px; }
    .badge-active { background:rgba(16,185,129,.15);color:var(--success-text); }
    .badge-trial { background:rgba(99,102,241,.15);color:var(--brand-text); }
    .badge-expired { background:rgba(239,68,68,.15);color:var(--danger-text); }
    .badge-suspended { background:rgba(245,158,11,.15);color:var(--warning-text); }
    .badge-cancelled,.badge-none { background:var(--c-surface-2);color:var(--c-text-3); }
    .cp-name { font-size:24px;font-weight:900;color:var(--c-text);margin-bottom:4px; }
    .cp-expiry { font-size:13px;color:var(--c-text-2); }
    .cp-actions { display:flex;gap:var(--sp-2); }

    /* Usage */
    .usage-grid { display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:var(--sp-3);margin-top:var(--sp-2); }
    .usage-card { background:var(--c-surface);border:1px solid var(--c-border);border-radius:var(--r-2xl);padding:var(--sp-3); }
    .usage-danger { border-color:var(--danger); }
    .usage-icon { width:40px;height:40px;background:var(--c-surface-2);border-radius:var(--r-lg);display:flex;align-items:center;justify-content:center;margin-bottom:var(--sp-2); mat-icon{color:var(--brand-text);font-size:20px;} }
    .usage-label { font-size:12px;font-weight:700;color:var(--c-text-2);text-transform:uppercase;letter-spacing:.5px;margin-bottom:var(--sp-1); }
    .usage-bar-wrap { margin:6px 0; }
    .usage-bar { height:8px;background:var(--c-surface-2);border-radius:999px;overflow:hidden; }
    .usage-fill { height:100%;background:var(--brand);border-radius:999px;transition:width .6s ease; }
    .fill-danger { background:var(--danger); }
    .usage-val { font-size:15px;font-weight:800;color:var(--c-text); }
    .usage-warn { font-size:11px;color:var(--danger-text);margin-top:4px; a{cursor:pointer;text-decoration:underline;} }

    /* Plans grid */
    .plans-intro { font-size:14px;color:var(--c-text-2);margin-bottom:var(--sp-3); }
    .plans-grid { display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:var(--sp-3);margin-bottom:var(--sp-3); }
    .plan-card { background:var(--c-surface);border:1px solid var(--c-border);border-radius:var(--r-2xl);padding:var(--card-pad);display:flex;flex-direction:column;gap:var(--sp-2);position:relative;transition:transform var(--t-base),box-shadow var(--t-base); &:hover{transform:translateY(-3px);box-shadow:0 12px 32px rgba(0,0,0,.1);} }
    .plan-highlight { border-color:var(--brand);box-shadow:0 0 0 2px var(--brand-alpha); }
    .plan-current { border-color:var(--success); }
    .plan-badge { position:absolute;top:-12px;left:50%;transform:translateX(-50%);background:var(--brand-dark);color:white;font-size:11px;font-weight:700;padding:3px 12px;border-radius:999px;white-space:nowrap; }
    .plan-badge-current { background:#047857; }
    .plan-header { padding-top:4px; }
    .plan-name { font-size:18px;font-weight:800;color:var(--c-text);margin-bottom:6px; }
    .plan-price { display:flex;align-items:baseline;gap:2px; }
    .plan-currency { font-size:16px;font-weight:700;color:var(--c-text-2); }
    .plan-amount { font-size:30px;font-weight:900;letter-spacing:-1px;color:var(--c-text); }
    .plan-period { font-size:13px;color:var(--c-text-2);margin-left:2px; }
    .plan-meta { display:flex;flex-wrap:wrap;gap:6px; }
    .plan-chip { display:inline-flex;align-items:center;gap:4px;background:var(--c-surface-2);border-radius:999px;padding:3px 10px;font-size:11px;font-weight:600;color:var(--c-text-2); mat-icon{font-size:13px;} }
    .plan-features { list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:6px;flex:1; li{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--c-text-2); mat-icon{font-size:15px;color:var(--success-text);flex-shrink:0;}} }
    .plan-cta { border-top:1px solid var(--c-border);padding-top:var(--sp-2);margin-top:auto; }
    .contact-note { display:flex;align-items:center;gap:8px;font-size:13px;color:var(--c-text-2); mat-icon{font-size:16px;} a{color:var(--brand-text);cursor:pointer;text-decoration:underline;} }

    /* Billing table */
    .data-table { width:100%;border-collapse:collapse; th{padding:12px 16px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:var(--c-text-3);border-bottom:1px solid var(--c-border);text-align:left;} td{padding:12px 16px;font-size:13px;border-bottom:1px solid var(--c-border);vertical-align:middle;} tr:last-child td{border-bottom:none;} tr:hover td{background:var(--c-surface-2);} }
    .text-muted { color:var(--c-text-3);font-size:12px; }
    .text-danger { color:var(--danger-text); }
    .skeleton-grid { display:grid;grid-template-columns:repeat(3,1fr);gap:var(--sp-3); }
  `]
})
export class SubscriptionComponent implements OnInit {

  activeTab = 'My Plan';
  tabs = ['My Plan', 'Upgrade', 'Billing History'];

  loading        = false;
  plansLoading   = false;
  historyLoading = false;

  statusInfo: SubscriptionStatusInfo | null = null;
  usage: UsageInfo | null = null;
  availablePlans: SubscriptionPlan[] = [];
  billingHistory: StudioSubscription[] = [];

  get expiryText(): string {
    const days = this.statusInfo?.daysRemaining ?? 0;
    return days > 0 ? `ends in ${days} ${days === 1 ? 'day' : 'days'}` : 'has ended';
  }

  constructor(
    private subsService: SubscriptionService,
    private auth: AuthService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadStatus();
    this.loadPlans();
    this.loadHistory();
  }

  private loadStatus(): void {
    this.loading = true;
    this.subsService.getMyStatus().subscribe({
      next: res => {
        if (res.success) this.statusInfo = res.data;
        this.loading = false;
        if (!this.statusInfo?.accessBlocked) this.loadUsage();
      },
      error: () => { this.loading = false; }
    });
  }

  private loadUsage(): void {
    this.subsService.getMyUsage().subscribe({
      next: res => { if (res.success) this.usage = res.data; }
    });
  }

  private loadPlans(): void {
    this.plansLoading = true;
    this.subsService.getActivePlans().subscribe({
      next: res => {
        if (res.success) this.availablePlans = res.data;
        this.plansLoading = false;
      },
      error: () => { this.plansLoading = false; }
    });
  }

  private loadHistory(): void {
    this.historyLoading = true;
    this.subsService.getMyBillingHistory().subscribe({
      next: res => {
        if (res.success) this.billingHistory = res.data;
        this.historyLoading = false;
      },
      error: () => { this.historyLoading = false; }
    });
  }

  activating = false;

  requestUpgrade(plan: SubscriptionPlan): void {
    const action = this.statusInfo?.status === 'NONE' || this.statusInfo?.accessBlocked
      ? 'Activate' : 'Switch to';
    const confirmed = window.confirm(
      `${action} the ${plan.planName} plan?\n\n` +
      (plan.price === 0
        ? 'This is a free plan and will be activated immediately.'
        : `Amount: ₹${plan.price.toLocaleString('en-IN')} — Payment status will be marked as PENDING until confirmed.`)
    );
    if (!confirmed) return;

    this.activating = true;
    this.subsService.selectPlan(plan.planId).subscribe({
      next: res => {
        this.activating = false;
        if (res.success) {
          this.toastr.success(`${plan.planName} plan activated successfully!`, 'Plan Activated');
          this.activeTab = 'My Plan';
          this.loadStatus();
          this.loadHistory();
        }
      },
      error: (err) => {
        this.activating = false;
        this.toastr.error(
          err?.error?.message ?? 'Failed to activate plan. Please try again.',
          'Activation Failed'
        );
      }
    });
  }

  usagePct(used: number, max: number | null): number {
    if (!max) return 0;
    return Math.min(100, Math.round((used / max) * 100));
  }
}
