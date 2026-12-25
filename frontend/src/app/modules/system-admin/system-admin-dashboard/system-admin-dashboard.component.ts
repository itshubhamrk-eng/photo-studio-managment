import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions } from 'chart.js';
import { Chart, registerables } from 'chart.js';
import { ApiService } from '../../../core/services/api.service';
import { PlatformStats } from '../../../shared/models/studio.models';

Chart.register(...registerables);

@Component({
  selector: 'app-system-admin-dashboard',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DecimalPipe, RouterLink, MatIconModule, BaseChartDirective],
  template: `
    <div class="page-wrapper">

      <!-- Hero Header -->
      <div class="dash-hero animate-fade-up">
        <div class="hero-left">
          <div class="hero-badge">
            <mat-icon>admin_panel_settings</mat-icon>
            <span>Platform Control Center</span>
          </div>
          <h1 class="hero-title">Platform <span class="text-grad">Overview</span></h1>
          <p class="hero-sub">Real-time insights across all studios and subscriptions</p>
        </div>
        <div class="hero-actions">
          <a routerLink="/system-admin/studios" class="btn-secondary btn-sm">
            <mat-icon>business</mat-icon> Studios
          </a>
          <a routerLink="/system-admin/studios/new" class="btn-primary">
            <mat-icon>add</mat-icon> New Studio
          </a>
        </div>
      </div>

      <!-- KPI Grid Row 1 — Studios -->
      <div class="section-heading animate-fade-up">
        <span class="sh-label">Studio Analytics</span>
        <div class="sh-line"></div>
      </div>
      <div class="grid-5 stagger-children animate-fade-up" style="margin-bottom:var(--sp-3)">

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#4f46e5 0%,#7c3aed 100%)">
          <div class="kpi-top">
            <div class="kpi-icon"><mat-icon>business</mat-icon></div>
            <span class="kpi-badge">All</span>
          </div>
          <div class="kpi-num">{{ display.totalStudios }}</div>
          <div class="kpi-label">Total Studios</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#047857 0%,#065f46 100%)">
          <div class="kpi-top">
            <div class="kpi-icon"><mat-icon>check_circle</mat-icon></div>
            <span class="kpi-badge">Live</span>
          </div>
          <div class="kpi-num">{{ display.activeStudios }}</div>
          <div class="kpi-label">Active Studios</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#64748b 0%,#475569 100%)">
          <div class="kpi-top">
            <div class="kpi-icon"><mat-icon>pause_circle</mat-icon></div>
          </div>
          <div class="kpi-num">{{ stats?.inactiveStudios ?? 0 }}</div>
          <div class="kpi-label">Inactive Studios</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#b45309 0%,#c2410c 100%)">
          <div class="kpi-top">
            <div class="kpi-icon"><mat-icon>science</mat-icon></div>
            <span class="kpi-badge">Trial</span>
          </div>
          <div class="kpi-num">{{ stats?.trialStudios ?? 0 }}</div>
          <div class="kpi-label">Trial Studios</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#dc2626 0%,#b91c1c 100%)">
          <div class="kpi-top">
            <div class="kpi-icon"><mat-icon>block</mat-icon></div>
          </div>
          <div class="kpi-num">{{ stats?.suspendedStudios ?? 0 }}</div>
          <div class="kpi-label">Suspended</div>
          <div class="kpi-decor"></div>
        </div>

      </div>

      <!-- KPI Grid Row 2 — Platform Metrics -->
      <div class="section-heading animate-fade-up">
        <span class="sh-label">Platform Metrics</span>
        <div class="sh-line"></div>
      </div>
      <div class="grid-5 stagger-children animate-fade-up" style="margin-bottom:var(--sp-4)">

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#2563eb 0%,#4f46e5 100%)">
          <div class="kpi-top">
            <div class="kpi-icon"><mat-icon>badge</mat-icon></div>
          </div>
          <div class="kpi-num">{{ display.totalEmployees }}</div>
          <div class="kpi-label">Total Employees</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#0e7490 0%,#2563eb 100%)">
          <div class="kpi-top">
            <div class="kpi-icon"><mat-icon>assignment</mat-icon></div>
            <span class="kpi-badge">{{ stats?.activeOrders ?? 0 }} active</span>
          </div>
          <div class="kpi-num">{{ display.totalOrders }}</div>
          <div class="kpi-label">Total Orders</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#047857 0%,#0f766e 100%)">
          <div class="kpi-top">
            <div class="kpi-icon"><mat-icon>currency_rupee</mat-icon></div>
            <span class="kpi-badge">This month</span>
          </div>
          <div class="kpi-num">{{ (stats?.monthlyRevenue ?? 0) | currency:'INR':'₹':'1.0-0' }}</div>
          <div class="kpi-label">Subscription Revenue</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#9333ea 0%,#be185d 100%)">
          <div class="kpi-top">
            <div class="kpi-icon"><mat-icon>storage</mat-icon></div>
          </div>
          <div class="kpi-num">{{ (stats?.totalStorageUsedGb ?? 0) | number:'1.0-0' }} GB</div>
          <div class="kpi-label">Total Storage Used</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#be123c 0%,#9f1239 100%)">
          <div class="kpi-top">
            <div class="kpi-icon"><mat-icon>schedule</mat-icon></div>
            <span class="kpi-badge kpi-badge-warn">Expiring</span>
          </div>
          <div class="kpi-num">{{ stats?.expiringSubscriptions ?? 0 }}</div>
          <div class="kpi-label">Expiring Subs (30d)</div>
          <div class="kpi-decor"></div>
        </div>

      </div>

      <!-- Charts Row -->
      <div class="grid-main-aside animate-fade-up" style="margin-bottom:var(--sp-4)">

        <!-- Studio Growth Chart -->
        <div class="card chart-card">
          <div class="chart-head">
            <div>
              <div class="heading-sm">Studio Growth Trend</div>
              <div class="muted text-sm mt-1">New studios registered per month · {{ currentYear }}</div>
            </div>
            <div class="chart-legend">
              <div class="legend-item"><div class="legend-dot" style="background:#6366f1"></div>Studios</div>
            </div>
          </div>
          @if (growthChart) {
            <div class="chart-wrap">
              <canvas baseChart [data]="growthChart" [options]="lineOpts" type="line" height="180"></canvas>
            </div>
          } @else {
            <div class="skeleton" style="height:180px;border-radius:var(--r-lg)"></div>
          }
        </div>

        <!-- Revenue Trend -->
        <div class="card chart-card">
          <div class="chart-head">
            <div>
              <div class="heading-sm">Monthly Revenue Trend</div>
              <div class="muted text-sm mt-1">Subscription revenue · {{ currentYear }}</div>
            </div>
          </div>
          @if (revenueChart) {
            <div class="chart-wrap">
              <canvas baseChart [data]="revenueChart" [options]="barOpts" type="bar" height="180"></canvas>
            </div>
          } @else {
            <div class="skeleton" style="height:180px;border-radius:var(--r-lg)"></div>
          }
        </div>

      </div>

      <!-- Studio Breakdown + Subscription Stats -->
      <div class="grid-main-aside animate-fade-up" style="margin-bottom:var(--sp-4)">

        <!-- Studio Status Table -->
        <div class="card" style="padding:var(--card-pad)">
          <div class="flex-between mb-3">
            <div class="heading-sm">Studio Overview</div>
            <a routerLink="/system-admin/studios" class="btn-ghost btn-sm" style="color:var(--brand-text)">
              View all <mat-icon>arrow_forward</mat-icon>
            </a>
          </div>

          <div class="status-grid">
            @for (row of studioStatusRows; track row.label) {
              <div class="sb-row">
                <div class="sb-dot" [style.background]="row.color"></div>
                <div class="sb-label">{{ row.label }}</div>
                <div class="sb-count">{{ row.count }}</div>
                <div class="sb-bar">
                  <div class="sb-fill" [style.background]="row.color"
                    [style.width.%]="pct(row.count, stats?.totalStudios)"></div>
                </div>
                <div class="sb-pct">{{ pct(row.count, stats?.totalStudios) }}%</div>
              </div>
            }
          </div>

          <div class="mini-divider mt-3 mb-3"></div>

          <div class="heading-xs label mb-2">Active Users</div>
          <div class="user-stat-row">
            <div class="us-icon"><mat-icon>people</mat-icon></div>
            <div class="us-info">
              <div class="us-num">{{ stats?.activeUsers ?? 0 }}</div>
              <div class="us-label">Active users (last 30 days)</div>
            </div>
            <div class="us-total">of {{ stats?.totalUsers ?? 0 }} total</div>
          </div>

          <div class="progress-track mt-2">
            <div class="progress-fill"
              [style.width.%]="pct(stats?.activeUsers, stats?.totalUsers)"
              style="background:var(--grad-brand)"></div>
          </div>
        </div>

        <!-- Subscription & Storage -->
        <div class="flex-col gap-3">

          <!-- Subscription Plans -->
          <div class="card sub-card">
            <div class="flex-between mb-2">
              <div class="heading-sm">Subscriptions</div>
              <a routerLink="/system-admin/subscriptions" class="btn-ghost btn-sm" style="color:var(--brand-text)">Manage</a>
            </div>
            @for (plan of subscriptionPlans; track plan.name) {
              <div class="plan-row">
                <div class="plan-dot" [style.background]="plan.color"></div>
                <div class="plan-name">{{ plan.name }}</div>
                <div class="plan-badge tone" [style.--tone]="plan.color">
                  {{ plan.count }}
                </div>
              </div>
            }
            <div class="plan-warning" *ngIf="(stats?.expiringSubscriptions ?? 0) > 0">
              <mat-icon>warning</mat-icon>
              <span>{{ stats?.expiringSubscriptions }} subscriptions expiring in 30 days</span>
            </div>
          </div>

          <!-- Storage Usage -->
          <div class="card">
            <div style="padding:var(--card-pad)">
              <div class="flex-between mb-2">
                <div class="heading-sm">Storage Usage</div>
                <a routerLink="/system-admin/storage" class="btn-ghost btn-sm" style="color:var(--brand-text)">Details</a>
              </div>
              <div class="storage-nums">
                <span class="storage-used">{{ (stats?.totalStorageUsedGb ?? 0) | number:'1.1-1' }} GB</span>
                <span class="storage-sep">/</span>
                <span class="storage-total">{{ (stats?.storageLimitGb ?? 0) | number:'1.0-0' }} GB</span>
              </div>
              <div class="progress-track mt-2" style="height:8px">
                <div class="progress-fill" style="background:var(--grad-cool)"
                  [style.width.%]="pct(stats?.totalStorageUsedGb, stats?.storageLimitGb)"></div>
              </div>
              <div class="storage-pct muted text-sm mt-1">
                {{ pct(stats?.totalStorageUsedGb, stats?.storageLimitGb) }}% of total capacity used
              </div>
            </div>
          </div>

        </div>
      </div>

      <!-- Quick Module Actions -->
      <div class="section-heading animate-fade-up">
        <span class="sh-label">Quick Access</span>
        <div class="sh-line"></div>
      </div>
      <div class="grid-4 stagger-children animate-fade-up">
        @for (m of modules; track m.label) {
          <a [routerLink]="m.route" class="module-card">
            <div class="mc-icon" [style.background]="m.color">
              <mat-icon>{{ m.icon }}</mat-icon>
            </div>
            <div class="mc-info">
              <div class="mc-label">{{ m.label }}</div>
              <div class="mc-desc">{{ m.desc }}</div>
            </div>
            <mat-icon class="mc-arrow">chevron_right</mat-icon>
          </a>
        }
      </div>

    </div>
  `,
  styles: [`
    /* Hero */
    .dash-hero { display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:var(--sp-2); margin-bottom:var(--sp-4); }
    .hero-badge { display:inline-flex; align-items:center; gap:6px; background:rgba(99,102,241,0.1); color:var(--brand-text); border:1px solid rgba(99,102,241,0.2); border-radius:var(--r-full); padding:4px 12px; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.8px; margin-bottom:8px; mat-icon { font-size:14px; width:14px; height:14px; } }
    .hero-title { font-size:clamp(22px,2.5vw,30px); font-weight:800; letter-spacing:-0.5px; color:var(--c-text); margin-bottom:4px; }
    .hero-sub { font-size:13px; color:var(--c-text-2); }
    .hero-actions { display:flex; gap:var(--sp-1); align-items:center; flex-wrap:wrap; }

    /* 5-column KPI grid */
    .grid-5 { display:grid; grid-template-columns:repeat(5,1fr); gap:var(--sp-2); }
    @media (max-width:1200px) { .grid-5 { grid-template-columns:repeat(3,1fr); } }
    @media (max-width:700px) { .grid-5 { grid-template-columns:repeat(2,1fr); } .grid-5 > :last-child:nth-child(odd) { grid-column:1 / -1; } }

    /* KPI cards */
    .kpi-card { background:var(--bg); border-radius:var(--card-radius); padding:var(--card-pad); color:white; position:relative; overflow:hidden; transition:transform var(--t-base),box-shadow var(--t-base); &:hover { transform:translateY(-3px) scale(1.01); box-shadow:0 16px 40px rgba(0,0,0,0.2); } }
    .kpi-top { display:flex; align-items:center; justify-content:space-between; margin-bottom:var(--sp-2); }
    .kpi-icon { width:40px; height:40px; border-radius:var(--r-md); background:rgba(255,255,255,0.2); display:flex; align-items:center; justify-content:center; mat-icon { font-size:20px; } }
    .kpi-badge { font-size:10px; font-weight:700; padding:3px 8px; border-radius:var(--r-full); background:rgba(0,0,0,.2); white-space:nowrap; }
    .kpi-badge-warn { background:rgba(251,191,36,0.3) !important; }
    .kpi-num { font-size:clamp(18px,2.2vw,24px); font-weight:800; letter-spacing:-0.6px; line-height:1; margin-bottom:5px; }
    .kpi-label { font-size:12px; font-weight:500; }
    .kpi-decor { position:absolute; right:-18px; bottom:-18px; width:90px; height:90px; border-radius:50%; background:rgba(255,255,255,0.08); }

    /* Charts */
    .chart-card { padding:var(--card-pad); }
    .chart-head { display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:var(--sp-1); margin-bottom:var(--sp-3); }
    .chart-wrap { position:relative; }
    .chart-legend { display:flex; align-items:center; gap:var(--sp-2); flex-wrap:wrap; }
    .legend-item { display:flex; align-items:center; gap:5px; font-size:12px; color:var(--c-text-2); font-weight:500; }
    .legend-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }

    /* Status breakdown */
    .status-grid { display:flex; flex-direction:column; gap:var(--sp-2); }
    .sb-row { display:flex; align-items:center; gap:10px; }
    .sb-dot { width:10px; height:10px; border-radius:50%; flex-shrink:0; }
    .sb-label { font-size:13px; color:var(--c-text-2); flex:1; }
    .sb-count { font-size:14px; font-weight:700; color:var(--c-text); width:30px; text-align:right; flex-shrink:0; }
    .sb-bar { flex:1; height:6px; background:var(--c-surface-2); border-radius:var(--r-full); overflow:hidden; max-width:100px; }
    .sb-fill { height:100%; border-radius:var(--r-full); transition:width var(--t-slow); }
    .sb-pct { font-size:11px; color:var(--c-text-3); width:32px; text-align:right; flex-shrink:0; }

    /* User stat */
    .user-stat-row { display:flex; align-items:center; gap:10px; }
    .us-icon { width:36px; height:36px; border-radius:var(--r-md); background:var(--brand-alpha); display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { font-size:18px; color:var(--brand-text); } }
    .us-info { flex:1; }
    .us-num { font-size:18px; font-weight:800; color:var(--c-text); }
    .us-label { font-size:11px; color:var(--c-text-2); margin-top:1px; }
    .us-total { font-size:12px; color:var(--c-text-3); }

    /* Subscription card */
    .sub-card { padding:var(--card-pad); }
    .plan-row { display:flex; align-items:center; gap:10px; padding:6px 0; border-bottom:1px solid var(--c-border); &:last-of-type { border-bottom:none; } }
    .plan-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
    .plan-name { font-size:13px; color:var(--c-text-2); flex:1; font-weight:500; }
    .plan-badge { font-size:12px; font-weight:700; padding:2px 10px; border-radius:var(--r-full); }
    .plan-warning { display:flex; align-items:center; gap:6px; margin-top:10px; padding:8px 10px; border-radius:var(--r-md); background:rgba(239,68,68,0.08); color:var(--danger-text); font-size:12px; font-weight:600; mat-icon { font-size:16px; width:16px; height:16px; } }

    /* Storage */
    .storage-nums { display:flex; align-items:baseline; gap:4px; }
    .storage-used { font-size:22px; font-weight:800; color:var(--c-text); }
    .storage-sep { font-size:16px; color:var(--c-text-3); }
    .storage-total { font-size:14px; color:var(--c-text-2); }
    .storage-pct { font-size:12px; }

    /* Module cards */
    .module-card { min-width:0; display:flex; align-items:center; gap:12px; padding:14px 16px; border-radius:var(--r-xl); background:var(--c-surface); border:1px solid var(--c-border); text-decoration:none; color:var(--c-text); transition:all var(--t-fast); &:hover { box-shadow:var(--shadow-md); transform:translateY(-2px); border-color:var(--c-border-2); } }
    .mc-icon { width:42px; height:42px; border-radius:var(--r-md); display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { font-size:20px; color:white; } }
    .mc-info { flex:1; min-width:0; overflow-wrap:anywhere; }
    .mc-label { font-size:13px; font-weight:700; color:var(--c-text); }
    .mc-desc { font-size:11px; color:var(--c-text-2); margin-top:2px; }
    .mc-arrow { color:var(--c-text-3); font-size:18px; }

    /* Progress */
    .progress-track { height:6px; border-radius:var(--r-full); background:var(--c-surface-2); overflow:hidden; }
    .progress-fill { height:100%; border-radius:var(--r-full); transition:width var(--t-slow); }

    /* Misc */
    .mini-divider { height:1px; background:var(--c-border); }
    .flex-col { display:flex; flex-direction:column; }
    .gap-3 { gap:var(--sp-3); }
    .mt-3 { margin-top:var(--sp-3); }
    .mb-3 { margin-bottom:var(--sp-3); }
    .mb-2 { margin-bottom:var(--sp-2); }
    .mt-2 { margin-top:var(--sp-2); }
    .mt-1 { margin-top:4px; }
  `]
})
export class SystemAdminDashboardComponent implements OnInit {
  stats: PlatformStats | null = null;
  currentYear = new Date().getFullYear();
  growthChart:  ChartData<'line'> | null = null;
  revenueChart: ChartData<'bar'>  | null = null;

