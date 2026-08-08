import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-system-reports',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule],
  template: `
    <div class="page-wrapper">

      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">Platform Reports</h1>
          <p class="page-subtitle">Analytics, performance metrics and business intelligence</p>
        </div>
        <button class="btn-secondary btn-sm">
          <mat-icon>download</mat-icon> Export
        </button>
      </div>

      <!-- Report Categories -->
      <div class="reports-grid stagger-children animate-fade-up">
        @for (r of reportCategories; track r.title) {
          <div class="report-card" (click)="activeReport = r.title" [class.active]="activeReport === r.title">
            <div class="rc-icon" [style.background]="r.color">
              <mat-icon>{{ r.icon }}</mat-icon>
            </div>
            <div class="rc-info">
              <div class="rc-title">{{ r.title }}</div>
              <div class="rc-desc">{{ r.desc }}</div>
            </div>
            <span class="rc-tag">{{ r.tag }}</span>
          </div>
        }
      </div>

      <div class="card animate-fade-up" style="padding:0;overflow:hidden;margin-top:var(--sp-3)">
        <div class="coming-soon">
          <div class="cs-icon" style="background:linear-gradient(135deg,#06b6d4,#3b82f6)">
            <mat-icon>bar_chart</mat-icon>
          </div>
          <h3>{{ activeReport }}</h3>
          <p>The <strong>{{ activeReport }}</strong> report module is being developed. Detailed analytics with charts, tables and export options will appear here.</p>
          <a routerLink="/system-admin/dashboard" class="btn-secondary btn-sm">
            <mat-icon>arrow_back</mat-icon> Back to Dashboard
          </a>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .page-header { display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:var(--sp-2); margin-bottom:var(--sp-4); }
    .reports-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:var(--sp-2); margin-bottom:0; }
    @media (max-width:900px) { .reports-grid { grid-template-columns:repeat(2,1fr); } }
    @media (max-width:600px) { .reports-grid { grid-template-columns:1fr; } }
    .report-card { display:flex; align-items:center; gap:12px; padding:16px; border-radius:var(--r-xl); background:var(--c-surface); border:1.5px solid var(--c-border); cursor:pointer; transition:all var(--t-fast); &:hover { border-color:var(--brand); background:var(--brand-alpha); } &.active { border-color:var(--brand); background:var(--brand-alpha); } }
    .rc-icon { width:42px; height:42px; border-radius:var(--r-md); display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { font-size:20px; color:white; } }
    .rc-info { flex:1; min-width:0; }
    .rc-title { font-size:13px; font-weight:700; color:var(--c-text); }
    .rc-desc { font-size:11px; color:var(--c-text-2); margin-top:2px; }
    .rc-tag { font-size:10px; font-weight:700; padding:2px 8px; border-radius:var(--r-full); background:var(--brand-alpha); color:var(--brand); flex-shrink:0; }
    .coming-soon { display:flex; flex-direction:column; align-items:center; justify-content:center; padding:80px 40px; text-align:center; gap:var(--sp-2); }
    .cs-icon { width:64px; height:64px; border-radius:var(--r-xl); display:flex; align-items:center; justify-content:center; mat-icon { font-size:32px; color:white; } }
    .coming-soon h3 { font-size:20px; font-weight:800; color:var(--c-text); margin:0; }
    .coming-soon p { font-size:14px; color:var(--c-text-2); max-width:420px; line-height:1.7; margin:0; }
  `]
})
export class SystemReportsComponent {
  activeReport = 'Studio Growth';

  reportCategories = [
    { title: 'Studio Growth',        desc: 'New registrations over time',         icon: 'trending_up',      color: 'linear-gradient(135deg,#6366f1,#8b5cf6)', tag: 'Analytics' },
    { title: 'Revenue Analytics',    desc: 'Subscription and billing reports',     icon: 'currency_rupee',   color: 'linear-gradient(135deg,#10b981,#059669)', tag: 'Finance' },
    { title: 'Subscription Stats',   desc: 'Plan distribution and churn',          icon: 'card_membership',  color: 'linear-gradient(135deg,#3b82f6,#6366f1)', tag: 'Billing' },
    { title: 'Storage Analytics',    desc: 'Usage patterns and forecasts',         icon: 'storage',          color: 'linear-gradient(135deg,#a855f7,#ec4899)', tag: 'Usage' },
    { title: 'Most Active Studios',  desc: 'Top studios by orders and activity',   icon: 'star',             color: 'linear-gradient(135deg,#f59e0b,#f97316)', tag: 'Activity' },
    { title: 'Most Active Users',    desc: 'Engagement and login frequency',       icon: 'person',           color: 'linear-gradient(135deg,#06b6d4,#3b82f6)', tag: 'Users' },
  ];
}
