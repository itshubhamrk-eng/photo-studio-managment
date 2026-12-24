import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { SubscriptionService } from '../../../core/services/subscription.service';
import {
  AdminSubscriptionStats,
  PlanRequest,
  StudioSubscription,
  SubscriptionPlan
} from '../../../shared/models/subscription.models';
import { FieldErrorComponent } from '../../../shared/components/field-error/field-error.component';

@Component({
  selector: 'app-subscriptions',
  standalone: true,
  imports: [FieldErrorComponent, CommonModule, DatePipe, RouterLink, MatIconModule, ReactiveFormsModule],
  template: `
    <div class="page-wrapper">

      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">Subscription Management</h1>
          <p class="page-subtitle">Manage plans, studio subscriptions, billing and renewals</p>
        </div>
        <button class="btn-primary" (click)="openNewPlan()">
          <mat-icon>add</mat-icon> New Plan
        </button>
      </div>

      <!-- Stats row -->
      <div class="grid-4 stagger-children animate-fade-up" style="margin-bottom:var(--sp-4)">
        <div class="kpi-card" style="--bg:linear-gradient(135deg,#047857,#065f46)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>check_circle</mat-icon></div></div>
          <div class="kpi-num">{{ stats?.activeSubscriptions ?? '—' }}</div>
          <div class="kpi-label">Active Subscriptions</div>
          <div class="kpi-decor"></div>
        </div>
        <div class="kpi-card" style="--bg:linear-gradient(135deg,#4f46e5,#7c3aed)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>science</mat-icon></div></div>
          <div class="kpi-num">{{ stats?.trialSubscriptions ?? '—' }}</div>
          <div class="kpi-label">Trial Studios</div>
          <div class="kpi-decor"></div>
        </div>
        <div class="kpi-card" style="--bg:linear-gradient(135deg,#b45309,#c2410c)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>schedule</mat-icon></div></div>
          <div class="kpi-num">{{ stats?.expiringSoon?.length ?? '—' }}</div>
          <div class="kpi-label">Expiring (30d)</div>
          <div class="kpi-decor"></div>
        </div>
        <div class="kpi-card" style="--bg:linear-gradient(135deg,#2563eb,#4f46e5)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>currency_rupee</mat-icon></div></div>
          <div class="kpi-num">₹{{ (stats?.monthlyRevenue | number:'1.0-0') ?? '—' }}</div>
          <div class="kpi-label">Revenue (MTD)</div>
          <div class="kpi-decor"></div>
        </div>
      </div>

      <!-- Tabs -->
      <div class="tab-row animate-fade-up">
        @for (t of tabs; track t) {
          <button class="tab-btn" [class.active]="activeTab === t" (click)="switchTab(t)">{{ t }}</button>
        }
      </div>

      <!-- ── PLANS TAB ────────────────────────────────────────── -->
      @if (activeTab === 'Plans') {
        <div class="plans-grid animate-fade-up" style="margin-top:var(--sp-3)">
          @if (plansLoading) {
            @for (i of [1,2,3,4]; track i) {
              <div class="skeleton card" style="height:320px"></div>
            }
          } @else {
            @for (p of plans; track p.planId) {
              <div class="plan-card" [class.plan-highlight]="p.highlight">
                @if (p.highlight) { <div class="plan-badge">Most Popular</div> }
                <div class="plan-header">
                  <div class="plan-name">{{ p.planName }}</div>
                  <div class="plan-price">
                    @if (p.price === 0) {
                      <span class="plan-amount">Free</span>
                    } @else {
                      <span class="plan-currency">₹</span>
                      <span class="plan-amount">{{ p.price | number }}</span>
                      <span class="plan-period">/mo</span>
                    }
                  </div>
                </div>
                <div class="plan-meta">
                  <span class="plan-chip"><mat-icon>storage</mat-icon> {{ p.maxStorageGb ?? '∞' }} GB</span>
                  <span class="plan-chip"><mat-icon>group</mat-icon> {{ p.maxEmployees ?? '∞' }} emp</span>
                  <span class="plan-chip"><mat-icon>camera_alt</mat-icon> {{ p.maxOrders ?? '∞' }} orders</span>
                </div>
                <ul class="plan-features">
                  @for (f of p.features; track f) {
                    <li><mat-icon>check_circle</mat-icon>{{ f }}</li>
                  }
                </ul>
                <div class="plan-actions">
                  <button class="btn-ghost btn-sm" (click)="editPlan(p)">
                    <mat-icon>edit</mat-icon> Edit
                  </button>
                  <button class="btn-ghost btn-sm danger-btn" (click)="confirmDeletePlan(p)" aria-label="Delete">
                    <mat-icon>delete</mat-icon>
                  </button>
                </div>
              </div>
            }
          }
        </div>
      }

      <!-- ── ACTIVE SUBSCRIPTIONS TAB ─────────────────────────── -->
      @if (activeTab === 'Active Subscriptions') {
        <div class="card animate-fade-up" style="padding:0;overflow:hidden;margin-top:var(--sp-3)">
          @if (subsLoading) {
            <div class="skeleton" style="height:300px;margin:16px;border-radius:var(--r-xl)"></div>
          } @else if (!activeSubscriptions.length) {
            <div class="empty-state">
              <mat-icon>card_membership</mat-icon>
              <h3>No active subscriptions</h3>
              <p>Active studio subscriptions will appear here.</p>
            </div>
          } @else {
            <table class="data-table">
              <thead>
                <tr>
                  <th>Studio</th><th>Plan</th><th>Status</th>
                  <th>Expiry</th><th>Days Left</th><th>Amount</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (sub of activeSubscriptions; track sub.subscriptionId) {
                  <tr>
                    <td><strong>{{ sub.studioName }}</strong></td>
                    <td>{{ sub.plan.planName }}</td>
                    <td>
                      <span class="badge" [class]="'status-' + sub.status.toLowerCase()">{{ sub.status }}</span>
                    </td>
                    <td>{{ sub.endDate | date:'d MMM y' }}</td>
                    <td [class.text-danger]="sub.daysRemaining <= 7">{{ sub.daysRemaining }}d</td>
                    <td>₹{{ sub.amount | number }}</td>
                    <td>
                      <button class="icon-btn" title="Extend" (click)="openExtend(sub)" aria-label="Extend"><mat-icon>more_time</mat-icon></button>
                      <button class="icon-btn danger-btn" title="Suspend" (click)="suspend(sub)" aria-label="Suspend"><mat-icon>pause_circle</mat-icon></button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      }

      <!-- ── EXPIRING TAB ──────────────────────────────────────── -->
      @if (activeTab === 'Expiring Soon') {
        <div class="card animate-fade-up" style="padding:0;overflow:hidden;margin-top:var(--sp-3)">
          @if (!stats?.expiringSoon?.length) {
            <div class="empty-state">
              <mat-icon>check_circle</mat-icon>
              <h3>No subscriptions expiring soon</h3>
              <p>Studios expiring within 30 days will appear here.</p>
            </div>
          } @else {
            <table class="data-table">
              <thead>
                <tr><th>Studio</th><th>Plan</th><th>Expiry Date</th><th>Days Left</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (sub of stats!.expiringSoon; track sub.subscriptionId) {
                  <tr>
                    <td><strong>{{ sub.studioName }}</strong></td>
                    <td>{{ sub.plan.planName }}</td>
                    <td>{{ sub.endDate | date:'d MMM y' }}</td>
                    <td [class.text-danger]="sub.daysRemaining <= 7" [class.text-warn]="sub.daysRemaining > 7">
                      {{ sub.daysRemaining }}d
                    </td>
                    <td>
                      <button class="btn-ghost btn-sm" (click)="openExtend(sub)">
                        <mat-icon>more_time</mat-icon> Extend
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      }

    </div>

    <!-- ── Plan Slide Panel ─────────────────────────────────────── -->
    @if (showPanel) {
      <div class="panel-backdrop" (click)="closePanel()"></div>
      <div class="slide-panel animate-slide-in">
        <div class="panel-header">
          <div>
            <div class="panel-title">{{ editingPlan ? 'Edit Plan' : 'New Plan' }}</div>
            <div class="panel-subtitle">{{ editingPlan ? 'Update plan limits and pricing' : 'Define a new subscription tier' }}</div>
          </div>
          <button class="icon-btn" (click)="closePanel()" aria-label="Close"><mat-icon>close</mat-icon></button>
        </div>
        <form [formGroup]="planForm" (ngSubmit)="submitPlan()" class="panel-body">

          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="subscriptions-plan-name">Plan Name *</label>
              <input id="subscriptions-plan-name" class="input-premium" formControlName="planName" placeholder="e.g. Starter">
              <app-field-error [field]="planForm.get('planName')" label="Plan name" />
            </div>
            <div class="field-group">
              <label class="field-label" for="subscriptions-plan-key">Plan Key *</label>
              <input id="subscriptions-plan-key" class="input-premium" formControlName="planKey" placeholder="e.g. STARTER"
                     [readonly]="!!editingPlan">
            </div>
          </div>

          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="subscriptions-price-mo">Price (₹/mo) *</label>
              <input id="subscriptions-price-mo" class="input-premium" formControlName="price" type="number" min="0">
              <app-field-error [field]="planForm.get('price')" label="Price" />
            </div>
            <div class="field-group">
              <label class="field-label" for="subscriptions-duration-days">Duration (days)</label>
              <input id="subscriptions-duration-days" class="input-premium" formControlName="durationDays" type="number" min="1" placeholder="30">
            </div>
          </div>

          <div class="form-grid-3">
            <div class="field-group">
              <label class="field-label" for="subscriptions-max-employees">Max Employees</label>
              <input id="subscriptions-max-employees" class="input-premium" formControlName="maxEmployees" type="number" min="1" placeholder="Unlimited">
            </div>
            <div class="field-group">
              <label class="field-label" for="subscriptions-max-orders">Max Orders</label>
              <input id="subscriptions-max-orders" class="input-premium" formControlName="maxOrders" type="number" min="1" placeholder="Unlimited">
            </div>
            <div class="field-group">
              <label class="field-label" for="subscriptions-max-storage-gb">Max Storage (GB)</label>
              <input id="subscriptions-max-storage-gb" class="input-premium" formControlName="maxStorageGb" type="number" min="1" placeholder="Unlimited">
            </div>
          </div>

          <div class="form-grid-2">
            <label class="toggle-row">
              <input type="checkbox" formControlName="trial">
              <span class="toggle-label">Free Trial Plan</span>
            </label>
            <label class="toggle-row">
              <input type="checkbox" formControlName="highlight">
              <span class="toggle-label">Mark as Popular</span>
            </label>
            <label class="toggle-row">
              <input type="checkbox" formControlName="activeStatus">
              <span class="toggle-label">Active (visible to studios)</span>
            </label>
          </div>

          <div class="field-group">
            <label class="field-label" for="subscriptions-features-one-per-line">Features (one per line)</label>
            <textarea id="subscriptions-features-one-per-line" class="input-premium" formControlName="featuresText" rows="5"
              placeholder="Basic photo management&#10;Priority support&#10;Client portal"></textarea>
          </div>

          <div class="panel-footer">
            <button type="button" class="btn-ghost" (click)="closePanel()">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="planForm.invalid || saving">
              <mat-icon>{{ saving ? 'hourglass_empty' : 'save' }}</mat-icon>
              {{ saving ? 'Saving…' : (editingPlan ? 'Save Changes' : 'Create Plan') }}
            </button>
          </div>
        </form>
      </div>
    }

    <!-- ── Extend Panel ─────────────────────────────────────────── -->
    @if (showExtendPanel && selectedSub) {
      <div class="panel-backdrop" (click)="closeExtend()"></div>
      <div class="slide-panel animate-slide-in">
        <div class="panel-header">
          <div>
            <div class="panel-title">Extend Subscription</div>
            <div class="panel-subtitle">{{ selectedSub.studioName }} · {{ selectedSub.plan.planName }}</div>
          </div>
          <button class="icon-btn" (click)="closeExtend()" aria-label="Close"><mat-icon>close</mat-icon></button>
        </div>
        <form [formGroup]="extendForm" (ngSubmit)="submitExtend()" class="panel-body">
          <div class="field-group">
            <label class="field-label" for="subscriptions-extend-by-days">Extend by (days) *</label>
            <input id="subscriptions-extend-by-days" class="input-premium" formControlName="days" type="number" min="1">
          </div>
          <div class="field-group">
            <label class="field-label" for="subscriptions-admin-notes">Admin Notes</label>
            <textarea id="subscriptions-admin-notes" class="input-premium" formControlName="adminNotes" rows="3"
              placeholder="Reason for extension…"></textarea>
          </div>
          <div class="panel-footer">
            <button type="button" class="btn-ghost" (click)="closeExtend()">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="extendForm.invalid || saving">
              <mat-icon>more_time</mat-icon> Extend
            </button>
          </div>
        </form>
      </div>
    }
  `,
  styles: [`
    .page-header { display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:var(--sp-2);margin-bottom:var(--sp-4); }
    .kpi-card { background:var(--bg);border-radius:var(--card-radius);padding:var(--card-pad);color:white;position:relative;overflow:hidden;transition:transform var(--t-base); &:hover{transform:translateY(-3px);} }
    .kpi-top { display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--sp-2); }
    .kpi-icon { width:40px;height:40px;border-radius:var(--r-md);background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center; mat-icon{font-size:20px;} }
    .kpi-num { font-size:26px;font-weight:800;letter-spacing:-.5px;margin-bottom:4px; }
    .kpi-label { font-size:12px;font-weight:500; }
    .kpi-decor { position:absolute;right:-18px;bottom:-18px;width:90px;height:90px;border-radius:50%;background:rgba(255,255,255,.08); }

    .tab-row { display:flex;gap:4px;border-bottom:1px solid var(--c-border);padding-bottom:0; }
    .tab-btn { padding:8px 16px;border:none;background:none;font-family:'Plus Jakarta Sans',sans-serif;font-size:13px;font-weight:600;color:var(--c-text-2);cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px;transition:all var(--t-fast); &:hover{color:var(--c-text);} &.active{color:var(--brand-text);border-bottom-color:var(--brand);} }

    .plans-grid { display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:var(--sp-3); }
    .plan-card { background:var(--c-surface);border:1px solid var(--c-border);border-radius:var(--r-2xl);padding:var(--card-pad);display:flex;flex-direction:column;gap:var(--sp-2);position:relative;transition:transform var(--t-base),box-shadow var(--t-base); &:hover{transform:translateY(-4px);box-shadow:0 12px 32px rgba(0,0,0,.12);} }
    .plan-highlight { border-color:var(--brand);box-shadow:0 0 0 2px var(--brand-alpha); }
    .plan-badge { position:absolute;top:-12px;left:50%;transform:translateX(-50%);background:var(--brand-dark);color:white;font-size:11px;font-weight:700;padding:3px 12px;border-radius:999px;white-space:nowrap; }
    .plan-header { padding-top:4px; }
    .plan-name { font-size:18px;font-weight:800;color:var(--c-text);margin-bottom:6px; }
    .plan-price { display:flex;align-items:baseline;gap:2px; }
    .plan-currency { font-size:16px;font-weight:700;color:var(--c-text-2); }
    .plan-amount { font-size:32px;font-weight:900;letter-spacing:-1px;color:var(--c-text); }
    .plan-period { font-size:13px;color:var(--c-text-2);margin-left:2px; }
    .plan-meta { display:flex;flex-wrap:wrap;gap:6px; }
    .plan-chip { display:inline-flex;align-items:center;gap:4px;background:var(--c-surface-2);border-radius:999px;padding:3px 10px;font-size:11px;font-weight:600;color:var(--c-text-2); mat-icon{font-size:13px;} }
    .plan-features { list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:6px;flex:1; li{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--c-text-2); mat-icon{font-size:16px;color:var(--success-text);flex-shrink:0;}} }
    .plan-actions { border-top:1px solid var(--c-border);padding-top:var(--sp-2);margin-top:auto;display:flex;gap:8px; }
    .danger-btn { color:var(--danger-text) !important; }

    .data-table { width:100%;border-collapse:collapse; th{padding:12px 16px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:var(--c-text-3);border-bottom:1px solid var(--c-border);text-align:left;} td{padding:12px 16px;font-size:13px;border-bottom:1px solid var(--c-border);vertical-align:middle;} tr:last-child td{border-bottom:none;} tr:hover td{background:var(--c-surface-2);} }
    .text-danger { color:var(--danger-text);font-weight:700; }
    .text-warn { color:var(--warning-text);font-weight:700; }

    .panel-backdrop { position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:100; }
    .slide-panel { position:fixed;top:0;right:0;bottom:0;width:480px;max-width:100vw;background:var(--c-surface);z-index:101;display:flex;flex-direction:column;box-shadow:-8px 0 32px rgba(0,0,0,.15); }
    @keyframes slideIn { from{transform:translateX(100%)} to{transform:translateX(0)} }
    .animate-slide-in { animation:slideIn .25s ease-out; }
    .panel-header { display:flex;align-items:flex-start;justify-content:space-between;padding:var(--card-pad);border-bottom:1px solid var(--c-border); }
    .panel-title { font-size:17px;font-weight:800;color:var(--c-text); }
    .panel-subtitle { font-size:12px;color:var(--c-text-2);margin-top:2px; }
    .panel-body { flex:1;overflow-y:auto;padding:var(--card-pad);display:flex;flex-direction:column;gap:var(--sp-2); }
    .panel-footer { display:flex;gap:var(--sp-2);justify-content:flex-end;padding-top:var(--sp-2);border-top:1px solid var(--c-border);margin-top:auto; }
    .icon-btn { background:none;border:none;cursor:pointer;padding:4px;color:var(--c-text-3);display:flex;align-items:center;border-radius:var(--r-md); &:hover{background:var(--c-surface-2);color:var(--c-text);} }
    .toggle-row { display:flex;align-items:center;gap:8px;padding:8px 0;font-size:13px;color:var(--c-text-2);cursor:pointer; input{cursor:pointer;} }
    .form-grid-3 { display:grid;grid-template-columns:repeat(3,1fr);gap:var(--sp-2); }
  `]
})
export class SubscriptionsComponent implements OnInit {