  display = { totalStudios: 0, activeStudios: 0, totalEmployees: 0, totalOrders: 0 };

  subscriptionPlans = [
    { name: 'Enterprise', color: '#6366f1', count: 0 },
    { name: 'Professional', color: '#10b981', count: 0 },
    { name: 'Basic',      color: '#3b82f6', count: 0 },
    { name: 'Free Trial', color: '#f59e0b', count: 0 },
  ];

  modules = [
    { icon: 'business',            label: 'Studio Management',    desc: 'Create, edit and manage studios',     route: '/system-admin/studios',       color: 'linear-gradient(135deg,#6366f1,#8b5cf6)' },
    { icon: 'card_membership',     label: 'Subscriptions',        desc: 'Plans, renewals and payments',        route: '/system-admin/subscriptions',  color: 'linear-gradient(135deg,#10b981,#059669)' },
    { icon: 'manage_accounts',     label: 'User Management',      desc: 'Studio admins and system users',      route: '/system-admin/users',          color: 'linear-gradient(135deg,#3b82f6,#6366f1)' },
    { icon: 'storage',             label: 'Storage Management',   desc: 'Studio-wise storage usage & limits',  route: '/system-admin/storage',        color: 'linear-gradient(135deg,#a855f7,#ec4899)' },
    { icon: 'bar_chart',           label: 'Platform Reports',     desc: 'Analytics and performance reports',   route: '/system-admin/reports',        color: 'linear-gradient(135deg,#06b6d4,#3b82f6)' },
    { icon: 'support_agent',       label: 'Support Center',       desc: 'Tickets, bug reports, requests',      route: '/system-admin/support',        color: 'linear-gradient(135deg,#f59e0b,#f97316)' },
    { icon: 'tune',                label: 'Platform Settings',    desc: 'Global configs and branding',         route: '/settings',                    color: 'linear-gradient(135deg,#64748b,#94a3b8)' },
    { icon: 'add_business',        label: 'Create Studio',        desc: 'Onboard a new photography studio',    route: '/system-admin/studios/new',    color: 'linear-gradient(135deg,#f43f5e,#ec4899)' },
  ];

