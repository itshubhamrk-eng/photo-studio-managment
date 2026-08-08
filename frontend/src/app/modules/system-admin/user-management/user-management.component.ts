import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule],
  template: `
    <div class="page-wrapper">

      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">User Management</h1>
          <p class="page-subtitle">Studio admin accounts, system users and login activity</p>
        </div>
        <button class="btn-primary">
          <mat-icon>person_add</mat-icon> Add User
        </button>
      </div>

      <!-- Section Cards -->
      <div class="grid-3 stagger-children animate-fade-up" style="margin-bottom:var(--sp-4)">
        @for (s of sections; track s.title) {
          <div class="section-card" (click)="activeSection = s.title" [class.active]="activeSection === s.title">
            <div class="sec-icon" [style.background]="s.color">
              <mat-icon>{{ s.icon }}</mat-icon>
            </div>
            <div class="sec-info">
              <div class="sec-title">{{ s.title }}</div>
              <div class="sec-desc">{{ s.desc }}</div>
            </div>
            <mat-icon class="sec-arrow">chevron_right</mat-icon>
          </div>
        }
      </div>

      <div class="card animate-fade-up" style="padding:0;overflow:hidden">
        <div class="coming-soon">
          <div class="cs-icon" style="background:linear-gradient(135deg,#3b82f6,#6366f1)">
            <mat-icon>manage_accounts</mat-icon>
          </div>
          <h3>{{ activeSection }}</h3>
          <p>User management for <strong>{{ activeSection }}</strong> is being configured. Studio admin accounts, system user monitoring and login activity logs will appear here.</p>
          <a routerLink="/system-admin/dashboard" class="btn-secondary btn-sm">
            <mat-icon>arrow_back</mat-icon> Back to Dashboard
          </a>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .page-header { display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:var(--sp-2); margin-bottom:var(--sp-4); }
    .grid-3 { display:grid; grid-template-columns:repeat(3,1fr); gap:var(--sp-2); }
    @media (max-width:768px) { .grid-3 { grid-template-columns:1fr; } }
    .section-card { display:flex; align-items:center; gap:12px; padding:16px; border-radius:var(--r-xl); background:var(--c-surface); border:1.5px solid var(--c-border); cursor:pointer; transition:all var(--t-fast); &:hover { border-color:var(--brand); background:var(--brand-alpha); } &.active { border-color:var(--brand); background:var(--brand-alpha); } }
    .sec-icon { width:42px; height:42px; border-radius:var(--r-md); display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { font-size:20px; color:white; } }
    .sec-info { flex:1; min-width:0; }
    .sec-title { font-size:13px; font-weight:700; color:var(--c-text); }
    .sec-desc { font-size:11px; color:var(--c-text-2); margin-top:2px; }
    .sec-arrow { color:var(--c-text-3); font-size:18px; }
    .coming-soon { display:flex; flex-direction:column; align-items:center; justify-content:center; padding:80px 40px; text-align:center; gap:var(--sp-2); }
    .cs-icon { width:64px; height:64px; border-radius:var(--r-xl); display:flex; align-items:center; justify-content:center; mat-icon { font-size:32px; color:white; } }
    .coming-soon h3 { font-size:20px; font-weight:800; color:var(--c-text); margin:0; }
    .coming-soon p { font-size:14px; color:var(--c-text-2); max-width:420px; line-height:1.7; margin:0; }
  `]
})
export class UserManagementComponent {
  activeSection = 'Studio Admin Management';

  sections = [
    { title: 'Studio Admin Management', desc: 'Manage studio owner accounts',      icon: 'admin_panel_settings', color: 'linear-gradient(135deg,#6366f1,#8b5cf6)' },
    { title: 'System User Monitoring',  desc: 'Monitor all platform users',         icon: 'people',               color: 'linear-gradient(135deg,#3b82f6,#6366f1)' },
    { title: 'Login Activity',          desc: 'Login history and security events',  icon: 'login',                color: 'linear-gradient(135deg,#10b981,#059669)' },
  ];
}