  activeTab = 'Plans';
  tabs = ['Plans', 'Active Subscriptions', 'Expiring Soon'];

  plansLoading   = false;
  subsLoading    = false;
  statsLoading   = false;
  saving         = false;

  plans: SubscriptionPlan[] = [];
  activeSubscriptions: StudioSubscription[] = [];
  stats: AdminSubscriptionStats | null = null;

  // Panels
  showPanel       = false;
  showExtendPanel = false;
  editingPlan: SubscriptionPlan | null = null;
  selectedSub: StudioSubscription | null = null;
  planForm!: FormGroup;
  extendForm!: FormGroup;

  constructor(
    private subsService: SubscriptionService,
    private fb: FormBuilder,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadStats();
    this.loadPlans();
  }

  switchTab(tab: string): void {
    this.activeTab = tab;
    if (tab === 'Active Subscriptions' && !this.activeSubscriptions.length) {
      this.loadActiveSubscriptions();
    }
  }

  // ── Data loaders ────────────────────────────────────────────────────────────

  private loadStats(): void {
    this.statsLoading = true;
    this.subsService.getAdminStats().subscribe({
      next: res => {
        if (res.success) this.stats = res.data;
        this.statsLoading = false;
      },
      error: () => { this.statsLoading = false; }
    });
  }