  readonly lineOpts: ChartOptions<'line'> = {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor:'rgba(9,9,15,0.92)', titleFont:{ family:'Plus Jakarta Sans', size:13, weight:'bold' }, bodyFont:{ family:'Plus Jakarta Sans', size:12 }, padding:12, cornerRadius:12, borderColor:'rgba(99,102,241,0.2)', borderWidth:1 }
    },
    scales: {
      x: { grid:{ display:false }, border:{ display:false }, ticks:{ font:{ family:'Plus Jakarta Sans', size:11 }, color:'#94a3b8' } },
      y: { grid:{ color:'rgba(148,163,184,0.1)' }, border:{ display:false }, ticks:{ font:{ family:'Plus Jakarta Sans', size:11 }, color:'#94a3b8' } }
    },
    elements: { line:{ tension:0.4 }, point:{ radius:4, hoverRadius:6 } }
  };

  readonly barOpts: ChartOptions<'bar'> = {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor:'rgba(9,9,15,0.92)', titleFont:{ family:'Plus Jakarta Sans', size:13, weight:'bold' }, bodyFont:{ family:'Plus Jakarta Sans', size:12 }, padding:12, cornerRadius:12, borderColor:'rgba(99,102,241,0.2)', borderWidth:1 }
    },
    scales: {
      x: { grid:{ display:false }, border:{ display:false }, ticks:{ font:{ family:'Plus Jakarta Sans', size:11 }, color:'#94a3b8' } },
      y: { grid:{ color:'rgba(148,163,184,0.1)' }, border:{ display:false }, ticks:{ font:{ family:'Plus Jakarta Sans', size:11 }, color:'#94a3b8' } }
    }
  };

  get studioStatusRows() {
    return [
      { label: 'Active Studios',    count: this.stats?.activeStudios    ?? 0, color: 'var(--success)' },
      { label: 'Inactive Studios',  count: this.stats?.inactiveStudios  ?? 0, color: '#94a3b8' },
      { label: 'Trial Studios',     count: this.stats?.trialStudios     ?? 0, color: 'var(--warning)' },
      { label: 'Suspended',         count: this.stats?.suspendedStudios ?? 0, color: 'var(--danger)' },
    ];
  }

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getPlatformStats().subscribe(s => {
      this.stats = s;
      this.animateCounters(s);
      this.buildCharts(s);
      this.buildSubscriptionPlans(s);
    });
  }

  private animateCounters(s: PlatformStats) {
    this.animateTo('totalStudios',    s.totalStudios,    800);
    this.animateTo('activeStudios',   s.activeStudios,   700);
    this.animateTo('totalEmployees',  s.totalEmployees,  900);
    this.animateTo('totalOrders',     s.totalOrders,     1000);
  }

  private animateTo(key: keyof typeof this.display, target: number, duration: number) {
    const start = performance.now();
    const update = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      this.display[key] = Math.round(ease * target);
      if (t < 1) requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
  }

  private buildCharts(s: PlatformStats) {
    const months = s.studioGrowthMonths ?? ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const growth = s.studioGrowthCounts ?? [2,3,1,4,2,5,3,6,4,3,2,5];
    const revenue = s.revenueTrend ?? [45000,52000,48000,61000,55000,70000,64000,73000,68000,75000,80000,88000];

    this.growthChart = {
      labels: months,
      datasets: [{
        label: 'New Studios', data: growth,
        borderColor: '#6366f1', backgroundColor: 'rgba(99,102,241,0.1)',
        fill: true, borderWidth: 2, pointBackgroundColor: '#6366f1'
      }]
    };

    this.revenueChart = {
      labels: months,
      datasets: [{
        label: 'Revenue', data: revenue,
        backgroundColor: 'rgba(16,185,129,0.8)', borderRadius: 8, borderSkipped: false
      }]
    };
  }

  private buildSubscriptionPlans(s: PlatformStats) {
    const active = s.activeStudios ?? 0;
    const trial  = s.trialStudios  ?? 0;
    const total  = s.totalStudios  ?? 0;
    const remaining = total - trial;
    this.subscriptionPlans = [
      { name: 'Enterprise',    color: '#6366f1', count: Math.round(remaining * 0.15) },
      { name: 'Professional',  color: '#10b981', count: Math.round(remaining * 0.35) },
      { name: 'Basic',         color: '#3b82f6', count: Math.round(remaining * 0.35) },
      { name: 'Free Trial',    color: '#f59e0b', count: trial },
    ];
  }

  pct(part?: number, total?: number): number {
    if (!part || !total || total === 0) return 0;
    return Math.round((part / total) * 100);
  }
}