  private loadPlans(): void {
    this.plansLoading = true;
    this.subsService.getAllPlans().subscribe({
      next: res => {
        if (res.success) this.plans = res.data;
        this.plansLoading = false;
      },
      error: () => { this.plansLoading = false; }
    });
  }

  private loadActiveSubscriptions(): void {
    this.subsLoading = true;
    this.subsService.getAllActiveSubscriptions().subscribe({
      next: res => {
        if (res.success) this.activeSubscriptions = res.data;
        this.subsLoading = false;
      },
      error: () => { this.subsLoading = false; }
    });
  }

  // ── Plan panel ───────────────────────────────────────────────────────────────

  openNewPlan(): void {
    this.editingPlan = null;
    this.planForm = this.fb.group({
      planName:     ['', [Validators.required, Validators.maxLength(100)]],
      planKey:      ['', [Validators.required, Validators.maxLength(50)]],
      price:        [0,  [Validators.required, Validators.min(0)]],
      durationDays: [30],
      maxEmployees: [null],
      maxOrders:    [null],
      maxStorageGb: [null],
      trial:        [false],
      highlight:    [false],
      activeStatus: [true],
      featuresText: [''],
      sortOrder:    [0]
    });
    this.showPanel = true;
  }

  editPlan(plan: SubscriptionPlan): void {
    this.editingPlan = plan;
    this.planForm = this.fb.group({
      planName:     [plan.planName,     [Validators.required]],
      planKey:      [plan.planKey,      [Validators.required]],
      price:        [plan.price,        [Validators.required, Validators.min(0)]],
      durationDays: [plan.durationDays],
      maxEmployees: [plan.maxEmployees],
      maxOrders:    [plan.maxOrders],
      maxStorageGb: [plan.maxStorageGb],
      trial:        [plan.trial],
      highlight:    [plan.highlight],
      activeStatus: [plan.activeStatus],
      featuresText: [plan.features.join('\n')],
      sortOrder:    [plan.sortOrder]
    });
    this.showPanel = true;
  }

  closePanel(): void { this.showPanel = false; this.editingPlan = null; }

  submitPlan(): void {
    if (this.planForm.invalid) { this.planForm.markAllAsTouched(); return; }
    this.saving = true;
    const v = this.planForm.value;
    const req: PlanRequest = { ...v };

    const obs = this.editingPlan
      ? this.subsService.updatePlan(this.editingPlan.planId, req)
      : this.subsService.createPlan(req);

    obs.subscribe({
      next: res => {
        if (res.success) {
          this.toastr.success(this.editingPlan ? 'Plan updated' : 'Plan created');
          this.loadPlans();
          this.closePanel();
        }
        this.saving = false;
      },
      error: () => { this.saving = false; this.toastr.error('Operation failed'); }
    });
  }

  confirmDeletePlan(plan: SubscriptionPlan): void {
    if (!confirm(`Delete plan "${plan.planName}"? This cannot be undone.`)) return;
    this.subsService.deletePlan(plan.planId).subscribe({
      next: () => { this.toastr.success('Plan deleted'); this.loadPlans(); },
      error: () => this.toastr.error('Delete failed')
    });
  }

  // ── Extend panel ─────────────────────────────────────────────────────────────

  openExtend(sub: StudioSubscription): void {
    this.selectedSub = sub;
    this.extendForm = this.fb.group({
      days:       [30, [Validators.required, Validators.min(1)]],
      adminNotes: ['']
    });
    this.showExtendPanel = true;
  }

  closeExtend(): void { this.showExtendPanel = false; this.selectedSub = null; }

  submitExtend(): void {
    if (this.extendForm.invalid || !this.selectedSub) return;
    this.saving = true;
    const { days, adminNotes } = this.extendForm.value;
    this.subsService.extendSubscription(this.selectedSub.subscriptionId, days, adminNotes).subscribe({
      next: res => {
        if (res.success) {
          this.toastr.success('Subscription extended');
          this.loadActiveSubscriptions();
          this.loadStats();
          this.closeExtend();
        }
        this.saving = false;
      },
      error: () => { this.saving = false; this.toastr.error('Extension failed'); }
    });
  }

  suspend(sub: StudioSubscription): void {
    const reason = prompt(`Reason for suspending ${sub.studioName}?`);
    if (reason === null) return;
    this.subsService.suspendSubscription(sub.subscriptionId, reason).subscribe({
      next: () => { this.toastr.success('Subscription suspended'); this.loadActiveSubscriptions(); },
      error: () => this.toastr.error('Suspend failed')
    });
  }
}
